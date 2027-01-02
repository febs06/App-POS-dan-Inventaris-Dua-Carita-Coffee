import { prisma } from "@/lib/prisma";
import { formatRupiah } from "@/lib/format";
import { consumeFromBatches } from "@/lib/stock-batch";

export type DraftPaymentMethod = "qris" | "cash" | "transfer" | "split" | "unpaid";

export interface DraftItem {
  productId: string;
  variantId: string;
  productName: string;
  variantLabel: string;
  qty: number;
  price: number;
  notes?: string | null;
}

export interface OrderDraft {
  id: string;
  key: string;
  chatId: string;
  authorName: string;
  authorId?: number;
  createdAt: string;
  status: "pending" | "submitted" | "cancelled";
  submittedAt?: string;
  submittedBy?: string;
  orderNumber?: string;
  customerName: string;
  pickupDate?: string | null;
  pickupMethod?: string | null;
  paymentMethod: DraftPaymentMethod;
  reportedTotal?: number | null;
  items: DraftItem[];
  serverTotal: number;
  unmatchedItems: string[];
  rawText: string;
}

const DEFAULT_MODEL = "gemini-3.5-flash-lite";

interface ParsedAiOrder {
  customerName?: string;
  pickupDate?: string | null;
  pickupMethod?: string | null;
  paymentMethod?: string;
  reportedTotal?: number | null;
  items?: Array<{
    variantId?: string;
    productId?: string;
    rawName?: string;
    qty?: number;
    notes?: string | null;
  }>;
  unmatchedItems?: string[];
}

function normalizePaymentMethod(raw: string | undefined): DraftPaymentMethod {
  const v = (raw ?? "").toLowerCase().trim();
  if (!v || v === "-" || v === "belum" || v === "unpaid" || v === "belum bayar") {
    return "unpaid";
  }
  const hasQris = v.includes("qris");
  const hasCash = v.includes("cash") || v.includes("tunai");
  const hasTransfer = v.includes("transfer") || v.includes("tf") || v.includes("bca");
  const methodCount = Number(hasQris) + Number(hasCash) + Number(hasTransfer);
  if (methodCount >= 2 || v.includes("&") || v.includes("+") || v.includes("split")) {
    return "split";
  }
  if (hasQris) return "qris";
  if (hasCash) return "cash";
  if (hasTransfer) return "transfer";
  return "unpaid";
}

