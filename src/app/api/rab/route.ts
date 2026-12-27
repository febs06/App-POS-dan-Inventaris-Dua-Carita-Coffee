import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/rab
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const month = searchParams.get("month"); // "MEI 2026", "JUNI 2026", etc. or "all"
    const fundedBy = searchParams.get("fundedBy"); // "DCC", "Febri", etc. or "all"
    const search = searchParams.get("search");

    const where: any = {};

    if (month && month !== "all") {
      where.month = month;
    }

    if (fundedBy && fundedBy !== "all") {
      where.fundedBy = fundedBy;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { notes: { contains: search, mode: "insensitive" } },
      ];
    }

    const items = await prisma.rabItem.findMany({
      where,
      orderBy: [{ month: "asc" }, { seqNo: "asc" }],
    });

    // Compute summaries across all items
    const allItems = await prisma.rabItem.findMany({
      orderBy: [{ month: "asc" }, { seqNo: "asc" }],
    });

    const monthTotals: Record<string, number> = {};
    const funderTotals: Record<string, number> = {};
    const funderCounts: Record<string, number> = {};
    let grandTotal = 0;
    let realizedTotal = 0;
    let plannedTotal = 0;

    for (const item of allItems) {
      grandTotal += item.totalPrice;
      if (item.status === "REALIZED") realizedTotal += item.totalPrice;
      else plannedTotal += item.totalPrice;

      // Month breakdown
      monthTotals[item.month] = (monthTotals[item.month] || 0) + item.totalPrice;

      // Funder breakdown
      const f = item.fundedBy || "DCC";
      funderTotals[f] = (funderTotals[f] || 0) + item.totalPrice;
      funderCounts[f] = (funderCounts[f] || 0) + 1;
    }

    // Filtered subtotal
    const filteredTotal = items.reduce((acc, i) => acc + i.totalPrice, 0);

    const monthNamesUpper = [
      "JANUARI", "FEBRUARI", "MARET", "APRIL", "MEI", "JUNI",
      "JULI", "AGUSTUS", "SEPTEMBER", "OKTOBER", "NOVEMBER", "DESEMBER",
    ];
    const curYear = new Date().getFullYear();
    const rabMonthSet = new Set<string>();
    for (const item of allItems) {
      if (item.month) rabMonthSet.add(item.month.trim().toUpperCase());
    }
    for (const y of [curYear, curYear + 1]) {
      for (const mName of monthNamesUpper) {
        rabMonthSet.add(`${mName} ${y}`);
      }
    }

    const availableMonths = [
      { label: "Semua Bulan", value: "all" },
      ...Array.from(rabMonthSet).map((m) => {
        const label = m
          .toLowerCase()
          .split(" ")
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(" ");
        return { label, value: m };
      }),
    ];

    return NextResponse.json(
      {
        items,
        summary: {
          grandTotal,
          realizedTotal,
          plannedTotal,
          filteredTotal,
          totalItems: items.length,
          allItemsCount: allItems.length,
          monthTotals,
          funderTotals,
          funderCounts,
          availableMonths,
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error: any) {
    console.error("GET /api/rab error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST /api/rab
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { month, name, qty, unit, unitPrice, notes, fundedBy } = body;

    if (!month || !name || unitPrice === undefined) {
      return NextResponse.json(
        { error: "Bulan, nama item, dan harga satuan wajib diisi" },
        { status: 400 }
      );
    }

    const parsedQty = qty !== undefined && qty !== null && qty !== "" ? parseFloat(qty) : 1;
    const parsedUnitPrice = parseFloat(unitPrice);
    if (!Number.isFinite(parsedQty) || parsedQty < 0 || !Number.isFinite(parsedUnitPrice) || parsedUnitPrice < 0) {
      return NextResponse.json(
        { error: "Qty dan harga satuan harus berupa angka valid dan tidak negatif" },
        { status: 400 }
      );
    }
    const totalPrice = parsedQty * parsedUnitPrice;
    const normalizedMonth = month.trim().toUpperCase();
    const yearMatch = normalizedMonth.match(/\b(20\d{2})\b/);
    const parsedYear = yearMatch ? parseInt(yearMatch[1], 10) : new Date().getFullYear();

    // Find the latest seqNo in this month
    const latest = await prisma.rabItem.findFirst({
      where: { month: normalizedMonth },
      orderBy: { seqNo: "desc" },
    });
    const nextSeq = (latest?.seqNo || 0) + 1;

    const newItem = await prisma.rabItem.create({
      data: {
        month: normalizedMonth,
        year: parsedYear,
        seqNo: nextSeq,
        name: name.trim(),
        qty: parsedQty,
        unit: unit?.trim() || "Pcs",
        unitPrice: parsedUnitPrice,
        totalPrice,
        notes: notes?.trim() || null,
        fundedBy: fundedBy?.trim() || "DCC",
        status: "PLANNED",
      },
    });

    return NextResponse.json(newItem, { status: 201 });
  } catch (error: any) {
    console.error("POST /api/rab error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE /api/rab
export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID wajib disertakan" }, { status: 400 });
    }

    await prisma.rabItem.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("DELETE /api/rab error:", error);
    if (error?.code === "P2025") {
      return NextResponse.json({ error: "Item RAB tidak ditemukan" }, { status: 404 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
