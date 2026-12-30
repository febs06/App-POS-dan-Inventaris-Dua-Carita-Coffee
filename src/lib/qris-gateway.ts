import crypto from "node:crypto";
import { getStore } from "@netlify/blobs";
import { prisma } from "@/lib/prisma";
import { generateDynamicQris } from "@/lib/qris";
import { formatRupiah } from "@/lib/format";
import { getAllowedChatIds, sendTelegramMessage } from "@/lib/telegram-bot";

export interface PendingQrisMatch {
  id: string;
  key: string;
  orderId?: string | null;
  orderNumber?: string | null;
  baseAmount: number;
  uniqueCode: number;
  expectedAmount: number;
  status: "pending" | "paid" | "expired" | "cancelled";
  createdAt: string;
  expiresAt: string;
  paidAt?: string;
  rawNotification?: string;
}

const STORE_NAME = "qris-mini-gateway";
const BLOB_REGION = "ap-southeast-1" as const;
const DEFAULT_TTL_MINUTES = 15;

function getGatewayStore() {
  return getStore({
    name: STORE_NAME,
    consistency: "strong",
    region: BLOB_REGION,
  });
}

function makeAmountKey(amount: number): string {
  return `amount/${Math.round(amount)}`;
}

export function verifyGatewaySecret(headerSecret: string | null): {
  ok: boolean;
  status?: number;
  reason?: string;
} {
  const expected =
    process.env.GOBIZ_WEBHOOK_SECRET?.trim() ||
    process.env.TELEGRAM_WEBHOOK_SECRET?.trim();

  if (!expected) {
    return {
      ok: false,
      status: 503,
      reason: "GOBIZ_WEBHOOK_SECRET (or TELEGRAM_WEBHOOK_SECRET) not configured",
    };
  }

  if (!headerSecret) {
    return { ok: false, status: 401, reason: "Missing x-qris-secret header" };
  }

  const a = Buffer.from(headerSecret.trim());
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, status: 401, reason: "Invalid x-qris-secret" };
  }

  return { ok: true };
}

/**
 * Extracts integer IDR nominal from Indonesian GoBiz / GoPay / banking notification text.
 * Supports: "Rp15.037", "Rp 15.037,00", "IDR 15,037", "15037".
 */
export function extractNominalFromNotification(text: string): number | null {
  if (!text) return null;

  // Prefer explicit Rp / IDR currency patterns first
  const currencyMatch = text.match(/(?:rp\.?|idr)\s*([\d.,]+)/i);
  const rawNum = currencyMatch?.[1];
  if (rawNum) {
    const cleaned = cleanIndonesianNumber(rawNum);
    if (cleaned !== null && cleaned >= 100) return cleaned;
  }

  // Fallback: standalone integer >= 1000
  const plainMatch = text.match(/\b(\d{1,3}(?:[.,]\d{3})+|\d{4,})\b/);
  if (plainMatch?.[1]) {
    const cleaned = cleanIndonesianNumber(plainMatch[1]);
    if (cleaned !== null && cleaned >= 100) return cleaned;
  }

  return null;
}

function cleanIndonesianNumber(raw: string): number | null {
  // Drop trailing decimal cents like ,00 or .00
  const noCents = raw.trim().replace(/[.,]\d{2}$/, "");
  const digits = noCents.replace(/[^\d]/g, "");
  if (!digits) return null;
  const val = parseInt(digits, 10);
  return Number.isFinite(val) && val > 0 ? val : null;
}

export async function createPendingQrisIntent(input: {
  baseAmount: number;
  orderId?: string | null;
  orderNumber?: string | null;
  ttlMinutes?: number;
}): Promise<{ match: PendingQrisMatch; qrisPayload: string }> {
  const base = Math.round(input.baseAmount);
  if (!Number.isFinite(base) || base <= 0) {
    throw new Error("Nominal dasar harus lebih dari 0.");
  }

  const store = getGatewayStore();
  const nowMs = Date.now();
  const ttlMs = (input.ttlMinutes ?? DEFAULT_TTL_MINUTES) * 60 * 1000;
  const expiresAt = new Date(nowMs + ttlMs).toISOString();

  // Try random unique codes 1..299 using atomic onlyIfNew write (or overwrite expired entry)
  for (let attempt = 0; attempt < 40; attempt++) {
    const uniqueCode = Math.floor(1 + Math.random() * 299);
    const expectedAmount = base + uniqueCode;
    const key = makeAmountKey(expectedAmount);

    const existing = await store.getWithMetadata(key, { type: "json" });
    if (existing && existing.data && typeof existing.data === "object") {
      const prev = existing.data as PendingQrisMatch;
      const isExpired = new Date(prev.expiresAt).getTime() <= nowMs;
      if (prev.status === "pending" && !isExpired) {
        continue; // Code currently in use
      }
      // Replace expired/finished slot atomically via ETag
      const next: PendingQrisMatch = {
        id: crypto.randomUUID().slice(0, 12),
        key,
        orderId: input.orderId ?? null,
        orderNumber: input.orderNumber ?? null,
        baseAmount: base,
        uniqueCode,
        expectedAmount,
        status: "pending",
        createdAt: new Date(nowMs).toISOString(),
        expiresAt,
      };
      const { modified } = await store.setJSON(key, next, {
        onlyIfMatch: existing.etag,
      });
      if (modified) {
        return { match: next, qrisPayload: generateDynamicQris(expectedAmount) };
      }
      continue;
    }

    const next: PendingQrisMatch = {
      id: crypto.randomUUID().slice(0, 12),
      key,
      orderId: input.orderId ?? null,
      orderNumber: input.orderNumber ?? null,
      baseAmount: base,
      uniqueCode,
      expectedAmount,
      status: "pending",
      createdAt: new Date(nowMs).toISOString(),
      expiresAt,
    };

    const { modified } = await store.setJSON(key, next, { onlyIfNew: true });
    if (modified) {
      return { match: next, qrisPayload: generateDynamicQris(expectedAmount) };
    }
  }

  throw new Error("Semua kode unik sedang penuh. Coba lagi beberapa saat.");
}

