import { prisma } from "@/lib/prisma";
import { formatRupiah } from "@/lib/format";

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

export async function getPosContextForAi(): Promise<string> {
  const [stock, omzet, po] = await Promise.all([
    getStockSummaryText(),
    getOmzetSummaryText(),
    getPendingPoSummaryText(),
  ]);

  return [stock, "", omzet, "", po].join("\n");
}
