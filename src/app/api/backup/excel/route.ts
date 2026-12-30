import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { prisma } from "@/lib/prisma";
import { verifySessionToken } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Signature Palette — Dua Carita Coffee (Velvet Oxblood + Roasted Espresso + Burnished Gold + Cream)
const C = {
  obsidian: "FF1D0404",
  deepOxblood: "FF340807",
  oxblood: "FF5C110F",
  garnet: "FF7B1A17",
  gold: "FFC8A165",
  goldSoft: "FFF4E8D4",
  cream: "FFF8F3EC",
  linen: "FFF2EAE0",
  parchment: "FFE9DFD3",
  white: "FFFFFFFF",
  ink: "FF1B1412",
  muted: "FF6E605B",
  borderSoft: "FFDDD2C6",
  greenBg: "FFE3F2E9",
  greenFg: "FF195E34",
  amberBg: "FFFEF1CF",
  amberFg: "FF8A4B08",
  roseBg: "FFFCE1E1",
  roseFg: "FF8E1B1B",
  slateBg: "FFECE8E4",
  slateFg: "FF4A403C",
};

const WIB_TZ = "Asia/Jakarta";
const RUPIAH_FMT = '"Rp "#,##0;-"Rp "#,##0;"Rp "0';

function fmtWibDate(d: Date | string | null | undefined): string {
  if (!d) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: WIB_TZ,
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(d));
}

function fmtWibDateTime(d: Date | string | null | undefined): string {
  if (!d) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: WIB_TZ,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(d));
}

