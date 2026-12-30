import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { prisma } from "@/lib/prisma";
import { verifySessionToken } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Brand palette — Dua Carita Coffee (Velvet Oxblood + Cream Espresso + Burnished Gold)
const C = {
  deepOxblood: "FF340807",
  oxblood: "FF5C110F",
  gold: "FFC8A165",
  cream: "FFF5EFE6",
  parchment: "FFEFECE8",
  white: "FFFFFFFF",
  ink: "FF1B1412",
  muted: "FF6E605B",
  borderSoft: "FFD9D0C7",
  greenBg: "FFE6F4EA",
  greenFg: "FF1E6B3A",
  amberBg: "FFFEF3C7",
  amberFg: "FF92400E",
  roseBg: "FFFEE2E2",
  roseFg: "FF991B1B",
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

function applyBanner(
  ws: ExcelJS.Worksheet,
  colCount: number,
  title: string,
  subtitle: string
) {
  const endCol = ws.getColumn(colCount).letter;
  ws.mergeCells(`A1:${endCol}1`);
  const r1 = ws.getCell("A1");
  r1.value = `DUA CARITA COFFEE  •  ${title.toUpperCase()}`;
  r1.font = { name: "Georgia", size: 14, bold: true, color: { argb: C.cream } };
  r1.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.deepOxblood } };
  r1.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  ws.getRow(1).height = 34;

  ws.mergeCells(`A2:${endCol}2`);
  const r2 = ws.getCell("A2");
  r2.value = subtitle;
  r2.font = { name: "Calibri", size: 10, italic: true, color: { argb: C.cream } };
  r2.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.oxblood } };
  r2.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  r2.border = { bottom: { style: "medium", color: { argb: C.gold } } };
  ws.getRow(2).height = 22;

  ws.getRow(3).height = 8;
}

function styleTableHeader(row: ExcelJS.Row, colCount: number) {
  row.height = 26;
  for (let i = 1; i <= colCount; i++) {
    const cell = row.getCell(i);
    cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: C.cream } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.oxblood } };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    cell.border = {
      top: { style: "thin", color: { argb: C.deepOxblood } },
      left: { style: "thin", color: { argb: C.deepOxblood } },
      right: { style: "thin", color: { argb: C.deepOxblood } },
      bottom: { style: "medium", color: { argb: C.gold } },
    };
  }
}