export async function getQrisIntentStatus(
  expectedAmount: number
): Promise<PendingQrisMatch | null> {
  const clean = Math.round(expectedAmount);
  if (!Number.isFinite(clean) || clean <= 0) return null;

  const store = getGatewayStore();
  const entry = await store.get(makeAmountKey(clean), { type: "json" });
  if (!entry || typeof entry !== "object") return null;

  const match = entry as PendingQrisMatch;
  if (match.status === "pending" && new Date(match.expiresAt).getTime() <= Date.now()) {
    return { ...match, status: "expired" };
  }
  return match;
}

export async function processIncomingGobizNotification(params: {
  rawText: string;
  explicitAmount?: number | null;
}): Promise<{
  matched: boolean;
  amount: number | null;
  status: string;
  orderNumber?: string | null;
}> {
  const amount =
    typeof params.explicitAmount === "number" &&
    Number.isFinite(params.explicitAmount) &&
    params.explicitAmount > 0
      ? Math.round(params.explicitAmount)
      : extractNominalFromNotification(params.rawText);

  if (!amount) {
    return { matched: false, amount: null, status: "no_amount_detected" };
  }

  const store = getGatewayStore();
  const key = makeAmountKey(amount);
  const entry = await store.getWithMetadata(key, { type: "json" });

  // Notify Telegram group even for unmatched incoming QRIS? Keep concise: only notify matched or explicit webhook test
  if (!entry || !entry.data || typeof entry.data !== "object") {
    return { matched: false, amount, status: "no_pending_intent" };
  }

  const pending = entry.data as PendingQrisMatch;
  if (pending.status === "paid") {
    return {
      matched: false,
      amount,
      status: "already_paid",
      orderNumber: pending.orderNumber,
    };
  }

  if (new Date(pending.expiresAt).getTime() <= Date.now()) {
    return { matched: false, amount, status: "expired", orderNumber: pending.orderNumber };
  }

  const paidAt = new Date().toISOString();
  const updated: PendingQrisMatch = {
    ...pending,
    status: "paid",
    paidAt,
    rawNotification: params.rawText.slice(0, 400),
  };

  // Atomic lock to prevent double-processing duplicate Android notifications
  const { modified } = await store.setJSON(key, updated, {
    onlyIfMatch: entry.etag,
  });
  if (!modified) {
    return { matched: false, amount, status: "concurrent_update" };
  }

  // If linked to a real DB order, record payment (idempotency guard: skip if already paid >= total)
  if (pending.orderId) {
    try {
      const order = await prisma.order.findUnique({
        where: { id: pending.orderId },
        include: { payments: { select: { amount: true } } },
      });
      if (order && !order.isVoided && order.status !== "dibatalkan") {
        const paidSoFar = order.payments.reduce((s, p) => s + p.amount, 0);
        if (paidSoFar < order.totalAmount) {
          await prisma.payment.create({
            data: {
              orderId: order.id,
              method: "qris",
              amount: pending.expectedAmount,
              isDownPayment: false,
              paidAt: new Date(paidAt),
            },
          });
        }
      }
    } catch (error) {
      console.error("[qris-gateway] Failed to record DB payment:", error);
    }
  }

  // Broadcast instant confirmation to Telegram group
  const chatIds = Array.from(getAllowedChatIds());
  if (chatIds.length > 0) {
    const orderInfo = pending.orderNumber ? `Order: ${pending.orderNumber}\n` : "";
    const msg = [
      "✅ Pembayaran QRIS Terkonfirmasi Otomatis (GoBiz)",
      orderInfo + `Nominal diterima: ${formatRupiah(pending.expectedAmount)}`,
      `(Nominal dasar ${formatRupiah(pending.baseAmount)} + kode unik ${pending.uniqueCode})`,
    ].join("\n");
    await Promise.allSettled(chatIds.map((id) => sendTelegramMessage(id, msg)));
  }

  return {
    matched: true,
    amount,
    status: "paid",
    orderNumber: pending.orderNumber,
  };
}
