import { prisma } from "@/lib/prisma";
import { formatRupiah } from "@/lib/format";
import { getExpiringBatches, getExpiryAlertText } from "@/lib/stock-batch";

const WIB_TZ = "Asia/Jakarta";

function getWibDateParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: WIB_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    ymd: `${map.year}-${map.month}-${map.day}`,
    ym: `${map.year}-${map.month}`,
  };
}

function getWibStartOfDay(date = new Date()): Date {
  const { ymd } = getWibDateParts(date);
  return new Date(`${ymd}T00:00:00+07:00`);
}

function getWibStartOfMonth(date = new Date()): Date {
  const { ym } = getWibDateParts(date);
  return new Date(`${ym}-01T00:00:00+07:00`);
}

function formatWibDate(date: Date | string | null | undefined): string {
  if (!date) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: WIB_TZ,
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

export async function getStockSummaryText(): Promise<string> {
  const materials = await prisma.rawMaterial.findMany({
    select: {
      name: true,
      category: true,
      stock: true,
      minStock: true,
      unit: true,
      costPerUnit: true,
    },
    orderBy: [{ stock: "asc" }, { name: "asc" }],
  });

  const lowStock = materials.filter((m) => m.stock <= m.minStock);
  const totalValue = materials.reduce(
    (sum, m) => sum + Math.max(0, m.stock) * Math.max(0, m.costPerUnit),
    0
  );

  const lines: string[] = [
    "Ringkasan Stok Bahan Baku (Read-Only)",
    `Total jenis bahan: ${materials.length}`,
    `Bahan menipis (<= min): ${lowStock.length}`,
    `Estimasi nilai stok: ${formatRupiah(totalValue)}`,
  ];

  if (lowStock.length === 0) {
    lines.push("\nSemua bahan baku di atas batas minimum.");
  } else {
    lines.push("\nPerlu restock / cek fisik:");
    for (const item of lowStock.slice(0, 15)) {
      lines.push(
        `- ${item.name}: ${item.stock} ${item.unit} (min ${item.minStock} ${item.unit})`
      );
    }
    if (lowStock.length > 15) {
      lines.push(`...dan ${lowStock.length - 15} bahan lainnya.`);
    }
  }

  return lines.join("\n");
}

export async function getOmzetSummaryText(): Promise<string> {
  const now = new Date();
  const startOfDay = getWibStartOfDay(now);
  const startOfMonth = getWibStartOfMonth(now);

  const [monthOrders, monthPayments] = await Promise.all([
    prisma.order.findMany({
      where: {
        isVoided: false,
        status: { not: "dibatalkan" },
        createdAt: { gte: startOfMonth },
      },
      select: {
        totalAmount: true,
        orderSource: true,
        createdAt: true,
      },
    }),
    prisma.payment.findMany({
      where: {
        paidAt: { gte: startOfMonth },
        order: {
          isVoided: false,
          status: { not: "dibatalkan" },
        },
      },
      select: {
        method: true,
        amount: true,
      },
    }),
  ]);

  const todayOrders = monthOrders.filter((o) => o.createdAt >= startOfDay);

  const sumTotal = (list: typeof monthOrders) =>
    list.reduce((sum, o) => sum + (Number.isFinite(o.totalAmount) ? o.totalAmount : 0), 0);

  const todayTotal = sumTotal(todayOrders);
  const monthTotal = sumTotal(monthOrders);

  const todayPo = todayOrders.filter((o) => o.orderSource === "PO").length;
  const todayDirect = todayOrders.filter((o) => o.orderSource === "DIRECT").length;

  const paymentTotals = new Map<string, number>();
  for (const p of monthPayments) {
    const key = (p.method || "lainnya").toUpperCase();
    const amount = Number.isFinite(p.amount) ? p.amount : 0;
    paymentTotals.set(key, (paymentTotals.get(key) ?? 0) + amount);
  }

  const paymentLines = Array.from(paymentTotals.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([method, amount]) => `- ${method}: ${formatRupiah(amount)}`);

  const lines = [
    "Ringkasan Omzet POS (Read-Only, WIB)",
    `Tanggal: ${formatWibDate(now)}`,
    "",
    `Hari ini: ${formatRupiah(todayTotal)} (${todayOrders.length} order: ${todayDirect} Direct, ${todayPo} PO)`,
    `Bulan ini: ${formatRupiah(monthTotal)} (${monthOrders.length} order)`,
  ];

  if (paymentLines.length > 0) {
    lines.push("", "Pembayaran masuk bulan ini:", ...paymentLines);
  }

  return lines.join("\n");
}

export async function getPendingPoSummaryText(): Promise<string> {
  const where = {
    orderSource: "PO",
    isVoided: false,
    status: { notIn: ["selesai", "dibatalkan"] },
  };

  const [totalActive, pos] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      select: {
        orderNumber: true,
        status: true,
        pickupDate: true,
        totalAmount: true,
        customerName: true,
        customer: { select: { name: true } },
        items: {
          where: { isVoided: false },
          select: {
            qty: true,
            product: { select: { name: true } },
            variant: { select: { packaging: true, size: true } },
          },
        },
      },
      orderBy: [{ pickupDate: "asc" }, { createdAt: "desc" }],
      take: 15,
    }),
  ]);

  if (totalActive === 0) {
    return "PO Belum Diambil (Read-Only)\n\nTidak ada Pre-Order aktif saat ini.";
  }

  const lines = [`PO Belum Diambil (${totalActive} aktif, Read-Only)`, ""];
  for (const po of pos) {
    const name = po.customer?.name || po.customerName || "Tanpa Nama";
    const itemsText = po.items
      .map((i) => {
        const variant = i.variant ? ` (${i.variant.packaging} ${i.variant.size})` : "";
        return `${i.qty}x ${i.product.name}${variant}`;
      })
      .join(", ");
    lines.push(
      `- ${po.orderNumber} | ${name} | ${po.status}\n  Ambil: ${formatWibDate(po.pickupDate)} | ${formatRupiah(po.totalAmount)}\n  Item: ${itemsText || "-"}`
    );
  }
  if (totalActive > pos.length) {
    lines.push(`\n...dan ${totalActive - pos.length} PO lainnya.`);
  }

  return lines.join("\n");
}

