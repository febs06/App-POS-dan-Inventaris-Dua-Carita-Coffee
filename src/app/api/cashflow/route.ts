import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/cashflow
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const account = searchParams.get("account"); // "CASH" | "QRIS" | "all"
    const month = searchParams.get("month"); // "1" - "12" or "all"
    const year = searchParams.get("year") || "2026";
    const type = searchParams.get("type"); // "MASUK" | "KELUAR" | "all"
    const category = searchParams.get("category"); // "PENJUALAN", etc.
    const search = searchParams.get("search");

    const where: any = {};

    if (account && account !== "all") {
      where.account = account;
    }

    if (type && type !== "all") {
      where.type = type;
    }

    if (category && category !== "all") {
      where.category = category;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { notes: { contains: search, mode: "insensitive" } },
        { cashier: { contains: search, mode: "insensitive" } },
      ];
    }

    // Filter by month/year if specified
    if (month && month !== "all") {
      let monthNum: number;
      let yearNum: number;
      if (month.includes("-")) {
        const parts = month.split("-");
        yearNum = parseInt(parts[0], 10);
        monthNum = parseInt(parts[1], 10);
      } else {
        monthNum = parseInt(month, 10);
        yearNum = parseInt(year, 10);
      }
      const startDate = new Date(Date.UTC(yearNum, monthNum - 1, 1, 0, 0, 0));
      const endDate = new Date(Date.UTC(yearNum, monthNum, 0, 23, 59, 59, 999));
      where.date = {
        gte: startDate,
        lte: endDate,
      };
    }

    const limitParam = searchParams.get("limit");
    const offsetParam = searchParams.get("offset");
    const orderParam = searchParams.get("order") === "desc" ? "desc" : "asc";
    const take = limitParam ? Math.min(Math.max(1, parseInt(limitParam, 10) || 50), 500) : undefined;
    const skip = offsetParam ? Math.max(0, parseInt(offsetParam, 10) || 0) : undefined;

    // Parallel optimized queries (replaces 4 sequential full-table scans!)
    const [
      records,
      latestCash,
      latestQris,
      totalCashCount,
      totalQrisCount,
      filteredSums,
      filteredCount,
      allRecordsDates,
    ] = await Promise.all([
      prisma.cashRecord.findMany({
        where,
        orderBy: [{ date: orderParam }, { seqNo: orderParam }, { createdAt: orderParam }],
        ...(take !== undefined ? { take } : {}),
        ...(skip !== undefined ? { skip } : {}),
      }),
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
      prisma.cashRecord.count({ where: { account: "CASH" } }),
      prisma.cashRecord.count({ where: { account: "QRIS" } }),
      prisma.cashRecord.groupBy({
        by: ["type"],
        where,
        _sum: { amount: true },
      }),
      prisma.cashRecord.count({ where }),
      prisma.cashRecord.findMany({
        select: { date: true },
        distinct: ["date"],
        orderBy: { date: "asc" },
      }),
    ]);

    const cashBalance = latestCash ? latestCash.balance : 0;
    const qrisBalance = latestQris ? latestQris.balance : 0;
    const totalLiquidity = cashBalance + qrisBalance;

    // Subtotal for currently filtered records (accurate even when paginated)
    let filteredMasuk = 0;
    let filteredKeluar = 0;
    for (const g of filteredSums) {
      if (g.type === "MASUK") filteredMasuk = g._sum.amount ?? 0;
      if (g.type === "KELUAR") filteredKeluar = g._sum.amount ?? 0;
    }

    // Determine current display balance
    let currentBalance = totalLiquidity;
    if (account === "CASH") currentBalance = cashBalance;
    if (account === "QRIS") currentBalance = qrisBalance;

    // Indonesian Month Names
    const monthNames = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];

    const monthsMap = new Map<string, { label: string; value: string; year: number; month: number }>();

    // Dynamic months from actual records (plus current month)
    const now = new Date();
    const curY = now.getUTCFullYear();
    const curM = now.getUTCMonth() + 1;
    monthsMap.set(`${curY}-${curM}`, {
      label: `${monthNames[curM - 1]} ${curY}`,
      value: `${curY}-${curM}`,
      year: curY,
      month: curM,
    });

    for (const r of allRecordsDates) {
      const d = new Date(r.date);
      const m = d.getUTCMonth() + 1;
      const y = d.getUTCFullYear();
      const key = `${y}-${m}`;
      if (!monthsMap.has(key)) {
        monthsMap.set(key, {
          label: `${monthNames[m - 1]} ${y}`,
          value: key,
          year: y,
          month: m,
        });
      }
    }

    const availableMonths = [
      { label: "Semua Bulan", value: "all" },
      ...Array.from(monthsMap.values()).sort((a, b) => a.year - b.year || a.month - b.month)
    ];

    return NextResponse.json(
      {
        records,
        summary: {
          currentBalance,
          cashBalance,
          qrisBalance,
          totalLiquidity,
          latestCashDate: latestCash ? latestCash.date : null,
          latestQrisDate: latestQris ? latestQris.date : null,
          totalCashCount,
          totalQrisCount,
          totalMasuk: filteredMasuk,
          totalKeluar: filteredKeluar,
          netCashFlow: filteredMasuk - filteredKeluar,
          totalTransactions: filteredCount,
          availableMonths,
        },
        pagination: {
          returned: records.length,
          total: filteredCount,
          offset: skip ?? 0,
          limit: take ?? null,
          hasMore: take !== undefined ? (skip ?? 0) + records.length < filteredCount : false,
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error: any) {
    console.error("GET /api/cashflow error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

async function recalculateAccountRunningBalances(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  accountType: "CASH" | "QRIS",
  preservedOpeningBalance?: number
) {
  const rows = await tx.cashRecord.findMany({
    where: { account: accountType },
    orderBy: [{ date: "asc" }, { seqNo: "asc" }, { createdAt: "asc" }],
  });
  if (rows.length === 0) return;

  // Preserve pre-ledger opening balance (e.g. QRIS Rp 499.255 prior to 2026-04-01)
  const first = rows[0];
  const firstDelta = first.type === "MASUK" ? first.amount : -first.amount;
  let running =
    preservedOpeningBalance !== undefined
      ? preservedOpeningBalance
      : first.balance - firstDelta;

  const updates: Promise<unknown>[] = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    running += r.type === "MASUK" ? r.amount : -r.amount;
    const nextSeq = i + 1;
    if (r.balance !== running || r.seqNo !== nextSeq) {
      updates.push(
        tx.cashRecord.update({
          where: { id: r.id },
          data: { balance: running, seqNo: nextSeq },
        })
      );
    }
  }
  if (updates.length > 0) {
    await Promise.all(updates);
  }
}

// POST /api/cashflow
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { account = "CASH", name, type, category, amount, notes, cashier, date } = body;

    if (!name || !type || !category || amount === undefined) {
      return NextResponse.json(
        { error: "Nama, tipe (MASUK/KELUAR), kategori, dan nominal wajib diisi" },
        { status: 400 }
      );
    }

    if (type !== "MASUK" && type !== "KELUAR") {
      return NextResponse.json(
        { error: "Tipe transaksi harus MASUK atau KELUAR" },
        { status: 400 }
      );
    }

    const parsedAmount = Math.abs(parseFloat(amount));
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return NextResponse.json(
        { error: "Nominal harus berupa angka valid lebih dari 0" },
        { status: 400 }
      );
    }

    const accountType = account === "QRIS" ? "QRIS" : "CASH";
    const recordDate = date ? new Date(date) : new Date();
    if (Number.isNaN(recordDate.getTime())) {
      return NextResponse.json(
        { error: "Format tanggal tidak valid" },
        { status: 400 }
      );
    }

    const newRecord = await prisma.$transaction(async (tx) => {
      const firstRecord = await tx.cashRecord.findFirst({
        where: { account: accountType },
        orderBy: [{ date: "asc" }, { seqNo: "asc" }, { createdAt: "asc" }],
      });
      const openingBalance = firstRecord
        ? firstRecord.balance - (firstRecord.type === "MASUK" ? firstRecord.amount : -firstRecord.amount)
        : 0;

      const latestRecord = await tx.cashRecord.findFirst({
        where: { account: accountType },
        orderBy: [{ date: "desc" }, { seqNo: "desc" }, { createdAt: "desc" }],
      });

      const lastBalance = latestRecord ? latestRecord.balance : 0;
      const lastSeqNo = latestRecord?.seqNo ? latestRecord.seqNo : 0;
      const tempBalance =
        type === "MASUK" ? lastBalance + parsedAmount : lastBalance - parsedAmount;

      const created = await tx.cashRecord.create({
        data: {
          account: accountType,
          seqNo: lastSeqNo + 1,
          date: recordDate,
          name: name.trim(),
          type,
          category,
          amount: parsedAmount,
          balance: tempBalance,
          notes: notes?.trim() || null,
          cashier: cashier?.trim() || null,
        },
      });

      await recalculateAccountRunningBalances(tx, accountType, openingBalance);
      return tx.cashRecord.findUnique({ where: { id: created.id } });
    }, { timeout: 15000 });

    return NextResponse.json(newRecord, { status: 201 });
  } catch (error: any) {
    console.error("POST /api/cashflow error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE /api/cashflow
export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID wajib disertakan" }, { status: 400 });
    }

    const deleted = await prisma.$transaction(async (tx) => {
      const target = await tx.cashRecord.findUnique({ where: { id } });
      if (!target) return false;

      const accountType = target.account === "QRIS" ? "QRIS" : "CASH";
      const firstRecord = await tx.cashRecord.findFirst({
        where: { account: accountType },
        orderBy: [{ date: "asc" }, { seqNo: "asc" }, { createdAt: "asc" }],
      });
      const openingBalance = firstRecord
        ? firstRecord.balance - (firstRecord.type === "MASUK" ? firstRecord.amount : -firstRecord.amount)
        : 0;

      await tx.cashRecord.delete({ where: { id } });
      await recalculateAccountRunningBalances(tx, accountType, openingBalance);
      return true;
    }, { timeout: 15000 });

    if (!deleted) {
      return NextResponse.json({ error: "Catatan kas tidak ditemukan" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("DELETE /api/cashflow error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
