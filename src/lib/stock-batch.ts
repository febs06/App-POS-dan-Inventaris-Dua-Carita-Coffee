import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const NON_FOOD_KEYWORDS = [
  "kemasan",
  "packaging",
  "perlengkapan",
  "operasional",
  "stiker",
  "sticker",
  "label",
  "cup",
  "botol",
  "lid",
  "tutup",
  "sedotan",
  "straw",
  "plastik",
  "paper",
  "tas",
  "alat",
  "tisu",
  "tissue",
];

/**
 * Returns false for non-food items (FIFO) and true for food/beverage items (FEFO).
 */
export function isFoodMaterial(category: string | null | undefined, name?: string | null): boolean {
  const hay = `${category ?? ""} ${name ?? ""}`.toLowerCase();
  if (NON_FOOD_KEYWORDS.some((kw) => hay.includes(kw))) {
    return false;
  }
  return true;
}

export function getBatchMethod(category: string | null | undefined, name?: string | null): "FEFO" | "FIFO" {
  return isFoodMaterial(category, name) ? "FEFO" : "FIFO";
}

export async function recordRestockBatch(
  tx: Prisma.TransactionClient,
  input: {
    rawMaterialId: string;
    category: string;
    name?: string;
    qty: number;
    unitCost: number;
    receivedAt?: Date;
    expiryDate?: Date | null;
    supplierName?: string | null;
    notes?: string | null;
  }
) {
  if (!Number.isFinite(input.qty) || input.qty <= 0) return null;
  const method = getBatchMethod(input.category, input.name);

  return await tx.stockBatch.create({
    data: {
      rawMaterialId: input.rawMaterialId,
      qtyInitial: input.qty,
      qtyRemaining: input.qty,
      unitCost: Number.isFinite(input.unitCost) ? Math.max(0, input.unitCost) : 0,
      method,
      receivedAt: input.receivedAt ?? new Date(),
      expiryDate: method === "FEFO" ? input.expiryDate ?? null : null,
      supplierName: input.supplierName ?? null,
      notes: input.notes ?? null,
    },
  });
}

/**
 * Consumes stock from active batches:
 * - Food / Beverage -> FEFO (earliest expiryDate first, nulls last, then oldest receivedAt)
 * - Non-Food -> FIFO (oldest receivedAt first)
 * Gracefully no-ops for legacy stock that doesn't have batch records yet.
 */
export async function consumeFromBatches(
  tx: Prisma.TransactionClient,
  rawMaterialId: string,
  category: string,
  qtyToConsume: number,
  name?: string
): Promise<number> {
  if (!Number.isFinite(qtyToConsume) || qtyToConsume <= 0) return 0;

  const method = getBatchMethod(category, name);
  const batches = await tx.stockBatch.findMany({
    where: {
      rawMaterialId,
      qtyRemaining: { gt: 0 },
    },
    orderBy:
      method === "FEFO"
        ? [{ expiryDate: { sort: "asc", nulls: "last" } }, { receivedAt: "asc" }]
        : [{ receivedAt: "asc" }],
  });

  let remaining = qtyToConsume;
  let consumed = 0;

  for (const batch of batches) {
    if (remaining <= 0) break;
    const take = Math.min(batch.qtyRemaining, remaining);
    const nextQty = Math.max(0, Math.round((batch.qtyRemaining - take) * 10000) / 10000);

    await tx.stockBatch.update({
      where: { id: batch.id },
      data: { qtyRemaining: nextQty },
    });

    remaining -= take;
    consumed += take;
  }

  return consumed;
}

export async function getExpiringBatches(daysAhead = 7) {
  const cutoff = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  return await prisma.stockBatch.findMany({
    where: {
      qtyRemaining: { gt: 0 },
      expiryDate: { not: null, lte: cutoff },
    },
    include: {
      rawMaterial: {
        select: { name: true, unit: true, category: true },
      },
    },
    orderBy: [{ expiryDate: "asc" }, { receivedAt: "asc" }],
  });
}

export async function getExpiryAlertText(daysAhead = 7): Promise<string> {
  const batches = await getExpiringBatches(daysAhead);
  if (batches.length === 0) {
    return `Alert Kedaluwarsa (FEFO, <= ${daysAhead} hari)\n\nTidak ada batch bahan makanan/minuman yang mendekati kedaluwarsa.`;
  }

  const nowMs = Date.now();
  const lines = [`Alert Kedaluwarsa (FEFO, <= ${daysAhead} hari): ${batches.length} batch`];

  for (const b of batches) {
    const exp = b.expiryDate!;
    const daysLeft = Math.ceil((exp.getTime() - nowMs) / (24 * 60 * 60 * 1000));
    const dateStr = new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(exp);
    const tag = daysLeft < 0 ? `EXPIRED ${Math.abs(daysLeft)} hr lalu` : daysLeft === 0 ? "EXPIRED HARI INI" : `${daysLeft} hr lagi`;
    lines.push(
      `- ${b.rawMaterial.name}: sisa ${b.qtyRemaining} ${b.rawMaterial.unit} | ${dateStr} (${tag})`
    );
  }

  return lines.join("\n");
}