export async function getDailyFinanceReportText(): Promise<string> {
  const now = new Date();
  const startOfDay = getWibStartOfDay(now);

  const [latestCash, latestQris, todayOrders, todayPayments] = await Promise.all([
    prisma.cashRecord.findFirst({
      where: { account: "CASH" },
      orderBy: [{ date: "desc" }, { seqNo: "desc" }, { createdAt: "desc" }],
      select: { balance: true, date: true },
    }),
    prisma.cashRecord.findFirst({
      where: { account: "QRIS" },
      orderBy: [{ date: "desc" }, { seqNo: "desc" }, { createdAt: "desc" }],
      select: { balance: true, date: true },
    }),
    prisma.order.findMany({
      where: {
        isVoided: false,
        status: { not: "dibatalkan" },
        createdAt: { gte: startOfDay },
      },
      select: { totalAmount: true },
    }),
    prisma.payment.findMany({
      where: {
        paidAt: { gte: startOfDay },
        order: {
          isVoided: false,
          status: { not: "dibatalkan" },
        },
      },
      select: { method: true, amount: true },
    }),
  ]);

  const cashBalance = Number.isFinite(latestCash?.balance) ? latestCash!.balance : 0;
  const qrisBalance = Number.isFinite(latestQris?.balance) ? latestQris!.balance : 0;
  const totalBalance = cashBalance + qrisBalance;

  const todayOmzet = todayOrders.reduce(
    (sum, o) => sum + (Number.isFinite(o.totalAmount) ? o.totalAmount : 0),
    0
  );

  const todayByMethod = new Map<string, number>();
  for (const p of todayPayments) {
    const key = (p.method || "lainnya").toUpperCase();
    const amount = Number.isFinite(p.amount) ? p.amount : 0;
    todayByMethod.set(key, (todayByMethod.get(key) ?? 0) + amount);
  }

  const lines = [
    "Laporan Keuangan Harian (21.00 WIB, Read-Only)",
    `Tanggal: ${formatWibDate(now)}`,
    "",
    "Saldo Kas Terakhir:",
    `- Cash: ${formatRupiah(cashBalance)}`,
    `- QRIS: ${formatRupiah(qrisBalance)}`,
    `- Total Saldo: ${formatRupiah(totalBalance)}`,
    "",
    `Transaksi Hari Ini: ${formatRupiah(todayOmzet)} (${todayOrders.length} order)`,
  ];

  if (todayByMethod.size > 0) {
    lines.push("Pembayaran Masuk Hari Ini:");
    for (const [method, amount] of Array.from(todayByMethod.entries()).sort(
      (a, b) => b[1] - a[1]
    )) {
      lines.push(`- ${method}: ${formatRupiah(amount)}`);
    }
  } else {
    lines.push("- Tidak ada pembayaran masuk hari ini.");
  }

  return lines.join("\n");
}