function todayWibYmd(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: WIB_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const m = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${m.year}-${m.month}-${m.day}`;
}

function thinBorder(color = C.borderSoft): Partial<ExcelJS.Borders> {
  return {
    top: { style: "thin", color: { argb: color } },
    left: { style: "thin", color: { argb: color } },
    bottom: { style: "thin", color: { argb: color } },
    right: { style: "thin", color: { argb: color } },
  };
}

function setupPrint(ws: ExcelJS.Worksheet, landscape = true) {
  ws.pageSetup = {
    paperSize: 9, // A4
    orientation: landscape ? "landscape" : "portrait",
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    margins: {
      left: 0.3,
      right: 0.3,
      top: 0.35,
      bottom: 0.35,
      header: 0.15,
      footer: 0.15,
    },
  };
}

function applyEditorialBanner(
  ws: ExcelJS.Worksheet,
  colCount: number,
  sheetTitle: string,
  subtitle: string,
  kpiStrip: Array<{ label: string; value: string }>
) {
  const endCol = ws.getColumn(colCount).letter;

  // Row 1: Deep Oxblood brand header
  ws.mergeCells(`A1:${endCol}1`);
  const r1 = ws.getCell("A1");
  r1.value = `DUA CARITA COFFEE   |   ${sheetTitle.toUpperCase()}`;
  r1.font = { name: "Georgia", size: 15, bold: true, color: { argb: C.cream } };
  r1.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.deepOxblood } };
  r1.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  ws.getRow(1).height = 38;

  // Row 2: Subtitle with burnished gold rule
  ws.mergeCells(`A2:${endCol}2`);
  const r2 = ws.getCell("A2");
  r2.value = subtitle;
  r2.font = { name: "Calibri", size: 10, italic: true, color: { argb: C.gold } };
  r2.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.oxblood } };
  r2.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  r2.border = { bottom: { style: "medium", color: { argb: C.gold } } };
  ws.getRow(2).height = 22;

  // Row 3: Cream mini KPI summary strip
  const summaryText = kpiStrip.map((k) => `${k.label}: ${k.value}`).join("     •     ");
  ws.mergeCells(`A3:${endCol}3`);
  const r3 = ws.getCell("A3");
  r3.value = summaryText;
  r3.font = { name: "Calibri", size: 9.5, bold: true, color: { argb: C.deepOxblood } };
  r3.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.goldSoft } };
  r3.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  r3.border = { bottom: { style: "thin", color: { argb: C.gold } } };
  ws.getRow(3).height = 24;

  // Row 4: thin spacer
  ws.getRow(4).height = 7;
}

function styleTableHeader(row: ExcelJS.Row, colCount: number) {
  row.height = 28;
  for (let i = 1; i <= colCount; i++) {
    const cell = row.getCell(i);
    cell.font = { name: "Calibri", size: 9.5, bold: true, color: { argb: C.cream } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.oxblood } };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    cell.border = {
      top: { style: "thin", color: { argb: C.deepOxblood } },
      left: { style: "thin", color: { argb: C.garnet } },
      right: { style: "thin", color: { argb: C.garnet } },
      bottom: { style: "medium", color: { argb: C.gold } },
    };
  }
}

function styleBadge(cell: ExcelJS.Cell, bg: string, fg: string) {
  cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
  cell.font = { name: "Calibri", size: 9, bold: true, color: { argb: fg } };
  cell.alignment = { vertical: "middle", horizontal: "center" };
}

function addFooterSignature(ws: ExcelJS.Worksheet, colCount: number, generatedAt: string) {
  const endCol = ws.getColumn(colCount).letter;
  const rIdx = ws.rowCount + 2;
  ws.mergeCells(`A${rIdx}:${endCol}${rIdx}`);
  const f = ws.getCell(`A${rIdx}`);
  f.value = `Dua Carita Coffee  •  "Ada Cerita di Setiap Seduhan"  •  Arsip Internal (Read-Only)  •  ${generatedAt} WIB`;
  f.font = { name: "Calibri", size: 8.5, italic: true, color: { argb: C.muted } };
  f.alignment = { vertical: "middle", horizontal: "center" };
  f.border = { top: { style: "thin", color: { argb: C.borderSoft } } };
  ws.getRow(rIdx).height = 20;
}

function barVisual(ratio: number, length = 14): string {
  const clamped = Math.max(0, Math.min(1, ratio));
  const filled = Math.round(clamped * length);
  return "█".repeat(filled) + "░".repeat(length - filled);
}

export async function GET(req: NextRequest) {
  const token =
    req.cookies.get("session_token")?.value ||
    req.headers.get("authorization")?.replace("Bearer ", "");
  const session = verifySessionToken(token);

  if (!session) {
    return NextResponse.json(
      { error: "Sesi tidak valid. Silakan login kembali." },
      { status: 401 }
    );
  }
  if (session.role !== "OWNER" && session.role !== "MANAGER") {
    return NextResponse.json(
      { error: "Akses ditolak: Hanya Owner/Manager yang dapat mengunduh backup Excel." },
      { status: 403 }
    );
  }

  try {
    const [
      orders,
      cashRecords,
      rabItems,
      rawMaterials,
      products,
      customers,
      eventsCount,
      suppliersCount,
    ] = await Promise.all([
      prisma.order.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          customer: { select: { name: true, phoneNumber: true } },
          event: { select: { name: true } },
          items: {
            where: { isVoided: false },
            select: {
              qty: true,
              price: true,
              notes: true,
              product: { select: { name: true } },
              variant: { select: { packaging: true, size: true } },
            },
          },
          payments: { select: { method: true, amount: true } },
        },
      }),
      prisma.cashRecord.findMany({
        orderBy: [{ date: "asc" }, { seqNo: "asc" }, { createdAt: "asc" }],
      }),
      prisma.rabItem.findMany({
        orderBy: [{ year: "asc" }, { month: "asc" }, { seqNo: "asc" }],
      }),
      prisma.rawMaterial.findMany({
        orderBy: [{ category: "asc" }, { name: "asc" }],
      }),
      prisma.product.findMany({
        orderBy: { name: "asc" },
        include: {
          category: { select: { name: true } },
          variants: { orderBy: [{ packaging: "asc" }, { size: "asc" }] },
        },
      }),
      prisma.customer.findMany({
        orderBy: { name: "asc" },
        include: { _count: { select: { orders: true } } },
      }),
      prisma.event.count(),
      prisma.supplier.count(),
    ]);

    const generatedAt = fmtWibDateTime(new Date());
    const dateSlug = todayWibYmd();

    // Aggregations
    const activeOrders = orders.filter((o) => !o.isVoided && o.status !== "dibatalkan");
    const totalOmzet = activeOrders.reduce((s, o) => s + (o.totalAmount || 0), 0);
    const lunasCount = activeOrders.filter((o) => {
      const paid = o.payments.reduce((p, x) => p + (x.amount || 0), 0);
      return paid >= o.totalAmount && o.totalAmount > 0;
    }).length;
    const unpaidCount = activeOrders.length - lunasCount;

    const cashOnly = cashRecords.filter((c) => c.account === "CASH");
    const qrisOnly = cashRecords.filter((c) => c.account === "QRIS");
    const saldoCash = cashOnly.length > 0 ? cashOnly[cashOnly.length - 1].balance : 0;
    const saldoQris = qrisOnly.length > 0 ? qrisOnly[qrisOnly.length - 1].balance : 0;
    const totalMasuk = cashRecords
      .filter((c) => c.type === "MASUK")
      .reduce((s, c) => s + (c.amount || 0), 0);
    const totalKeluar = cashRecords
      .filter((c) => c.type === "KELUAR")
      .reduce((s, c) => s + (c.amount || 0), 0);

    const totalRab = rabItems.reduce((s, r) => s + (r.totalPrice || 0), 0);
    const lowStockCount = rawMaterials.filter((m) => m.stock <= m.minStock).length;
    const totalStockValue = rawMaterials.reduce(
      (s, m) => s + Math.max(0, m.stock) * Math.max(0, m.costPerUnit),
      0
    );

    // Top 5 Products & Payment Breakdown for Executive Dashboard
    const productStats = new Map<string, { qty: number; revenue: number }>();
    const paymentStats = new Map<string, number>();
    for (const o of activeOrders) {
      for (const it of o.items) {
        const name = it.product.name;
        const prev = productStats.get(name) ?? { qty: 0, revenue: 0 };
        productStats.set(name, {
          qty: prev.qty + it.qty,
          revenue: prev.revenue + it.qty * (it.price || 0),
        });
      }
      for (const p of o.payments) {
        const key = (p.method || "LAINNYA").toUpperCase();
        paymentStats.set(key, (paymentStats.get(key) ?? 0) + (p.amount || 0));
      }
    }
    const topProducts = Array.from(productStats.entries())
      .sort((a, b) => b[1].qty - a[1].qty)
      .slice(0, 5);
    const maxProdQty = topProducts[0]?.[1].qty || 1;
    const payEntries = Array.from(paymentStats.entries()).sort((a, b) => b[1] - a[1]);
    const totalPaySum = payEntries.reduce((s, [, v]) => s + v, 0) || 1;

    const wb = new ExcelJS.Workbook();
    wb.creator = "Dua Carita Coffee POS";
    wb.company = "Dua Carita Coffee Bandung";
    wb.created = new Date();
    wb.modified = new Date();

    // Load merchant logo if present
    let logoImageId: number | null = null;
    try {
      const logoPath = path.join(process.cwd(), "public", "logo.png");
      if (fs.existsSync(logoPath)) {
        const logoBuf = fs.readFileSync(logoPath);
        logoImageId = wb.addImage({ buffer: logoBuf as any, extension: "png" });
      }
    } catch {
      logoImageId = null;
    }

    // ------------------------------------------------------------------
    // SHEET 1: RINGKASAN (EXECUTIVE BRAND DASHBOARD)
    // ------------------------------------------------------------------
    const wsSum = wb.addWorksheet("Ringkasan", {
      properties: { tabColor: { argb: C.deepOxblood } },
      views: [{ showGridLines: false }],
    });
    setupPrint(wsSum, true);
    wsSum.columns = [
      { width: 3 },
      { width: 20 },
      { width: 16 },
      { width: 18 },
      { width: 3 },
      { width: 22 },
      { width: 18 },
      { width: 16 },
      { width: 3 },
    ];

    // Warm cream canvas around the dashboard
    for (let r = 1; r <= 34; r++) {
      const row = wsSum.getRow(r);
      for (let c = 1; c <= 9; c++) {
        row.getCell(c).fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: C.cream },
        };
      }
    }

    // Hero Oxblood Banner
    wsSum.getRow(1).height = 12;
    for (let r = 2; r <= 4; r++) {
      for (let c = 2; c <= 8; c++) {
        wsSum.getCell(r, c).fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: C.deepOxblood },
        };
      }
    }
    if (logoImageId !== null) {
      wsSum.addImage(logoImageId, {
        tl: { col: 1.25, row: 1.2 },
        ext: { width: 74, height: 74 },
      });
    }
    wsSum.mergeCells("C2:H2");
    const brandTitle = wsSum.getCell("C2");
    brandTitle.value = "DUA CARITA COFFEE";
    brandTitle.font = { name: "Georgia", size: 24, bold: true, color: { argb: C.cream } };
    brandTitle.alignment = { vertical: "bottom", horizontal: "left", indent: 1 };
    wsSum.getRow(2).height = 38;

    wsSum.mergeCells("C3:H3");
    const brandTag = wsSum.getCell("C3");
    brandTag.value = "Ada Cerita di Setiap Seduhan   •   Executive Backup & Financial Snapshot";
    brandTag.font = { name: "Calibri", size: 11, italic: true, color: { argb: C.gold } };
    brandTag.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
    wsSum.getRow(3).height = 22;

    wsSum.mergeCells("C4:H4");
    const brandMeta = wsSum.getCell("C4");
    brandMeta.value = `Bandung, Indonesia   |   Dicetak: ${generatedAt} WIB   |   Oleh: ${session.name} (${session.role})`;
    brandMeta.font = { name: "Calibri", size: 9, color: { argb: "FFD9C8BE" } };
    brandMeta.alignment = { vertical: "top", horizontal: "left", indent: 1 };
    wsSum.getRow(4).height = 22;

    // Gold double accent line under hero
    for (let c = 2; c <= 8; c++) {
      wsSum.getCell(4, c).border = {
        bottom: { style: "double", color: { argb: C.gold } },
      };
    }

    wsSum.getRow(5).height = 14;

    // 6 Sculpted KPI Cards (2 rows x 3 cards)
    const drawCard = (
      topRow: number,
      cStart: string,
      cEnd: string,
      label: string,
      value: number | string,
      sub: string,
      accent: string,
      isCurrency = false
    ) => {
      const startCol = wsSum.getColumn(cStart).number;
      const endCol = wsSum.getColumn(cEnd).number;

      wsSum.mergeCells(`${cStart}${topRow}:${cEnd}${topRow}`);
      wsSum.mergeCells(`${cStart}${topRow + 1}:${cEnd}${topRow + 1}`);
      wsSum.mergeCells(`${cStart}${topRow + 2}:${cEnd}${topRow + 2}`);

      for (let r = topRow; r <= topRow + 2; r++) {
        for (let c = startCol; c <= endCol; c++) {
          const cell = wsSum.getCell(r, c);
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.white } };
          cell.border = {
            top: r === topRow ? { style: "thick", color: { argb: accent } } : undefined,
            bottom:
              r === topRow + 2 ? { style: "thin", color: { argb: C.borderSoft } } : undefined,
            left: c === startCol ? { style: "thin", color: { argb: C.borderSoft } } : undefined,
            right: c === endCol ? { style: "thin", color: { argb: C.borderSoft } } : undefined,
          };
        }
      }

      const lc = wsSum.getCell(`${cStart}${topRow}`);
      lc.value = label.toUpperCase();
      lc.font = { name: "Calibri", size: 8.5, bold: true, color: { argb: C.muted } };
      lc.alignment = { vertical: "bottom", horizontal: "left", indent: 1 };

      const vc = wsSum.getCell(`${cStart}${topRow + 1}`);
      vc.value = value;
      vc.font = { name: "Georgia", size: 17, bold: true, color: { argb: C.deepOxblood } };
      vc.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
      if (isCurrency) vc.numFmt = RUPIAH_FMT;

      const sc = wsSum.getCell(`${cStart}${topRow + 2}`);
      sc.value = sub;
      sc.font = { name: "Calibri", size: 8.5, italic: true, color: { argb: C.muted } };
      sc.alignment = { vertical: "top", horizontal: "left", indent: 1 };
    };

    wsSum.getRow(6).height = 20;
    wsSum.getRow(7).height = 30;
    wsSum.getRow(8).height = 18;
    // Row 1: Liquidity Focus (B..D split visually into 2+1? Use clean 2-column-wide balanced grid!)
    drawCard(6, "B", "D", "Total Likuiditas (Kas + QRIS)", saldoCash + saldoQris, `Kas Fisik Rp ${saldoCash.toLocaleString("id-ID")}  •  QRIS Rp ${saldoQris.toLocaleString("id-ID")}`, C.gold, true);
    drawCard(6, "F", "H", "Total Omzet Order Aktif", totalOmzet, `${activeOrders.length} order aktif  •  ${lunasCount} lunas  •  ${unpaidCount} pending/DP`, C.oxblood, true);

    wsSum.getRow(9).height = 10;
    wsSum.getRow(10).height = 20;
    wsSum.getRow(11).height = 30;
    wsSum.getRow(12).height = 18;
    drawCard(10, "B", "D", "Estimasi Nilai Stok Bahan", totalStockValue, `${rawMaterials.length} jenis bahan  •  ${lowStockCount} bahan menipis (<= min)`, lowStockCount > 0 ? C.roseFg : C.greenFg, true);
    drawCard(10, "F", "H", "Total Anggaran RAB", totalRab, `${rabItems.length} item RAB  •  ${eventsCount} event  •  ${suppliersCount} supplier`, C.garnet, true);

    wsSum.getRow(13).height = 16;

    // LEFT TABLE: Top 5 Produk Terlaris (B14:D20)
    wsSum.mergeCells("B14:D14");
    const tpHdr = wsSum.getCell("B14");
    tpHdr.value = "TOP 5 PRODUK TERLARIS";
    tpHdr.font = { name: "Calibri", size: 9.5, bold: true, color: { argb: C.cream } };
    tpHdr.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.oxblood } };
    tpHdr.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
    tpHdr.border = { bottom: { style: "medium", color: { argb: C.gold } } };
    wsSum.getRow(14).height = 24;

    const tpSub = wsSum.getRow(15);
    tpSub.height = 20;
    ["Menu", "Terjual / Visual", "Omzet"].forEach((t, i) => {
      const c = tpSub.getCell(2 + i);
      c.value = t;
      c.font = { name: "Calibri", size: 8.5, bold: true, color: { argb: C.muted } };
      c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.linen } };
      c.border = thinBorder();
      c.alignment = { vertical: "middle", horizontal: i === 2 ? "right" : "left", indent: i === 0 ? 1 : 0 };
    });

    for (let i = 0; i < 5; i++) {
      const rIdx = 16 + i;
      wsSum.getRow(rIdx).height = 22;
      const item = topProducts[i];
      const bg = i % 2 === 0 ? C.white : C.linen;
      const cName = wsSum.getCell(`B${rIdx}`);
      const cBar = wsSum.getCell(`C${rIdx}`);
      const cRev = wsSum.getCell(`D${rIdx}`);
      cName.value = item ? `${i + 1}. ${item[0]}` : "-";
      cBar.value = item ? `${item[1].qty}  ${barVisual(item[1].qty / maxProdQty, 8)}` : "-";
      cRev.value = item ? item[1].revenue : 0;
      cRev.numFmt = RUPIAH_FMT;
      [cName, cBar, cRev].forEach((cell) => {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
        cell.border = thinBorder();
        cell.font = { name: "Calibri", size: 9.5, color: { argb: C.ink } };
      });
      cName.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
      cBar.font = { name: "Consolas", size: 8.5, color: { argb: C.oxblood } };
      cBar.alignment = { vertical: "middle", horizontal: "left" };
      cRev.alignment = { vertical: "middle", horizontal: "right" };
    }

    // RIGHT TABLE: Komposisi Pembayaran (F14:H20)
    wsSum.mergeCells("F14:H14");
    const pmHdr = wsSum.getCell("F14");
    pmHdr.value = "DISTRIBUSI METODE BAYAR";
    pmHdr.font = { name: "Calibri", size: 9.5, bold: true, color: { argb: C.cream } };
    pmHdr.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.oxblood } };
    pmHdr.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
    pmHdr.border = { bottom: { style: "medium", color: { argb: C.gold } } };

    ["Metode", "Porsi", "Total Masuk"].forEach((t, i) => {
      const c = wsSum.getCell(15, 6 + i);
      c.value = t;
      c.font = { name: "Calibri", size: 8.5, bold: true, color: { argb: C.muted } };
      c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.linen } };
      c.border = thinBorder();
      c.alignment = { vertical: "middle", horizontal: i === 2 ? "right" : i === 1 ? "center" : "left", indent: i === 0 ? 1 : 0 };
    });

    for (let i = 0; i < 5; i++) {
      const rIdx = 16 + i;
      const entry = payEntries[i];
      const bg = i % 2 === 0 ? C.white : C.linen;
      const cM = wsSum.getCell(`F${rIdx}`);
      const cP = wsSum.getCell(`G${rIdx}`);
      const cV = wsSum.getCell(`H${rIdx}`);
      cM.value = entry ? entry[0] : i === 0 ? "Belum ada data" : "";
      cP.value = entry ? entry[1] / totalPaySum : "";
      if (entry) cP.numFmt = "0.0%";
      cV.value = entry ? entry[1] : "";
      if (entry) cV.numFmt = RUPIAH_FMT;
      [cM, cP, cV].forEach((cell) => {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
        cell.border = thinBorder();
        cell.font = { name: "Calibri", size: 9.5, color: { argb: C.ink } };
      });
      cM.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
      cP.alignment = { vertical: "middle", horizontal: "center" };
      cV.alignment = { vertical: "middle", horizontal: "right" };
    }

    wsSum.getRow(21).height = 16;

    // Sheet Directory Table (B22:H29)
    wsSum.mergeCells("B22:H22");
    const dirHdr = wsSum.getCell("B22");
    dirHdr.value = "NAVIGASI ARSIP SPREADSHEET";
    dirHdr.font = { name: "Calibri", size: 9.5, bold: true, color: { argb: C.cream } };
    dirHdr.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.deepOxblood } };
    dirHdr.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
    dirHdr.border = { bottom: { style: "medium", color: { argb: C.gold } } };
    wsSum.getRow(22).height = 24;

    const dirItems: Array<[string, string, string]> = [
      ["Pesanan", `${orders.length} baris`, "PO & Direct POS lengkap dengan status bayar, kasir, dan detail item"],
      ["Arus Kas", `${cashRecords.length} baris`, "Mutasi Kas Fisik (CASH) & QRIS beserta saldo berjalan kronologis"],
      ["RAB", `${rabItems.length} baris`, "Rencana Anggaran Biaya, pendana, dan formula total otomatis"],
      ["Stok Bahan", `${rawMaterials.length} baris`, "Stok aktual, batas minimum, HPP rata-rata, status aman/menipis"],
      ["Produk & Varian", `${products.reduce((s, p) => s + p.variants.length, 0)} varian`, "Katalog menu, kemasan, ukuran, harga jual, modal HPP & margin"],
      ["Pelanggan", `${customers.length} kontak`, "Database pelanggan, nomor WhatsApp, dan histori jumlah order"],
    ];

    dirItems.forEach(([sheet, count, desc], idx) => {
      const r = 23 + idx;
      wsSum.getRow(r).height = 22;
      const bg = idx % 2 === 0 ? C.white : C.linen;
      const c1 = wsSum.getCell(`B${r}`);
      c1.value = sheet;
      c1.font = { name: "Calibri", size: 9.5, bold: true, color: { argb: C.deepOxblood } };
      c1.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
      c1.border = thinBorder();
      c1.alignment = { vertical: "middle", horizontal: "left", indent: 1 };

      const c2 = wsSum.getCell(`C${r}`);
      c2.value = count;
      c2.font = { name: "Calibri", size: 9, bold: true, color: { argb: C.oxblood } };
      c2.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.goldSoft } };
      c2.border = thinBorder();
      c2.alignment = { vertical: "middle", horizontal: "center" };

      wsSum.mergeCells(`D${r}:H${r}`);
      const c3 = wsSum.getCell(`D${r}`);
      c3.value = desc;
      c3.font = { name: "Calibri", size: 9.5, color: { argb: C.ink } };
      c3.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
      c3.border = thinBorder();
      c3.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
    });

    wsSum.mergeCells("B31:H31");
    const sig = wsSum.getCell("B31");
    sig.value = `Dua Carita Coffee Bandung  •  "Ada Cerita di Setiap Seduhan"  •  Generated cleanly from Neon SG (${dateSlug})`;
    sig.font = { name: "Georgia", size: 9, italic: true, color: { argb: C.muted } };
    sig.alignment = { vertical: "middle", horizontal: "center" };
    sig.border = { top: { style: "thin", color: { argb: C.gold } } };
    wsSum.getRow(31).height = 22;

    // ------------------------------------------------------------------
    // SHEET 2: PESANAN
    // ------------------------------------------------------------------
    const wsOrd = wb.addWorksheet("Pesanan", {
      properties: { tabColor: { argb: C.oxblood } },
    });
    setupPrint(wsOrd, true);
    const ordHeaders = [
      "No. Order",
      "Tanggal (WIB)",
      "Sumber",
      "Event / Lokasi",
      "Pelanggan",
      "Status Order",
      "Metode Bayar",
      "Subtotal",
      "Diskon",
      "Total",
      "Sudah Dibayar",
      "Status Bayar",
      "Kasir",
      "Ringkasan Item",
    ];
    wsOrd.columns = [
      { width: 19 },
      { width: 20 },
      { width: 10 },
      { width: 22 },
      { width: 22 },
      { width: 14 },
      { width: 16 },
      { width: 15 },
      { width: 13 },
      { width: 15 },
      { width: 15 },
      { width: 14 },
      { width: 18 },
      { width: 46 },
    ];
    applyEditorialBanner(wsOrd, ordHeaders.length, "Data Pesanan (PO & Direct)", `Seluruh riwayat transaksi • Dicetak ${generatedAt} WIB`, [
      { label: "Total Baris", value: `${orders.length}` },
      { label: "Aktif", value: `${activeOrders.length}` },
      { label: "Lunas", value: `${lunasCount}` },
      { label: "Omzet Aktif", value: `Rp ${totalOmzet.toLocaleString("id-ID")}` },
    ]);
    const ordHdrRow = wsOrd.addRow(ordHeaders);
    styleTableHeader(ordHdrRow, ordHeaders.length);
    wsOrd.views = [{ state: "frozen", ySplit: 5 }];
    wsOrd.autoFilter = { from: "A5", to: `N${Math.max(5, orders.length + 5)}` };

    orders.forEach((o, idx) => {
      const paid = o.payments.reduce((s, p) => s + (p.amount || 0), 0);
      const payStatus = o.isVoided
        ? "VOID"
        : paid >= o.totalAmount && o.totalAmount > 0
        ? "LUNAS"
        : paid > 0
        ? "DP"
        : "BELUM BAYAR";
      const methods =
        Array.from(new Set(o.payments.map((p) => (p.method || "").toUpperCase()))).join(", ") || "-";
      const itemSummary = o.items
        .map((it) => {
          const v = it.variant ? ` (${it.variant.packaging} ${it.variant.size})` : "";
          const note = it.notes ? ` [${it.notes}]` : "";
          return `${it.qty}x ${it.product.name}${v}${note}`;
        })
        .join("; ");

      const row = wsOrd.addRow([
        o.orderNumber,
        fmtWibDateTime(o.createdAt),
        o.orderSource,
        o.event?.name || "Booth Mandiri",
        o.customer?.name || o.customerName || "Tamu",
        o.isVoided ? "VOID" : o.status.toUpperCase(),
        methods,
        o.subtotal || 0,
        o.discountAmount || 0,
        o.totalAmount || 0,
        paid,
        payStatus,
        o.cashierName || "-",
        itemSummary || "-",
      ]);
      const bg = idx % 2 === 0 ? C.white : C.linen;
      row.height = itemSummary.length > 60 ? 34 : 23;
      row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        cell.font = { name: "Calibri", size: 9.5, color: { argb: C.ink } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
        cell.border = thinBorder();
        cell.alignment = { vertical: "middle", wrapText: colNumber === 14 };
        if (colNumber >= 8 && colNumber <= 11) {
          cell.numFmt = RUPIAH_FMT;
          cell.alignment = { vertical: "middle", horizontal: "right" };
        }
      });
      if (payStatus === "LUNAS") styleBadge(row.getCell(12), C.greenBg, C.greenFg);
      else if (payStatus === "DP") styleBadge(row.getCell(12), C.amberBg, C.amberFg);
      else styleBadge(row.getCell(12), C.roseBg, C.roseFg);
    });

    if (orders.length > 0) {
      const endR = 5 + orders.length;
      const tot = wsOrd.addRow([
        "TOTAL (SEMUA BARIS)",
        "", "", "", "", "", "",
        { formula: `SUM(H6:H${endR})` },
        { formula: `SUM(I6:I${endR})` },
        { formula: `SUM(J6:J${endR})` },
        { formula: `SUM(K6:K${endR})` },
        "", "", "",
      ]);
      tot.height = 26;
      tot.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: C.deepOxblood } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.goldSoft } };
        cell.border = { top: { style: "medium", color: { argb: C.gold } }, bottom: { style: "double", color: { argb: C.deepOxblood } } };
        if (colNumber >= 8 && colNumber <= 11) {
          cell.numFmt = RUPIAH_FMT;
          cell.alignment = { vertical: "middle", horizontal: "right" };
        }
      });
    }
    addFooterSignature(wsOrd, ordHeaders.length, generatedAt);

    // ------------------------------------------------------------------
    // SHEET 3: ARUS KAS
    // ------------------------------------------------------------------
    const wsCash = wb.addWorksheet("Arus Kas", {
      properties: { tabColor: { argb: C.greenFg } },
    });
    setupPrint(wsCash, true);
    const cashHeaders = [
      "No",
      "Akun",
      "Tanggal",
      "Keterangan",
      "Tipe",
      "Kategori",
      "Nominal",
      "Saldo Berjalan",
      "Kasir",
      "Catatan",
    ];
    wsCash.columns = [
      { width: 7 },
      { width: 10 },
      { width: 16 },
      { width: 34 },
      { width: 11 },
      { width: 16 },
      { width: 16 },
      { width: 18 },
      { width: 16 },
      { width: 32 },
    ];
    applyEditorialBanner(wsCash, cashHeaders.length, "Buku Arus Kas (CASH & QRIS)", `Catatan mutasi kas harian • Dicetak ${generatedAt} WIB`, [
      { label: "Total Masuk", value: `Rp ${totalMasuk.toLocaleString("id-ID")}` },
      { label: "Total Keluar", value: `Rp ${totalKeluar.toLocaleString("id-ID")}` },
      { label: "Saldo CASH", value: `Rp ${saldoCash.toLocaleString("id-ID")}` },
      { label: "Saldo QRIS", value: `Rp ${saldoQris.toLocaleString("id-ID")}` },
    ]);
    const cashHdrRow = wsCash.addRow(cashHeaders);
    styleTableHeader(cashHdrRow, cashHeaders.length);
    wsCash.views = [{ state: "frozen", ySplit: 5 }];
    wsCash.autoFilter = { from: "A5", to: `J${Math.max(5, cashRecords.length + 5)}` };

    cashRecords.forEach((c, idx) => {
      const row = wsCash.addRow([
        c.seqNo ?? idx + 1,
        c.account,
        fmtWibDate(c.date),
        c.name,
        c.type,
        c.category,
        c.amount || 0,
        c.balance || 0,
        c.cashier || "-",
        c.notes || "-",
      ]);
      const bg = idx % 2 === 0 ? C.white : C.linen;
      row.height = 22;
      row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        cell.font = { name: "Calibri", size: 9.5, color: { argb: C.ink } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
        cell.border = thinBorder();
        cell.alignment = { vertical: "middle", wrapText: colNumber === 10 };
        if (colNumber === 7 || colNumber === 8) {
          cell.numFmt = RUPIAH_FMT;
          cell.alignment = { vertical: "middle", horizontal: "right" };
        }
      });
      if (c.type === "MASUK") styleBadge(row.getCell(5), C.greenBg, C.greenFg);
      else styleBadge(row.getCell(5), C.roseBg, C.roseFg);
    });
    addFooterSignature(wsCash, cashHeaders.length, generatedAt);

    // ------------------------------------------------------------------
    // SHEET 4: RAB
    // ------------------------------------------------------------------
    const wsRab = wb.addWorksheet("RAB", {
      properties: { tabColor: { argb: C.gold } },
    });
    setupPrint(wsRab, true);
    const rabHeaders = [
      "Bulan",
      "Tahun",
      "No",
      "Nama Item",
      "Qty",
      "Satuan",
      "Harga Satuan",
      "Total Harga",
      "Pendana",
      "Status",
      "Catatan",
    ];
    wsRab.columns = [
      { width: 17 },
      { width: 9 },
      { width: 7 },
      { width: 30 },
      { width: 9 },
      { width: 12 },
      { width: 15 },
      { width: 17 },
      { width: 13 },
      { width: 13 },
      { width: 30 },
    ];
    applyEditorialBanner(wsRab, rabHeaders.length, "Rencana Anggaran Biaya (RAB)", `Rekap modal & pembelanjaan • Dicetak ${generatedAt} WIB`, [
      { label: "Total Item", value: `${rabItems.length}` },
      { label: "Total Anggaran", value: `Rp ${totalRab.toLocaleString("id-ID")}` },
    ]);
    const rabHdrRow = wsRab.addRow(rabHeaders);
    styleTableHeader(rabHdrRow, rabHeaders.length);
    wsRab.views = [{ state: "frozen", ySplit: 5 }];
    wsRab.autoFilter = { from: "A5", to: `K${Math.max(5, rabItems.length + 5)}` };

    rabItems.forEach((r, idx) => {
      const row = wsRab.addRow([
        r.month,
        r.year,
        r.seqNo ?? idx + 1,
        r.name,
        r.qty,
        r.unit || "-",
        r.unitPrice || 0,
        r.totalPrice || 0,
        r.fundedBy || "-",
        r.status,
        r.notes || "-",
      ]);
      const bg = idx % 2 === 0 ? C.white : C.linen;
      row.height = 22;
      row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        cell.font = { name: "Calibri", size: 9.5, color: { argb: C.ink } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
        cell.border = thinBorder();
        cell.alignment = { vertical: "middle", wrapText: colNumber === 11 };
        if (colNumber === 7 || colNumber === 8) {
          cell.numFmt = RUPIAH_FMT;
          cell.alignment = { vertical: "middle", horizontal: "right" };
        }
      });
      if (r.status === "REALIZED") styleBadge(row.getCell(10), C.greenBg, C.greenFg);
      else styleBadge(row.getCell(10), C.amberBg, C.amberFg);
    });

    if (rabItems.length > 0) {
      const endR = 5 + rabItems.length;
      const tot = wsRab.addRow([
        "TOTAL RAB", "", "", "", "", "", "",
        { formula: `SUM(H6:H${endR})` },
        "", "", "",
      ]);
      tot.height = 26;
      tot.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: C.deepOxblood } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.goldSoft } };
        cell.border = { top: { style: "medium", color: { argb: C.gold } }, bottom: { style: "double", color: { argb: C.deepOxblood } } };
        if (colNumber === 8) {
          cell.numFmt = RUPIAH_FMT;
          cell.alignment = { vertical: "middle", horizontal: "right" };
        }
      });
    }
    addFooterSignature(wsRab, rabHeaders.length, generatedAt);

    // ------------------------------------------------------------------
    // SHEET 5: STOK BAHAN
    // ------------------------------------------------------------------
    const wsMat = wb.addWorksheet("Stok Bahan", {
      properties: { tabColor: { argb: C.amberFg } },
    });
    setupPrint(wsMat, true);
    const matHeaders = [
      "Nama Bahan",
      "Kategori",
      "Stok",
      "Satuan",
      "Min. Stok",
      "Status",
      "HPP / Satuan",
      "Estimasi Nilai",
      "Supplier Terakhir",
    ];
    wsMat.columns = [
      { width: 28 },
      { width: 26 },
      { width: 12 },
      { width: 10 },
      { width: 12 },
      { width: 13 },
      { width: 16 },
      { width: 18 },
      { width: 26 },
    ];
    applyEditorialBanner(wsMat, matHeaders.length, "Stok Bahan Baku & Kemasan", `Monitoring inventaris gudang • Dicetak ${generatedAt} WIB`, [
      { label: "Total Jenis", value: `${rawMaterials.length}` },
      { label: "Aman", value: `${rawMaterials.length - lowStockCount}` },
      { label: "Menipis", value: `${lowStockCount}` },
      { label: "Nilai Stok", value: `Rp ${totalStockValue.toLocaleString("id-ID")}` },
    ]);
    const matHdrRow = wsMat.addRow(matHeaders);
    styleTableHeader(matHdrRow, matHeaders.length);
    wsMat.views = [{ state: "frozen", ySplit: 5 }];
    wsMat.autoFilter = { from: "A5", to: `I${Math.max(5, rawMaterials.length + 5)}` };

    rawMaterials.forEach((m, idx) => {
      const isLow = m.stock <= m.minStock;
      const val = Math.max(0, m.stock) * Math.max(0, m.costPerUnit);
      const row = wsMat.addRow([
        m.name,
        m.category,
        m.stock,
        m.unit,
        m.minStock,
        isLow ? "MENIPIS" : "AMAN",
        m.costPerUnit || 0,
        val,
        m.supplier || "-",
      ]);
      const bg = idx % 2 === 0 ? C.white : C.linen;
      row.height = 22;
      row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        cell.font = { name: "Calibri", size: 9.5, color: { argb: C.ink } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
        cell.border = thinBorder();
        cell.alignment = { vertical: "middle" };
        if (colNumber === 7 || colNumber === 8) {
          cell.numFmt = RUPIAH_FMT;
          cell.alignment = { vertical: "middle", horizontal: "right" };
        }
      });
      if (isLow) styleBadge(row.getCell(6), C.roseBg, C.roseFg);
      else styleBadge(row.getCell(6), C.greenBg, C.greenFg);
    });
    addFooterSignature(wsMat, matHeaders.length, generatedAt);

    // ------------------------------------------------------------------
    // SHEET 6: PRODUK & VARIAN
    // ------------------------------------------------------------------
    const wsProd = wb.addWorksheet("Produk & Varian", {
      properties: { tabColor: { argb: C.garnet } },
    });
    setupPrint(wsProd, true);
    const prodHeaders = [
      "Nama Menu",
      "Kategori",
      "Kemasan",
      "Ukuran",
      "Harga Jual",
      "Modal (HPP)",
      "Margin (Rp)",
      "Margin (%)",
      "Stok Manual",
      "Status",
    ];
    wsProd.columns = [
      { width: 28 },
      { width: 18 },
      { width: 12 },
      { width: 15 },
      { width: 15 },
      { width: 15 },
      { width: 15 },
      { width: 12 },
      { width: 13 },
      { width: 12 },
    ];
    const variantCount = products.reduce((s, p) => s + p.variants.length, 0);
    applyEditorialBanner(wsProd, prodHeaders.length, "Katalog Produk & Varian", `Harga jual, modal HPP & margin • Dicetak ${generatedAt} WIB`, [
      { label: "Total Menu", value: `${products.length}` },
      { label: "Total Varian", value: `${variantCount}` },
    ]);
    const prodHdrRow = wsProd.addRow(prodHeaders);
    styleTableHeader(prodHdrRow, prodHeaders.length);
    wsProd.views = [{ state: "frozen", ySplit: 5 }];

    let pIdx = 0;
    for (const p of products) {
      for (const v of p.variants) {
        const margin = (v.price || 0) - (v.cost || 0);
        const marginPct = v.price > 0 ? margin / v.price : 0;
        const active = p.isActive && v.isActive;
        const row = wsProd.addRow([
          p.name,
          p.category?.name || "-",
          v.packaging,
          v.size,
          v.price || 0,
          v.cost || 0,
          margin,
          marginPct,
          v.stock,
          active ? "AKTIF" : "NONAKTIF",
        ]);
        const bg = pIdx++ % 2 === 0 ? C.white : C.linen;
        row.height = 22;
        row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
          cell.font = { name: "Calibri", size: 9.5, color: { argb: C.ink } };
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
          cell.border = thinBorder();
          cell.alignment = { vertical: "middle" };
          if (colNumber >= 5 && colNumber <= 7) {
            cell.numFmt = RUPIAH_FMT;
            cell.alignment = { vertical: "middle", horizontal: "right" };
          } else if (colNumber === 8) {
            cell.numFmt = "0.0%";
            cell.alignment = { vertical: "middle", horizontal: "right" };
          }
        });
        if (active) styleBadge(row.getCell(10), C.greenBg, C.greenFg);
        else styleBadge(row.getCell(10), C.roseBg, C.roseFg);
      }
    }
    addFooterSignature(wsProd, prodHeaders.length, generatedAt);

    // ------------------------------------------------------------------
    // SHEET 7: PELANGGAN
    // ------------------------------------------------------------------
    const wsCust = wb.addWorksheet("Pelanggan", {
      properties: { tabColor: { argb: C.slateFg } },
    });
    setupPrint(wsCust, false);
    const custHeaders = ["Nama Pelanggan", "No. WhatsApp", "Jumlah Order", "Catatan"];
    wsCust.columns = [{ width: 30 }, { width: 20 }, { width: 15 }, { width: 42 }];
    applyEditorialBanner(wsCust, custHeaders.length, "Database Pelanggan", `Kontak & histori order pelanggan • Dicetak ${generatedAt} WIB`, [
      { label: "Total Kontak", value: `${customers.length}` },
    ]);
    const custHdrRow = wsCust.addRow(custHeaders);
    styleTableHeader(custHdrRow, custHeaders.length);
    wsCust.views = [{ state: "frozen", ySplit: 5 }];
    wsCust.autoFilter = { from: "A5", to: `D${Math.max(5, customers.length + 5)}` };

    customers.forEach((c, idx) => {
      const row = wsCust.addRow([
        c.name,
        c.phoneNumber || "-",
        c._count.orders,
        c.notes || "-",
      ]);
      const bg = idx % 2 === 0 ? C.white : C.linen;
      row.height = 22;
      row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        cell.font = { name: "Calibri", size: 9.5, color: { argb: C.ink } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
        cell.border = thinBorder();
        cell.alignment = {
          vertical: "middle",
          horizontal: colNumber === 3 ? "center" : "left",
        };
      });
    });
    addFooterSignature(wsCust, custHeaders.length, generatedAt);

    const buffer = await wb.xlsx.writeBuffer();
    const filename = `Dua-Carita-Coffee-Backup-${dateSlug}.xlsx`;

    return new NextResponse(new Uint8Array(buffer as ArrayBuffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("[backup-excel] Error:", error);
    return NextResponse.json(
      { error: "Gagal membuat file backup Excel (.xlsx)." },
      { status: 500 }
    );
  }
}
