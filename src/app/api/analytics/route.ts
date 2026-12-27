import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { normalizeProductName } from "@/lib/format";

function getWibDateKey(dateInput: Date | string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(dateInput));
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const range = searchParams.get("range") || "all"; // all, this_year, YYYY, this_month, last_month, 90, 30, 14, 7

    const where: any = { isVoided: false };
    const now = new Date();

    if (range === "all") {
      // Tampilkan seluruh riwayat transaksi tanpa batas tanggal
    } else if (range === "this_year") {
      const y = now.getFullYear();
      where.createdAt = {
        gte: new Date(y, 0, 1),
        lte: new Date(y, 11, 31, 23, 59, 59, 999),
      };
    } else if (/^\d{4}$/.test(range)) {
      const y = parseInt(range, 10);
      where.createdAt = {
        gte: new Date(y, 0, 1),
        lte: new Date(y, 11, 31, 23, 59, 59, 999),
      };
    } else if (range === "this_month") {
      where.createdAt = {
        gte: new Date(now.getFullYear(), now.getMonth(), 1),
        lte: new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999),
      };
    } else if (range === "last_month") {
      where.createdAt = {
        gte: new Date(now.getFullYear(), now.getMonth() - 1, 1),
        lte: new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999),
      };
    } else {
      const days = parseInt(range, 10) || 30;
      const sinceDate = new Date();
      sinceDate.setDate(sinceDate.getDate() - days);
      where.createdAt = { gte: sinceDate };
    }

    // Ambil semua order aktif (tidak void) dan seluruh varian beserta resep (HPP aktual)
    const [orders, allVariants] = await Promise.all([
      prisma.order.findMany({
        where,
        include: {
          event: true,
          customer: true,
          voucher: true,
          payments: true,
          items: {
            include: { product: true, variant: true },
          },
        },
        orderBy: { createdAt: "asc" },
      }),
      prisma.productVariant.findMany({
        include: {
          ingredients: {
            include: { rawMaterial: true },
          },
        },
      }),
    ]);

    const variantById = new Map<string, (typeof allVariants)[number]>();
    const variantsByProductId = new Map<string, (typeof allVariants)[number][]>();
    const unitCostByVariantId = new Map<string, number>();

    for (const v of allVariants) {
      variantById.set(v.id, v);
      const list = variantsByProductId.get(v.productId);
      if (list) {
        list.push(v);
      } else {
        variantsByProductId.set(v.productId, [v]);
      }
      const recipeHpp = v.ingredients.reduce(
        (sum, ing) => sum + ing.amount * (ing.rawMaterial?.costPerUnit ?? 0),
        0
      );
      unitCostByVariantId.set(v.id, recipeHpp > 0 ? recipeHpp : v.cost);
    }

    // 1. Stat Cards
    const totalRevenue = orders.reduce((sum, o) => sum + o.totalAmount, 0);
    const totalOrders = orders.length;
    const avgOrderValue = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;
    const totalDiscount = orders.reduce((sum, o) => sum + o.discountAmount, 0);

    // Hitung HPP berbasis resep varian (Priority 1-4) & akumulasi per event
    let matchedCost = 0;
    let matchedRevenue = 0;
    let estimatedRevenue = 0;

    const eventMap: Record<
      string,
      { name: string; revenue: number; orders: number; matchedCost: number; estimatedRevenue: number }
    > = {};

    orders.forEach((o) => {
      const evName = o.event ? o.event.name : "Non-Event / PO Lepas";
      if (!eventMap[evName]) {
        eventMap[evName] = {
          name: evName,
          revenue: 0,
          orders: 0,
          matchedCost: 0,
          estimatedRevenue: 0,
        };
      }
      eventMap[evName].revenue += o.totalAmount;
      eventMap[evName].orders += 1;

      const activeItems = o.items.filter((item) => !item.isVoided);

      // Priority 4: Order tanpa rincian item (data lama Apr-Agu) -> estimasi HPP
      if (activeItems.length === 0) {
        estimatedRevenue += o.totalAmount;
        eventMap[evName].estimatedRevenue += o.totalAmount;
        return;
      }

      activeItems.forEach((item) => {
        const lineRevenue = item.qty * item.price;
        let matchedVariant: (typeof allVariants)[number] | null = null;

        // Priority 1: variantId tersedia dan cocok
        if (item.variantId && variantById.has(item.variantId)) {
          matchedVariant = variantById.get(item.variantId) ?? null;
        } else {
          // Priority 2: cocokkan productId + price; jika ganda prioritaskan kemasan "Cup"
          const candidates = (variantsByProductId.get(item.productId) || []).filter(
            (v) => v.price === item.price
          );
          if (candidates.length > 0) {
            matchedVariant = candidates.find((v) => v.packaging === "Cup") ?? candidates[0];
          }
        }

        if (matchedVariant) {
          const unitCost = unitCostByVariantId.get(matchedVariant.id) ?? 0;
          const lineCost = item.qty * unitCost;
          matchedCost += lineCost;
          matchedRevenue += lineRevenue;
          eventMap[evName].matchedCost += lineCost;
        } else {
          // Priority 3: item lump-sum tanpa padanan varian -> jangan pakai Product.cost
          estimatedRevenue += lineRevenue;
          eventMap[evName].estimatedRevenue += lineRevenue;
        }
      });
    });

    let avgHppRatio = matchedRevenue > 0 ? matchedCost / matchedRevenue : 0;

    // Fallback: jika rentang terpilih hanya berisi order tanpa rincian item, hitung rasio HPP global agar tidak muncul margin palsu 100%
    if (matchedRevenue === 0 && estimatedRevenue > 0) {
      const allActiveOrders = await prisma.order.findMany({
        where: { isVoided: false },
        select: {
          items: {
            where: { isVoided: false },
            select: { productId: true, variantId: true, qty: true, price: true },
          },
        },
      });
      let gMatchedCost = 0;
      let gMatchedRev = 0;
      for (const ao of allActiveOrders) {
        for (const it of ao.items) {
          let mv: (typeof allVariants)[number] | null = null;
          if (it.variantId && variantById.has(it.variantId)) {
            mv = variantById.get(it.variantId) ?? null;
          } else {
            const cands = (variantsByProductId.get(it.productId) || []).filter(
              (v) => v.price === it.price
            );
            if (cands.length > 0) {
              mv = cands.find((v) => v.packaging === "Cup") ?? cands[0];
            }
          }
          if (mv) {
            gMatchedCost += it.qty * (unitCostByVariantId.get(mv.id) ?? 0);
            gMatchedRev += it.qty * it.price;
          }
        }
      }
      if (gMatchedRev > 0) {
        avgHppRatio = gMatchedCost / gMatchedRev;
      }
    }

    const estimatedCost = estimatedRevenue * avgHppRatio;
    const totalCost = Math.round(matchedCost + estimatedCost);
    const grossProfit = Math.round(totalRevenue - totalCost);
    const profitMarginPct =
      totalRevenue > 0 ? Math.round((grossProfit / totalRevenue) * 1000) / 10 : 0;
    const hasEstimatedCost = estimatedRevenue > 0;
    const avgHppRatioPct = Math.round(avgHppRatio * 1000) / 10;
    const roundedEstimatedRevenue = Math.round(estimatedRevenue);
    const roundedMatchedRevenue = Math.round(matchedRevenue);

    // 2. Trend Omzet per Tanggal WIB (Line Chart)
    const revenueMap: Record<string, { date: string; direct: number; po: number; total: number }> = {};
    orders.forEach((o) => {
      const d = getWibDateKey(o.createdAt);
      if (!revenueMap[d]) {
        revenueMap[d] = { date: d, direct: 0, po: 0, total: 0 };
      }
      if (o.orderSource === "DIRECT") {
        revenueMap[d].direct += o.totalAmount;
      } else {
        revenueMap[d].po += o.totalAmount;
      }
      revenueMap[d].total += o.totalAmount;
    });
    const revenueTrend = Object.values(revenueMap).sort((a, b) => a.date.localeCompare(b.date));

    // 3. Perbandingan Performa PO vs Direct
    let poRevenue = 0;
    let directRevenue = 0;
    let poCount = 0;
    let directCount = 0;

    orders.forEach((o) => {
      if (o.orderSource === "PO") {
        poRevenue += o.totalAmount;
        poCount++;
      } else {
        directRevenue += o.totalAmount;
        directCount++;
      }
    });

    const sourceComparison = [
      { name: "Pre-Order (PO)", revenue: poRevenue, count: poCount, color: "#F5C6C0" },
      { name: "Direct Booth (Kasir)", revenue: directRevenue, count: directCount, color: "#34D399" },
    ];

    // 4. Perbandingan Event (Bar Chart + Laba/Margin)
    const eventComparison = Object.values(eventMap)
      .map((ev) => {
        const cost = Math.round(ev.matchedCost + ev.estimatedRevenue * avgHppRatio);
        const profit = Math.round(ev.revenue - cost);
        const marginPct = ev.revenue > 0 ? Math.round((profit / ev.revenue) * 1000) / 10 : 0;
        return {
          name: ev.name,
          revenue: ev.revenue,
          orders: ev.orders,
          cost,
          profit,
          marginPct,
          hasEstimatedCost: ev.estimatedRevenue > 0,
        };
      })
      .sort((a, b) => b.revenue - a.revenue);

    // 5. Produk Terlaris (Top 8 - Agregasi nama dasar tanpa varian ukuran)
    const productMap: Record<string, { name: string; qty: number; revenue: number }> = {};
    orders.forEach((o) => {
      o.items.forEach((item) => {
        if (!item.isVoided) {
          const rawName = item.product?.name || "Produk";
          const pName = normalizeProductName(rawName);
          if (!productMap[pName]) {
            productMap[pName] = { name: pName, qty: 0, revenue: 0 };
          }
          productMap[pName].qty += item.qty;
          productMap[pName].revenue += item.qty * item.price;
        }
      });
    });
    const topProducts = Object.values(productMap)
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 8);

    // 6. Distribusi Metode Pembayaran (Oxblood-friendly palette + keep unknown methods)
    const paymentMap: Record<string, number> = {};
    orders.forEach((o) => {
      o.payments.forEach((p) => {
        const method = (p.method || "cash").toLowerCase().trim();
        paymentMap[method] = (paymentMap[method] || 0) + p.amount;
      });
    });
    const methodMeta: Record<string, { name: string; color: string }> = {
      qris: { name: "QRIS", color: "#38BDF8" },
      cash: { name: "Tunai (Cash)", color: "#34D399" },
      tunai: { name: "Tunai (Cash)", color: "#34D399" },
      transfer: { name: "Transfer Bank", color: "#F5C6C0" },
    };
    const extraColors = ["#FBBF24", "#A78BFA", "#FB7185", "#94A3B8"];
    const mergedPaymentMap: Record<string, { name: string; value: number; color: string }> = {};
    let extraIdx = 0;
    for (const [key, value] of Object.entries(paymentMap)) {
      if (value <= 0) continue;
      const meta = methodMeta[key];
      const displayName = meta ? meta.name : key.toUpperCase();
      if (!mergedPaymentMap[displayName]) {
        mergedPaymentMap[displayName] = {
          name: displayName,
          value: 0,
          color: meta ? meta.color : extraColors[extraIdx++ % extraColors.length],
        };
      }
      mergedPaymentMap[displayName].value += value;
    }
    const paymentDistribution = Object.values(mergedPaymentMap);

    // 7. Efektivitas Voucher
    const voucherMap: Record<string, { code: string; count: number; totalDiscount: number }> = {};
    orders.forEach((o) => {
      if (o.voucher) {
        const vCode = o.voucher.code;
        if (!voucherMap[vCode]) {
          voucherMap[vCode] = { code: vCode, count: 0, totalDiscount: 0 };
        }
        voucherMap[vCode].count += 1;
        voucherMap[vCode].totalDiscount += o.discountAmount;
      }
    });
    const voucherStats = Object.values(voucherMap);

    // 8. Rekapitulasi & Analisis Omzet Bulanan (Januari - Desember)
    const yearParam = searchParams.get("year");
    const currentYear = new Date().getFullYear();
    const targetYear = parseInt(yearParam || "", 10) || currentYear;

    const startOfYear = new Date(targetYear, 0, 1);
    const endOfYear = new Date(targetYear, 11, 31, 23, 59, 59, 999);

    const [yearOrders, allOrderDates] = await Promise.all([
      prisma.order.findMany({
        where: {
          isVoided: false,
          createdAt: {
            gte: startOfYear,
            lte: endOfYear,
          },
        },
        select: {
          createdAt: true,
          totalAmount: true,
          discountAmount: true,
          orderSource: true,
        },
        orderBy: { createdAt: "asc" },
      }),
      prisma.order.findMany({
        where: { isVoided: false },
        select: { createdAt: true },
      }),
    ]);

    const yearSet = new Set<number>([currentYear + 1, currentYear, currentYear - 1]);
    for (const od of allOrderDates) {
      yearSet.add(new Date(od.createdAt).getFullYear());
    }
    const availableYears = Array.from(yearSet).sort((a, b) => b - a);

    const monthNames = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember",
    ];
    const monthShorts = [
      "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
      "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
    ];

    const monthlyData = monthNames.map((name, idx) => ({
      monthIndex: idx,
      monthName: name,
      monthShort: monthShorts[idx],
      grossRevenue: 0,
      discount: 0,
      netRevenue: 0,
      ordersCount: 0,
      avgTicket: 0,
      directRevenue: 0,
      poRevenue: 0,
      momGrowth: 0,
    }));

    yearOrders.forEach((o) => {
      const orderDate = new Date(o.createdAt);
      const mIdx = orderDate.getMonth();
      if (monthlyData[mIdx]) {
        monthlyData[mIdx].netRevenue += o.totalAmount;
        monthlyData[mIdx].discount += o.discountAmount;
        monthlyData[mIdx].grossRevenue += o.totalAmount + o.discountAmount;
        monthlyData[mIdx].ordersCount += 1;
        if (o.orderSource === "DIRECT") {
          monthlyData[mIdx].directRevenue += o.totalAmount;
        } else {
          monthlyData[mIdx].poRevenue += o.totalAmount;
        }
      }
    });

    // Hitung rata-rata ticket dan pertumbuhan MoM
    for (let i = 0; i < monthlyData.length; i++) {
      if (monthlyData[i].ordersCount > 0) {
        monthlyData[i].avgTicket = Math.round(
          monthlyData[i].netRevenue / monthlyData[i].ordersCount
        );
      }
      if (i > 0 && monthlyData[i - 1].netRevenue > 0) {
        const diff = monthlyData[i].netRevenue - monthlyData[i - 1].netRevenue;
        monthlyData[i].momGrowth = Math.round((diff / monthlyData[i - 1].netRevenue) * 100);
      }
    }

    const annualTotalRevenue = monthlyData.reduce((sum, m) => sum + m.netRevenue, 0);
    const annualTotalOrders = monthlyData.reduce((sum, m) => sum + m.ordersCount, 0);
    const activeMonthsCount = monthlyData.filter((m) => m.ordersCount > 0).length || 1;
    const averageMonthlyRevenue = Math.round(annualTotalRevenue / activeMonthsCount);

    let bestMonth = monthlyData[0];
    monthlyData.forEach((m) => {
      if (m.netRevenue > bestMonth.netRevenue) {
        bestMonth = m;
      }
    });

    const monthlySummary = {
      selectedYear: targetYear,
      annualTotalRevenue,
      annualTotalOrders,
      averageMonthlyRevenue,
      bestMonthName: bestMonth.netRevenue > 0 ? bestMonth.monthName : "-",
      bestMonthRevenue: bestMonth.netRevenue,
    };

    return NextResponse.json(
      {
        summary: {
          totalRevenue,
          totalOrders,
          avgOrderValue,
          totalDiscount,
          totalCost,
          grossProfit,
          profitMarginPct,
          hasEstimatedCost,
          estimatedRevenue: roundedEstimatedRevenue,
          matchedRevenue: roundedMatchedRevenue,
          avgHppRatioPct,
        },
        revenueTrend,
        sourceComparison,
        eventComparison,
        topProducts,
        paymentDistribution,
        voucherStats,
        monthlyRevenue: monthlyData,
        monthlySummary,
        availableYears,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Failed to fetch analytics:", error);
    return NextResponse.json({ error: "Gagal mengambil data analitik" }, { status: 500 });
  }
}