export async function getWeeklySummaryText(): Promise<string> {
  const now = new Date();
  const startOfToday = getWibStartOfDay(now);
  const startOf7Days = new Date(startOfToday.getTime() - 7 * 24 * 60 * 60 * 1000);

  const [orders, payments] = await Promise.all([
    prisma.order.findMany({
      where: {
        isVoided: false,
        status: { not: "dibatalkan" },
        createdAt: { gte: startOf7Days, lt: startOfToday },
      },
      select: {
        totalAmount: true,
        orderSource: true,
        items: {
          where: { isVoided: false },
          select: {
            qty: true,
            product: { select: { name: true } },
          },
        },
      },
    }),
    prisma.payment.findMany({
      where: {
        paidAt: { gte: startOf7Days, lt: startOfToday },
        order: { isVoided: false, status: { not: "dibatalkan" } },
      },
      select: { method: true, amount: true },
    }),
  ]);

  const omzet = orders.reduce(
    (s, o) => s + (Number.isFinite(o.totalAmount) ? o.totalAmount : 0),
    0
  );
  const poCount = orders.filter((o) => o.orderSource === "PO").length;
  const directCount = orders.filter((o) => o.orderSource === "DIRECT").length;

  const prodQty = new Map<string, number>();
  for (const o of orders) {
    for (const it of o.items) {
      prodQty.set(it.product.name, (prodQty.get(it.product.name) ?? 0) + it.qty);
    }
  }
  const top3 = Array.from(prodQty.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  const payTotals = new Map<string, number>();
  for (const p of payments) {
    const k = (p.method || "LAINNYA").toUpperCase();
    payTotals.set(k, (payTotals.get(k) ?? 0) + (Number.isFinite(p.amount) ? p.amount : 0));
  }

  const lines = [
    "Rekap Mingguan (7 Hari Terakhir, Read-Only)",
    `Total Omzet: ${formatRupiah(omzet)}`,
    `Total Order: ${orders.length} (${directCount} Direct, ${poCount} PO)`,
  ];

  if (top3.length > 0) {
    lines.push("", "Top 3 Menu:");
    top3.forEach(([name, qty], i) => lines.push(`${i + 1}. ${name} (${qty} pcs)`));
  }

  if (payTotals.size > 0) {
    lines.push("", "Pembayaran Masuk:");
    for (const [m, amt] of Array.from(payTotals.entries()).sort((a, b) => b[1] - a[1])) {
      lines.push(`- ${m}: ${formatRupiah(amt)}`);
    }
  }

  return lines.join("\n");
}

export async function getMorningBriefText(chatId?: string): Promise<string> {
  const now = new Date();
  const isMondayWib =
    new Intl.DateTimeFormat("en-US", { timeZone: WIB_TZ, weekday: "short" }).format(
      now
    ) === "Mon";

  const [materials, activePos, openBelanja, expiringBatches] = await Promise.all([
    prisma.rawMaterial.findMany({
      select: { name: true, stock: true, minStock: true, unit: true },
      orderBy: [{ stock: "asc" }, { name: "asc" }],
    }),
    prisma.order.findMany({
      where: {
        orderSource: "PO",
        isVoided: false,
        status: { notIn: ["selesai", "dibatalkan"] },
      },
      select: {
        orderNumber: true,
        status: true,
        pickupDate: true,
        customerName: true,
        customer: { select: { name: true } },
      },
      orderBy: [{ pickupDate: "asc" }, { createdAt: "desc" }],
      take: 10,
    }),
    chatId
      ? prisma.botRecord.findMany({
          where: { kind: "belanja", chatId, status: "open" },
          select: { text: true },
          orderBy: { createdAt: "asc" },
          take: 10,
        })
      : Promise.resolve([]),
    getExpiringBatches(7),
  ]);

  const lowStock = materials.filter((m) => m.stock <= m.minStock);

  const lines: string[] = [
    `Briefing Pagi Dua Carita Coffee (08.00 WIB)`,
    `Tanggal: ${formatWibDate(now)}`,
    "",
    `1. Stok Bahan Menipis: ${lowStock.length} / ${materials.length} jenis`,
  ];

  if (lowStock.length === 0) {
    lines.push("   Semua bahan aman di atas batas minimum.");
  } else {
    for (const m of lowStock.slice(0, 10)) {
      lines.push(`   - ${m.name}: ${m.stock} ${m.unit} (min ${m.minStock})`);
    }
    if (lowStock.length > 10) {
      lines.push(`   ...dan ${lowStock.length - 10} bahan lainnya.`);
    }
  }

  lines.push("", `2. PO Aktif Belum Diambil: ${activePos.length}`);
  if (activePos.length === 0) {
    lines.push("   Tidak ada PO aktif saat ini.");
  } else {
    for (const po of activePos) {
      const name = po.customer?.name || po.customerName || "Tanpa Nama";
      lines.push(
        `   - ${po.orderNumber} | ${name} | ${formatWibDate(po.pickupDate)} (${po.status})`
      );
    }
  }

  if (openBelanja.length > 0) {
    lines.push("", `3. Daftar Belanja Aktif: ${openBelanja.length} item`);
    for (const b of openBelanja) {
      lines.push(`   - ${b.text}`);
    }
  }

  if (expiringBatches.length > 0) {
    lines.push("", `4. Alert Expired FEFO (<= 7 hari): ${expiringBatches.length} batch`);
    const nowMs = Date.now();
    for (const b of expiringBatches.slice(0, 8)) {
      const exp = b.expiryDate!;
      const daysLeft = Math.ceil((exp.getTime() - nowMs) / (24 * 60 * 60 * 1000));
      const tag = daysLeft < 0 ? `EXPIRED ${Math.abs(daysLeft)} hr lalu` : daysLeft === 0 ? "EXPIRED HARI INI" : `${daysLeft} hr lagi`;
      lines.push(`   - ${b.rawMaterial.name}: ${b.qtyRemaining} ${b.rawMaterial.unit} (${tag})`);
    }
  }

  if (isMondayWib) {
    const weekly = await getWeeklySummaryText();
    lines.push("", "─────────────────", weekly);
  }

  return lines.join("\n");
}

export { getExpiryAlertText };

export async function getPosContextForAi(): Promise<string> {
  const [stock, omzet, po] = await Promise.all([
    getStockSummaryText(),
    getOmzetSummaryText(),
    getPendingPoSummaryText(),
  ]);

  return [stock, "", omzet, "", po].join("\n");
}