function styleBadge(cell: ExcelJS.Cell, bg: string, fg: string, bold = true) {
  cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
  cell.font = { name: "Calibri", size: 9, bold, color: { argb: fg } };
  cell.alignment = { vertical: "middle", horizontal: "center" };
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

    const activeOrders = orders.filter((o) => !o.isVoided && o.status !== "dibatalkan");
    const totalOmzet = activeOrders.reduce((s, o) => s + (o.totalAmount || 0), 0);

    const cashOnly = cashRecords.filter((c) => c.account === "CASH");
    const qrisOnly = cashRecords.filter((c) => c.account === "QRIS");
    const saldoCash = cashOnly.length > 0 ? cashOnly[cashOnly.length - 1].balance : 0;
    const saldoQris = qrisOnly.length > 0 ? qrisOnly[qrisOnly.length - 1].balance : 0;
    const totalRab = rabItems.reduce((s, r) => s + (r.totalPrice || 0), 0);
    const lowStockCount = rawMaterials.filter((m) => m.stock <= m.minStock).length;
    const totalStockValue = rawMaterials.reduce(
      (s, m) => s + Math.max(0, m.stock) * Math.max(0, m.costPerUnit),
      0
    );

    const wb = new ExcelJS.Workbook();
    wb.creator = "Dua Carita Coffee POS";
    wb.created = new Date();
    wb.modified = new Date();
    wb.properties.date1904 = false;

    // ------------------------------------------------------------------
    // SHEET 1: RINGKASAN
    // ------------------------------------------------------------------
    const wsSum = wb.addWorksheet("Ringkasan", {
      properties: { tabColor: { argb: C.deepOxblood } },
      views: [{ showGridLines: false }],
    });
    wsSum.columns = [
      { width: 4 },
      { width: 28 },
      { width: 22 },
      { width: 4 },
      { width: 28 },
      { width: 22 },
      { width: 4 },
    ];

    wsSum.mergeCells("B2:F2");
    const hero = wsSum.getCell("B2");
    hero.value = "DUA CARITA COFFEE";
    hero.font = { name: "Georgia", size: 22, bold: true, color: { argb: C.cream } };
    hero.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.deepOxblood } };
    hero.alignment = { vertical: "middle", horizontal: "center" };
    wsSum.getRow(2).height = 46;

    wsSum.mergeCells("B3:F3");
    const tagline = wsSum.getCell("B3");
    tagline.value = "Ada Cerita di Setiap Seduhan  •  Arsip Backup Data Lengkap";
    tagline.font = { name: "Calibri", size: 11, italic: true, color: { argb: C.gold } };
    tagline.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.oxblood } };
    tagline.alignment = { vertical: "middle", horizontal: "center" };
    tagline.border = { bottom: { style: "thick", color: { argb: C.gold } } };
    wsSum.getRow(3).height = 24;

    wsSum.mergeCells("B4:F4");
    const meta = wsSum.getCell("B4");
    meta.value = `Dibuat: ${generatedAt} WIB   |   Oleh: ${session.name} (${session.role})   |   Sumber: POS & DB Read-Only`;
    meta.font = { name: "Calibri", size: 9, color: { argb: C.muted } };
    meta.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.cream } };
    meta.alignment = { vertical: "middle", horizontal: "center" };
    wsSum.getRow(4).height = 20;

    wsSum.getRow(5).height = 14;

    const drawKpiCard = (
      startRow: number,
      labelCol: string,
      valCol: string,
      label: string,
      value: number | string,
      isCurrency = false,
      accent = C.oxblood
    ) => {
      const lc = wsSum.getCell(`${labelCol}${startRow}`);
      lc.value = label;
      lc.font = { name: "Calibri", size: 10, bold: true, color: { argb: C.muted } };
      lc.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.cream } };
      lc.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
      lc.border = {
        top: { style: "medium", color: { argb: accent } },
        left: { style: "thin", color: { argb: C.borderSoft } },
        bottom: { style: "thin", color: { argb: C.borderSoft } },
      };

      const vc = wsSum.getCell(`${valCol}${startRow}`);
      vc.value = value;
      vc.font = { name: "Georgia", size: 13, bold: true, color: { argb: C.deepOxblood } };
      vc.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.cream } };
      vc.alignment = { vertical: "middle", horizontal: "right", indent: 1 };
      if (isCurrency) vc.numFmt = RUPIAH_FMT;
      vc.border = {
        top: { style: "medium", color: { argb: accent } },
        right: { style: "thin", color: { argb: C.borderSoft } },
        bottom: { style: "thin", color: { argb: C.borderSoft } },
      };
      wsSum.getRow(startRow).height = 30;
    };

    drawKpiCard(6, "B", "C", "Saldo Kas Fisik (CASH)", saldoCash, true, C.greenFg);
    drawKpiCard(6, "E", "F", "Saldo Rekening QRIS", saldoQris, true, C.oxblood);
    wsSum.getRow(7).height = 8;

    drawKpiCard(8, "B", "C", "Total Likuiditas (Kas + QRIS)", saldoCash + saldoQris, true, C.gold);
    drawKpiCard(8, "E", "F", "Total Omzet Order Aktif", totalOmzet, true, C.oxblood);
    wsSum.getRow(9).height = 8;

    drawKpiCard(10, "B", "C", "Total Pesanan (Aktif / Semua)", `${activeOrders.length} / ${orders.length}`, false, C.oxblood);
    drawKpiCard(10, "E", "F", "Total Anggaran RAB", totalRab, true, C.gold);
    wsSum.getRow(11).height = 8;

    drawKpiCard(12, "B", "C", "Estimasi Nilai Stok Bahan", totalStockValue, true, C.greenFg);
    drawKpiCard(12, "E", "F", "Bahan Menipis (<= Min)", `${lowStockCount} / ${rawMaterials.length} jenis`, false, lowStockCount > 0 ? C.roseFg : C.greenFg);

    wsSum.getRow(13).height = 18;

    // Sheet directory table
    wsSum.mergeCells("B14:F14");
    const dirTitle = wsSum.getCell("B14");
    dirTitle.value = "DAFTAR LEMBAR DATA (SHEETS)";
    dirTitle.font = { name: "Calibri", size: 10, bold: true, color: { argb: C.cream } };
    dirTitle.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.oxblood } };
    dirTitle.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
    wsSum.getRow(14).height = 24;

    const dirRows = [
      ["Pesanan", `${orders.length} baris — seluruh PO & Direct POS + status bayar & ringkasan item`],
      ["Arus Kas", `${cashRecords.length} baris — mutasi Kas Fisik (CASH) & QRIS + saldo berjalan`],
      ["RAB", `${rabItems.length} baris — Rencana Anggaran Biaya & pendana + total otomatis`],
      ["Stok Bahan", `${rawMaterials.length} baris — stok bahan baku, batas minimum, HPP, & supplier`],
      ["Produk & Varian", `${products.reduce((s, p) => s + p.variants.length, 0)} varian dari ${products.length} menu — harga jual, HPP, & margin`],
      ["Pelanggan", `${customers.length} kontak pelanggan + jumlah order`],
      ["Ringkasan Info", `${eventsCount} event bazaar terdaftar • ${suppliersCount} supplier terdaftar`],
    ];
    dirRows.forEach(([sheet, desc], idx) => {
      const r = 15 + idx;
      const bg = idx % 2 === 0 ? C.white : C.cream;
      const c1 = wsSum.getCell(`B${r}`);
      c1.value = sheet;
      c1.font = { name: "Calibri", size: 10, bold: true, color: { argb: C.deepOxblood } };
      c1.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
      c1.border = thinBorder();
      c1.alignment = { vertical: "middle", indent: 1 };

      wsSum.mergeCells(`C${r}:F${r}`);
      const c2 = wsSum.getCell(`C${r}`);
      c2.value = desc;
      c2.font = { name: "Calibri", size: 10, color: { argb: C.ink } };
      c2.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
      c2.border = thinBorder();
      c2.alignment = { vertical: "middle", indent: 1 };
      wsSum.getRow(r).height = 22;
    });

    // ------------------------------------------------------------------
    // SHEET 2: PESANAN
    // ------------------------------------------------------------------
    const wsOrd = wb.addWorksheet("Pesanan", {
      properties: { tabColor: { argb: C.oxblood } },
    });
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
      { width: 18 },
      { width: 19 },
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
      { width: 42 },
    ];
    applyBanner(wsOrd, ordHeaders.length, "Data Pesanan (PO & Direct)", `Total ${orders.length} transaksi  •  Dicetak ${generatedAt} WIB`);
    const ordHdrRow = wsOrd.addRow(ordHeaders);
    styleTableHeader(ordHdrRow, ordHeaders.length);
    wsOrd.views = [{ state: "frozen", ySplit: 4 }];
    wsOrd.autoFilter = { from: "A4", to: `N${Math.max(4, orders.length + 4)}` };

    orders.forEach((o, idx) => {
      const paid = o.payments.reduce((s, p) => s + (p.amount || 0), 0);
      const payStatus = o.isVoided
        ? "VOID"
        : paid >= o.totalAmount && o.totalAmount > 0
        ? "LUNAS"
        : paid > 0
        ? "DP"
        : "BELUM BAYAR";
      const methods = Array.from(new Set(o.payments.map((p) => (p.method || "").toUpperCase()))).join(", ") || "-";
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
      const bg = idx % 2 === 0 ? C.white : C.cream;
      row.height = 22;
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
      const endR = 4 + orders.length;
      const tot = wsOrd.addRow([
        "TOTAL (SEMUA BARIS)",
        "", "", "", "", "", "",
        { formula: `SUM(H5:H${endR})` },
        { formula: `SUM(I5:I${endR})` },
        { formula: `SUM(J5:J${endR})` },
        { formula: `SUM(K5:K${endR})` },
        "", "", "",
      ]);
      tot.height = 24;
      tot.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: C.deepOxblood } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.parchment } };
        cell.border = thinBorder(C.gold);
        if (colNumber >= 8 && colNumber <= 11) {
          cell.numFmt = RUPIAH_FMT;
          cell.alignment = { vertical: "middle", horizontal: "right" };
        }
      });
    }

    // ------------------------------------------------------------------
    // SHEET 3: ARUS KAS
    // ------------------------------------------------------------------
    const wsCash = wb.addWorksheet("Arus Kas", {
      properties: { tabColor: { argb: C.greenFg } },
    });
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
      { width: 15 },
      { width: 32 },
      { width: 11 },
      { width: 16 },
      { width: 16 },
      { width: 17 },
      { width: 16 },
      { width: 30 },
    ];
    applyBanner(
      wsCash,
      cashHeaders.length,
      "Buku Arus Kas (CASH & QRIS)",
      `Saldo Kas Fisik: Rp ${saldoCash.toLocaleString("id-ID")}  •  Saldo QRIS: Rp ${saldoQris.toLocaleString("id-ID")}  •  Dicetak ${generatedAt} WIB`
    );
    const cashHdrRow = wsCash.addRow(cashHeaders);
    styleTableHeader(cashHdrRow, cashHeaders.length);
    wsCash.views = [{ state: "frozen", ySplit: 4 }];
    wsCash.autoFilter = { from: "A4", to: `J${Math.max(4, cashRecords.length + 4)}` };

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
      const bg = idx % 2 === 0 ? C.white : C.cream;
      row.height = 21;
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

    // ------------------------------------------------------------------
    // SHEET 4: RAB
    // ------------------------------------------------------------------
    const wsRab = wb.addWorksheet("RAB", {
      properties: { tabColor: { argb: C.gold } },
    });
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
      { width: 16 },
      { width: 9 },
      { width: 7 },
      { width: 28 },
      { width: 9 },
      { width: 12 },
      { width: 15 },
      { width: 16 },
      { width: 13 },
      { width: 12 },
      { width: 28 },
    ];
    applyBanner(wsRab, rabHeaders.length, "Rencana Anggaran Biaya (RAB)", `Total ${rabItems.length} item  •  Dicetak ${generatedAt} WIB`);
    const rabHdrRow = wsRab.addRow(rabHeaders);
    styleTableHeader(rabHdrRow, rabHeaders.length);
    wsRab.views = [{ state: "frozen", ySplit: 4 }];
    wsRab.autoFilter = { from: "A4", to: `K${Math.max(4, rabItems.length + 4)}` };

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
      const bg = idx % 2 === 0 ? C.white : C.cream;
      row.height = 21;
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
      const endR = 4 + rabItems.length;
      const tot = wsRab.addRow([
        "TOTAL RAB", "", "", "", "", "", "",
        { formula: `SUM(H5:H${endR})` },
        "", "", "",
      ]);
      tot.height = 24;
      tot.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: C.deepOxblood } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C.parchment } };
        cell.border = thinBorder(C.gold);
        if (colNumber === 8) {
          cell.numFmt = RUPIAH_FMT;
          cell.alignment = { vertical: "middle", horizontal: "right" };
        }
      });
    }

    // ------------------------------------------------------------------
    // SHEET 5: STOK BAHAN
    // ------------------------------------------------------------------
    const wsMat = wb.addWorksheet("Stok Bahan", {
      properties: { tabColor: { argb: C.amberFg } },
    });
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
      { width: 24 },
      { width: 12 },
      { width: 10 },
      { width: 12 },
      { width: 12 },
      { width: 15 },
      { width: 17 },
      { width: 24 },
    ];
    applyBanner(wsMat, matHeaders.length, "Stok Bahan Baku & Kemasan", `${rawMaterials.length} jenis bahan  •  ${lowStockCount} menipis  •  Dicetak ${generatedAt} WIB`);
    const matHdrRow = wsMat.addRow(matHeaders);
    styleTableHeader(matHdrRow, matHeaders.length);
    wsMat.views = [{ state: "frozen", ySplit: 4 }];
    wsMat.autoFilter = { from: "A4", to: `I${Math.max(4, rawMaterials.length + 4)}` };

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
      const bg = idx % 2 === 0 ? C.white : C.cream;
      row.height = 21;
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

    // ------------------------------------------------------------------
    // SHEET 6: PRODUK & VARIAN
    // ------------------------------------------------------------------
    const wsProd = wb.addWorksheet("Produk & Varian", {
      properties: { tabColor: { argb: C.deepOxblood } },
    });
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
      { width: 26 },
      { width: 18 },
      { width: 12 },
      { width: 14 },
      { width: 15 },
      { width: 15 },
      { width: 15 },
      { width: 12 },
      { width: 13 },
      { width: 12 },
    ];
    applyBanner(wsProd, prodHeaders.length, "Katalog Produk & Varian", `${products.length} menu aktif/nonaktif  •  Dicetak ${generatedAt} WIB`);
    const prodHdrRow = wsProd.addRow(prodHeaders);
    styleTableHeader(prodHdrRow, prodHeaders.length);
    wsProd.views = [{ state: "frozen", ySplit: 4 }];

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
        const bg = pIdx++ % 2 === 0 ? C.white : C.cream;
        row.height = 21;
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

    // ------------------------------------------------------------------
    // SHEET 7: PELANGGAN
    // ------------------------------------------------------------------
    const wsCust = wb.addWorksheet("Pelanggan", {
      properties: { tabColor: { argb: C.muted } },
    });
    const custHeaders = ["Nama Pelanggan", "No. WhatsApp", "Jumlah Order", "Catatan"];
    wsCust.columns = [{ width: 28 }, { width: 20 }, { width: 15 }, { width: 38 }];
    applyBanner(wsCust, custHeaders.length, "Database Pelanggan", `${customers.length} kontak  •  Dicetak ${generatedAt} WIB`);
    const custHdrRow = wsCust.addRow(custHeaders);
    styleTableHeader(custHdrRow, custHeaders.length);
    wsCust.views = [{ state: "frozen", ySplit: 4 }];
    wsCust.autoFilter = { from: "A4", to: `D${Math.max(4, customers.length + 4)}` };

    customers.forEach((c, idx) => {
      const row = wsCust.addRow([
        c.name,
        c.phoneNumber || "-",
        c._count.orders,
        c.notes || "-",
      ]);
      const bg = idx % 2 === 0 ? C.white : C.cream;
      row.height = 21;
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