function generateOrderNumber(prefix: string): string {
  const date = new Date();
  const yy = String(date.getFullYear()).slice(-2);
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${yy}${mm}${dd}-${randomSuffix}`;
}

function toOrderDraft(row: {
  id: string;
  chatId: string;
  text: string;
  payload: unknown;
  status: string;
  authorName: string;
  authorId: string | null;
  doneBy: string | null;
  doneAt: Date | null;
  createdAt: Date;
}): OrderDraft | null {
  if (!row.payload || typeof row.payload !== "object") return null;
  const p = row.payload as Partial<OrderDraft>;
  return {
    id: row.id,
    key: row.id,
    chatId: row.chatId,
    authorName: row.authorName,
    authorId: row.authorId ? Number(row.authorId) : undefined,
    createdAt: row.createdAt.toISOString(),
    status:
      row.status === "submitted" || row.status === "cancelled"
        ? row.status
        : "pending",
    submittedAt: row.doneAt ? row.doneAt.toISOString() : p.submittedAt,
    submittedBy: row.doneBy ?? p.submittedBy,
    orderNumber: p.orderNumber,
    customerName: p.customerName || "Pelanggan WA",
    pickupDate: p.pickupDate ?? null,
    pickupMethod: p.pickupMethod ?? "ketemu langsung",
    paymentMethod: p.paymentMethod ?? "unpaid",
    reportedTotal: p.reportedTotal ?? null,
    items: Array.isArray(p.items) ? p.items : [],
    serverTotal: typeof p.serverTotal === "number" ? p.serverTotal : 0,
    unmatchedItems: Array.isArray(p.unmatchedItems) ? p.unmatchedItems : [],
    rawText: row.text,
  };
}

export async function parseWaOrderAndSaveDraft(params: {
  rawText: string;
  chatId: string;
  authorName: string;
  authorId?: number;
}): Promise<OrderDraft> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY belum diatur di server.");
  }

  const catalog = await prisma.product.findMany({
    where: { isActive: true },
    select: {
      id: true,
      name: true,
      variants: {
        where: { isActive: true },
        select: { id: true, packaging: true, size: true, price: true },
      },
    },
    orderBy: { name: "asc" },
  });

  const variantLookup = new Map<
    string,
    { productId: string; productName: string; variantId: string; variantLabel: string; price: number }
  >();
  const catalogLines: string[] = [];

  for (const prod of catalog) {
    for (const v of prod.variants) {
      const label = `${v.packaging} ${v.size}`;
      variantLookup.set(v.id, {
        productId: prod.id,
        productName: prod.name,
        variantId: v.id,
        variantLabel: label,
        price: v.price,
      });
      catalogLines.push(
        `- variantId="${v.id}" | ${prod.name} | ${label} | ${formatRupiah(v.price)}`
      );
    }
  }

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const systemPrompt = [
    "Kamu adalah parser orderan WhatsApp untuk kedai kopi Dua Carita Coffee.",
    "Tugasmu mengubah 1 pesan orderan WA (formal maupun informal) menjadi JSON terstruktur berdasarkan katalog produk aktif.",
    "Aturan pencocokan WAJIB:",
    "- Cocokkan nama singkat seperti 'Aren' -> 'Aren Latte', 'Matcha' -> 'Matcha Latte', 'Signature' / 'Dua Carita Signature' -> produk Signature yang cocok, 'Choco blend' -> produk Choco Blend yang cocok.",
    "- Jika ada ukuran '250 ML' / '250ml' / '1000 ML' / '1 L' / '1L', pilih varian Botol ukuran tersebut.",
    "- Catatan rasa seperti 'Less Sugar', '*ekstra sweet', 'Extra Sweet', 'no ice', 'tanpa es' JANGAN dianggap produk berbeda; masukkan ke field `notes` item.",
    "- Jangan mengarang variantId di luar katalog. Jika item benar-benar tidak ada di katalog, masukkan teks aslinya ke `unmatchedItems`.",
    "- Untuk paymentMethod gunakan salah satu: 'qris', 'cash', 'transfer', 'split' (mis. 'Qris & cash'), atau 'unpaid' (mis. '-' atau tidak disebutkan).",
    "- Untuk pickupDate, ubah tanggal Indonesia (mis. '9 Desember 2026') menjadi format 'YYYY-MM-DD' atau null jika tidak jelas.",
    "Kembalikan JSON valid SAJA:",
    '{"customerName":"string","pickupDate":"YYYY-MM-DD|null","pickupMethod":"string|null","paymentMethod":"qris|cash|transfer|split|unpaid","reportedTotal":number|null,"items":[{"variantId":"string","rawName":"string","qty":number,"notes":"string|null"}],"unmatchedItems":["string"]}',
  ].join("\n");

  const userPrompt = [
    "=== KATALOG AKTIF (GUNAKAN variantId INI) ===",
    catalogLines.join("\n"),
    "",
    "=== PESAN ORDERAN WA ===",
    params.rawText.trim(),
  ].join("\n");

  let res: Response;
  try {
    res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 1024,
          responseMimeType: "application/json",
        },
      }),
    });
  } catch (error) {
    console.error("[telegram-order-draft] Gemini fetch error:", error);
    throw new Error("Koneksi ke Gemini AI timeout saat membaca format order WA.");
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    console.error("[telegram-order-draft] Gemini API error:", res.status, errText);
    throw new Error("Gagal memproses format order WA dengan Gemini AI.");
  }

  const json = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text =
    json.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? "")
      .join("")
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim() ?? "";

  let parsed: ParsedAiOrder;
  try {
    parsed = JSON.parse(text) as ParsedAiOrder;
  } catch {
    throw new Error("Format respons AI tidak valid. Coba perjelas nama menu & ukuran.");
  }

  const items: DraftItem[] = [];
  const unmatchedItems: string[] = Array.isArray(parsed.unmatchedItems)
    ? parsed.unmatchedItems.filter((s) => typeof s === "string" && s.trim()).map((s) => s.trim())
    : [];

  for (const rawItem of parsed.items ?? []) {
    const qty = Math.floor(Number(rawItem.qty));
    if (!Number.isFinite(qty) || qty < 1) {
      if (rawItem.rawName) unmatchedItems.push(rawItem.rawName);
      continue;
    }

    const match = rawItem.variantId ? variantLookup.get(rawItem.variantId) : undefined;
    if (!match) {
      unmatchedItems.push(rawItem.rawName || rawItem.variantId || "Item tidak dikenal");
      continue;
    }

    items.push({
      productId: match.productId,
      variantId: match.variantId,
      productName: match.productName,
      variantLabel: match.variantLabel,
      qty,
      price: match.price,
      notes: rawItem.notes?.trim() ? rawItem.notes.trim().slice(0, 200) : null,
    });
  }

  const serverTotal = items.reduce((sum, it) => sum + it.price * it.qty, 0);
  const pickupDate =
    parsed.pickupDate && /^\d{4}-\d{2}-\d{2}$/.test(parsed.pickupDate)
      ? parsed.pickupDate
      : null;

  const draftPayload = {
    customerName: (parsed.customerName || "Pelanggan WA").trim().slice(0, 100),
    pickupDate,
    pickupMethod: parsed.pickupMethod?.trim() || "ketemu langsung",
    paymentMethod: normalizePaymentMethod(parsed.paymentMethod),
    reportedTotal:
      typeof parsed.reportedTotal === "number" && Number.isFinite(parsed.reportedTotal)
        ? parsed.reportedTotal
        : null,
    items,
    serverTotal,
    unmatchedItems,
  };

  const row = await prisma.botRecord.create({
    data: {
      kind: "draft",
      chatId: params.chatId,
      text: params.rawText.trim().slice(0, 1000),
      payload: draftPayload as any,
      status: "pending",
      authorName: params.authorName || "Tim",
      authorId: params.authorId !== undefined ? String(params.authorId) : null,
    },
  });

  return toOrderDraft(row)!;
}

export async function getOrderDraft(chatId: string, id: string): Promise<OrderDraft | null> {
  const row = await prisma.botRecord.findFirst({
    where: { id, kind: "draft", chatId },
  });
  return row ? toOrderDraft(row) : null;
}

export async function cancelOrderDraft(
  chatId: string,
  id: string,
  cancelledBy: string
): Promise<OrderDraft | null> {
  const locked = await prisma.botRecord.updateMany({
    where: { id, kind: "draft", chatId, status: "pending" },
    data: {
      status: "cancelled",
      doneAt: new Date(),
      doneBy: cancelledBy,
    },
  });
  if (locked.count === 0) {
    return await getOrderDraft(chatId, id);
  }
  return await getOrderDraft(chatId, id);
}

export async function submitOrderDraft(
  chatId: string,
  id: string,
  submittedBy: string
): Promise<
  | { ok: true; draft: OrderDraft }
  | { ok: false; message: string; alreadySubmitted?: boolean }
> {
  const draft = await getOrderDraft(chatId, id);
  if (!draft) {
    return { ok: false, message: "Draft order tidak ditemukan atau sudah kedaluwarsa." };
  }
  if (draft.status === "submitted") {
    return {
      ok: false,
      alreadySubmitted: true,
      message: `Draft ini sudah pernah diinput sebagai ${draft.orderNumber ?? "order POS"}.`,
    };
  }
  if (draft.status === "cancelled") {
    return { ok: false, message: "Draft order ini sudah dibatalkan." };
  }
  if (draft.items.length === 0 || draft.unmatchedItems.length > 0) {
    return {
      ok: false,
      message: "Draft belum valid (ada item kosong / belum cocok katalog). Silakan perbaiki & ulangi /order.",
    };
  }

  // Re-verify active variants and prices directly from DB before creating the order
  const variantIds = draft.items.map((i) => i.variantId);
  const dbVariants = await prisma.productVariant.findMany({
    where: { id: { in: variantIds } },
    include: {
      product: { select: { id: true, name: true, isActive: true } },
      ingredients: { include: { rawMaterial: { select: { id: true } } } },
    },
  });
  const vMap = new Map(dbVariants.map((v) => [v.id, v]));

  let serverSubtotal = 0;
  const validatedItems: Array<{
    productId: string;
    variantId: string;
    qty: number;
    price: number;
    notes: string | null;
    ingredients: Array<{ rawMaterialId: string; amount: number }>;
  }> = [];

  for (const item of draft.items) {
    const v = vMap.get(item.variantId);
    if (!v || !v.isActive || !v.product.isActive) {
      return {
        ok: false,
        message: `Produk/varian "${item.productName} (${item.variantLabel})" tidak aktif atau tidak ditemukan di DB.`,
      };
    }
    serverSubtotal += v.price * item.qty;
    validatedItems.push({
      productId: v.productId,
      variantId: v.id,
      qty: item.qty,
      price: v.price,
      notes: item.notes ?? null,
      ingredients: v.ingredients.map((ing) => ({
        rawMaterialId: ing.rawMaterialId,
        amount: ing.amount,
      })),
    });
  }

  // Atomic Postgres lock: only transition pending -> submitted once
  const locked = await prisma.botRecord.updateMany({
    where: { id: draft.id, kind: "draft", chatId, status: "pending" },
    data: {
      status: "submitted",
      doneAt: new Date(),
      doneBy: submittedBy,
    },
  });
  if (locked.count === 0) {
    return {
      ok: false,
      alreadySubmitted: true,
      message: "Draft sedang diproses atau sudah pernah diinput. Cek /po sebelum mengulang.",
    };
  }

  const requiredMaterialsMap = new Map<string, number>();
  for (const item of validatedItems) {
    for (const ing of item.ingredients) {
      requiredMaterialsMap.set(
        ing.rawMaterialId,
        (requiredMaterialsMap.get(ing.rawMaterialId) ?? 0) + ing.amount * item.qty
      );
    }
  }

  const orderNumber = generateOrderNumber("PO");
  const shouldCreatePayment =
    draft.paymentMethod === "qris" ||
    draft.paymentMethod === "cash" ||
    draft.paymentMethod === "transfer";

  try {
    await prisma.$transaction(
      async (tx) => {
        await tx.order.create({
          data: {
            orderNumber,
            orderSource: "PO",
            customerName: draft.customerName,
            status: "diproses",
            pickupMethod: draft.pickupMethod || "ketemu langsung",
            pickupDate: draft.pickupDate
              ? new Date(`${draft.pickupDate}T09:00:00+07:00`)
              : null,
            subtotal: serverSubtotal,
            discountAmount: 0,
            tax: 0,
            totalAmount: serverSubtotal,
            cashierName: `Telegram (${submittedBy})`,
            items: {
              create: validatedItems.map((item) => ({
                productId: item.productId,
                variantId: item.variantId,
                qty: item.qty,
                price: item.price,
                notes: item.notes,
              })),
            },
            payments: shouldCreatePayment
              ? {
                  create: [
                    {
                      method: draft.paymentMethod,
                      amount: serverSubtotal,
                      isDownPayment: false,
                      paidAt: new Date(),
                    },
                  ],
                }
              : undefined,
          },
        });

        for (const item of validatedItems) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { decrement: item.qty } },
          });
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: { stock: { decrement: item.qty } },
          });
        }

        await tx.stockLog.createMany({
          data: validatedItems.map((item) => ({
            productId: item.productId,
            changeQty: -item.qty,
            reason: "terjual",
          })),
        });

        for (const [matId, totalReq] of requiredMaterialsMap.entries()) {
          const updatedMat = await tx.rawMaterial.update({
            where: { id: matId },
            data: { stock: { decrement: totalReq } },
            select: { category: true, name: true },
          });
          await consumeFromBatches(
            tx,
            matId,
            updatedMat.category,
            totalReq,
            updatedMat.name
          );
        }
      },
      { timeout: 30000 }
    );
  } catch (error) {
    // Roll back lock if order transaction failed
    await prisma.botRecord.updateMany({
      where: { id: draft.id, status: "submitted" },
      data: { status: "pending", doneAt: null, doneBy: null },
    });
    console.error("[telegram-order-draft] submit transaction failed:", error);
    return {
      ok: false,
      message: "Gagal menyimpan order ke database POS. Draft belum berubah.",
    };
  }

  const finalPayload = {
    customerName: draft.customerName,
    pickupDate: draft.pickupDate,
    pickupMethod: draft.pickupMethod,
    paymentMethod: draft.paymentMethod,
    reportedTotal: draft.reportedTotal,
    items: draft.items,
    serverTotal: serverSubtotal,
    unmatchedItems: draft.unmatchedItems,
    orderNumber,
  };
  await prisma.botRecord.update({
    where: { id: draft.id },
    data: { payload: finalPayload as any },
  });

  return {
    ok: true,
    draft: {
      ...draft,
      status: "submitted",
      orderNumber,
      serverTotal: serverSubtotal,
      submittedBy,
      submittedAt: new Date().toISOString(),
    },
  };
}

export function formatDraftPreview(draft: OrderDraft): string {
  const paymentLabelMap: Record<DraftPaymentMethod, string> = {
    qris: "QRIS (otomatis lunas)",
    cash: "CASH (otomatis lunas)",
    transfer: "TRANSFER (otomatis lunas)",
    split: "QRIS & CASH (campuran -> dicatat BELUM BAYAR, lengkapi manual di web)",
    unpaid: "BELUM BAYAR (pending)",
  };

  const lines = [
    "Preview Draft Order PO (Belum Masuk POS)",
    `Customer: ${draft.customerName}`,
    `Pickup: ${draft.pickupDate || "-"} (${draft.pickupMethod || "-"})`,
    `Bayar: ${paymentLabelMap[draft.paymentMethod]}`,
    "",
    "Item:",
  ];

  if (draft.items.length === 0) {
    lines.push("- (tidak ada item cocok katalog)");
  } else {
    for (const item of draft.items) {
      const note = item.notes ? ` | catatan: ${item.notes}` : "";
      lines.push(
        `- ${item.qty}x ${item.productName} (${item.variantLabel}) = ${formatRupiah(
          item.price * item.qty
        )}${note}`
      );
    }
  }

  lines.push("", `Total Harga DB: ${formatRupiah(draft.serverTotal)}`);

  if (draft.reportedTotal !== null && draft.reportedTotal !== undefined) {
    const diff = draft.reportedTotal - draft.serverTotal;
    if (Math.abs(diff) > 0) {
      lines.push(
        `Perhatian: total di pesan WA ${formatRupiah(
          draft.reportedTotal
        )} (selisih ${formatRupiah(diff)} dari harga katalog DB).`
      );
    }
  }

  if (draft.unmatchedItems.length > 0) {
    lines.push(
      "",
      "Item belum cocok katalog (tidak bisa langsung input):",
      ...draft.unmatchedItems.map((u) => `- ${u}`)
    );
  }

  if (draft.items.length > 0 && draft.unmatchedItems.length === 0) {
    lines.push("", "Cek dulu sebelum klik tombol [Input ke POS] di bawah.");
  }

  return lines.join("\n");
}
