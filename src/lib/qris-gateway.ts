import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import { generateDynamicQris } from "@/lib/qris";
import { formatRupiah } from "@/lib/format";
import { getAllowedChatIds, sendTelegramMessage } from "@/lib/telegram-bot";

export interface PendingQrisMatch {
  id: string;
  orderId?: string | null;
  orderNumber?: string | null;
  baseAmount: number;
  uniqueCode: number;
  expectedAmount: number;
  status: string;
  createdAt: string;
  expiresAt: string;
  paidAt?: string | null;
  rawNotification?: string | null;
}

const DEFAULT_TTL_MINUTES = 15;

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

  const currencyMatch = text.match(/(?:rp\.?|idr)\s*([\d.,]+)/i);
  const rawNum = currencyMatch?.[1];
  if (rawNum) {
    const cleaned = cleanIndonesianNumber(rawNum);
    if (cleaned !== null && cleaned >= 100) return cleaned;
  }

  const plainMatch = text.match(/\b(\d{1,3}(?:[.,]\d{3})+|\d{4,})\b/);
  if (plainMatch?.[1]) {
    const cleaned = cleanIndonesianNumber(plainMatch[1]);
    if (cleaned !== null && cleaned >= 100) return cleaned;
  }

  return null;
}

function cleanIndonesianNumber(raw: string): number | null {
  const noCents = raw.trim().replace(/[.,]\d{2}$/, "");
  const digits = noCents.replace(/[^\d]/g, "");
  if (!digits) return null;
  const val = parseInt(digits, 10);
  return Number.isFinite(val) && val > 0 ? val : null;
}

function toDto(row: {
  id: string;
  orderId: string | null;
  orderNumber: string | null;
  baseAmount: number;
  uniqueCode: number;
  expectedAmount: number;
  status: string;
  expiresAt: Date;
  paidAt: Date | null;
  rawNotification: string | null;
  createdAt: Date;
}): PendingQrisMatch {
  const isExpired = row.status === "pending" && row.expiresAt.getTime() <= Date.now();
  return {
    id: row.id,
    orderId: row.orderId,
    orderNumber: row.orderNumber,
    baseAmount: row.baseAmount,
    uniqueCode: row.uniqueCode,
    expectedAmount: row.expectedAmount,
    status: isExpired ? "expired" : row.status,
    createdAt: row.createdAt.toISOString(),
    expiresAt: row.expiresAt.toISOString(),
    paidAt: row.paidAt ? row.paidAt.toISOString() : null,
    rawNotification: row.rawNotification,
  };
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

  const now = new Date();
  const ttlMs = (input.ttlMinutes ?? DEFAULT_TTL_MINUTES) * 60 * 1000;
  const expiresAt = new Date(now.getTime() + ttlMs);

  // Pick a unique code 1..299 not currently active
  const activeRows = await prisma.qrisIntent.findMany({
    where: {
      expectedAmount: { gte: base + 1, lte: base + 299 },
      status: "pending",
      expiresAt: { gt: now },
    },
    select: { expectedAmount: true },
  });
  const used = new Set(activeRows.map((r) => r.expectedAmount));

  for (let attempt = 0; attempt < 20; attempt++) {
    const uniqueCode = Math.floor(1 + Math.random() * 299);
    const expectedAmount = base + uniqueCode;
    if (used.has(expectedAmount)) continue;

    const row = await prisma.qrisIntent.upsert({
      where: { expectedAmount },
      create: {
        orderId: input.orderId ?? null,
        orderNumber: input.orderNumber ?? null,
        baseAmount: base,
        uniqueCode,
        expectedAmount,
        status: "pending",
        expiresAt,
      },
      update: {
        orderId: input.orderId ?? null,
        orderNumber: input.orderNumber ?? null,
        baseAmount: base,
        uniqueCode,
        status: "pending",
        expiresAt,
        paidAt: null,
        rawNotification: null,
      },
    });

    return { match: toDto(row), qrisPayload: generateDynamicQris(expectedAmount) };
  }

  throw new Error("Semua kode unik sedang penuh. Coba lagi beberapa saat.");
}

export async function getQrisIntentStatus(
  expectedAmount: number
): Promise<PendingQrisMatch | null> {
  const clean = Math.round(expectedAmount);
  if (!Number.isFinite(clean) || clean <= 0) return null;

  const row = await prisma.qrisIntent.findUnique({
    where: { expectedAmount: clean },
  });
  if (!row) return null;
  return toDto(row);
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

  const now = new Date();

  // Atomic DB lock: only transition pending & non-expired row -> paid
  const locked = await prisma.qrisIntent.updateMany({
    where: {
      expectedAmount: amount,
      status: "pending",
      expiresAt: { gt: now },
    },
    data: {
      status: "paid",
      paidAt: now,
      rawNotification: params.rawText.slice(0, 400),
    },
  });

  if (locked.count === 0) {
    const existing = await prisma.qrisIntent.findUnique({
      where: { expectedAmount: amount },
      select: { status: true, orderNumber: true, expiresAt: true },
    });
    if (!existing) {
      return { matched: false, amount, status: "no_pending_intent" };
    }
    if (existing.status === "paid") {
      return {
        matched: false,
        amount,
        status: "already_paid",
        orderNumber: existing.orderNumber,
      };
    }
    return {
      matched: false,
      amount,
      status: existing.expiresAt <= now ? "expired" : existing.status,
      orderNumber: existing.orderNumber,
    };
  }

  const pending = await prisma.qrisIntent.findUnique({
    where: { expectedAmount: amount },
  });
  if (!pending) {
    return { matched: false, amount, status: "not_found_after_lock" };
  }

  // If linked to a real DB order, record payment idempotently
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
              paidAt: now,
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
