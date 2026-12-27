"use client";

import { useEffect, useState, useMemo } from "react";
import { formatRupiah, formatDateTime, formatDate } from "@/lib/format";
import {
  Search,
  Printer,
  Ban,
  Trash2,
  QrCode,
  Banknote,
  Check,
  ChevronDown,
  FileSpreadsheet,
  MapPin,
  Clock,
  User,
  CreditCard,
} from "lucide-react";
import ReceiptModal from "@/components/ReceiptModal";
import VoidModal from "@/components/VoidModal";
import DeleteOrderModal from "@/components/DeleteOrderModal";

const DARK_OPTION_STYLE = { backgroundColor: "#2B0707", color: "#FBF7F4" };

function getOxbloodStatusBadge(status: string) {
  switch (status?.toLowerCase()) {
    case "selesai":
      return { label: "Selesai", cls: "bg-emerald-500/20 text-emerald-200 border-emerald-400/30" };
    case "siap diambil":
      return { label: "Siap", cls: "bg-sky-500/20 text-sky-200 border-sky-400/30" };
    case "diproses":
      return { label: "Diracik", cls: "bg-amber-500/20 text-amber-200 border-amber-400/30" };
    case "dibatalkan":
      return { label: "Void", cls: "bg-rose-500/20 text-rose-200 border-rose-400/30" };
    default:
      return { label: "Menunggu", cls: "bg-white/10 text-white/80 border-white/20" };
  }
}

function getOxbloodPaymentBadge(paymentStatus: string) {
  switch (paymentStatus?.toLowerCase()) {
    case "lunas":
      return { label: "Lunas", cls: "bg-emerald-500/20 text-emerald-200 border-emerald-400/30" };
    case "dp":
      return { label: "DP", cls: "bg-amber-500/20 text-amber-200 border-amber-400/30" };
    default:
      return { label: "Belum", cls: "bg-rose-500/20 text-rose-200 border-rose-400/30" };
  }
}

function downloadCsvBlob(filename: string, headers: string[], rows: (string | number)[][]) {
  const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ReportsPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [orderSource, setOrderSource] = useState("all");
  const [selectedEventId, setSelectedEventId] = useState("all");
  const [paymentStatus, setPaymentStatus] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Pagination & Expand
  const [visibleCount, setVisibleCount] = useState(50);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  // Modals
  const [selectedReceiptOrder, setSelectedReceiptOrder] = useState<any>(null);
  const [voidTargetOrder, setVoidTargetOrder] = useState<any>(null);
  const [deleteTargetOrder, setDeleteTargetOrder] = useState<any>(null);

  // Fetch events & products ONCE on mount
  useEffect(() => {
    loadEvents();
    loadProducts();
  }, []);

  // Refetch orders when server filters change
  useEffect(() => {
    loadReports();
    setVisibleCount(50);
  }, [orderSource, selectedEventId, paymentStatus, statusFilter, startDate, endDate]);

  const loadReports = async () => {
    setLoading(true);
    try {
      let url = "/api/orders?includeIngredients=true&sort=desc";
      if (orderSource !== "all") url += `&orderSource=${orderSource}`;
      if (selectedEventId !== "all") url += `&eventId=${selectedEventId}`;
      if (paymentStatus !== "all") url += `&paymentStatus=${paymentStatus}`;
      if (statusFilter !== "all") url += `&status=${statusFilter}`;
      if (startDate) url += `&startDate=${startDate}`;
      if (endDate) url += `&endDate=${endDate}`;

      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Gagal memuat laporan transaksi");
      }
      const data = await res.json();
      if (Array.isArray(data)) setOrders(data);
    } catch (err: any) {
      console.error(err);
      alert(err.message || "Gagal memuat laporan transaksi.");
    } finally {
      setLoading(false);
    }
  };

  const loadEvents = async () => {
    try {
      const res = await fetch("/api/events", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data)) setEvents(data);
    } catch (err) {
      console.error(err);
    }
  };

  const loadProducts = async () => {
    try {
      const res = await fetch("/api/products", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data)) setProducts(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateStatus = async (id: string, newStatus: string) => {
    try {
      const res = await fetch("/api/orders", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: newStatus }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.error || "Gagal memperbarui status pesanan.");
        return;
      }
      loadReports();
    } catch (err) {
      console.error("Failed to update status:", err);
      alert("Terjadi kesalahan jaringan saat memperbarui status.");
    }
  };

  // Client-side search filter
  const filteredOrders = useMemo(() => {
    if (!searchQuery.trim()) return orders;
    const q = searchQuery.toLowerCase();
    return orders.filter((o) => {
      const matchNo = o.orderNumber?.toLowerCase().includes(q);
      const matchCust =
        o.customer?.name?.toLowerCase().includes(q) ||
        o.customerName?.toLowerCase().includes(q);
      const matchEvent = o.event?.name?.toLowerCase().includes(q);
      return matchNo || matchCust || matchEvent;
    });
  }, [orders, searchQuery]);

  // Build variant lookup maps from /api/products (matching /analytics Priority 1-4 logic)
  const variantMaps = useMemo(() => {
    const byId = new Map<string, any>();
    const byProductId = new Map<string, any[]>();
    const unitCostById = new Map<string, number>();

    for (const p of products) {
      const vars = Array.isArray(p.variants) ? p.variants : [];
      byProductId.set(p.id, vars);
      for (const v of vars) {
        byId.set(v.id, v);
        const recipeHpp =
          typeof v.calculatedHpp === "number" && v.calculatedHpp > 0
            ? v.calculatedHpp
            : Array.isArray(v.ingredients)
            ? v.ingredients.reduce(
                (s: number, ing: any) =>
                  s + (Number(ing.amount) || 0) * (Number(ing.rawMaterial?.costPerUnit) ?? 0),
                0
              )
            : 0;
        unitCostById.set(v.id, recipeHpp > 0 ? recipeHpp : Number(v.cost) || 0);
      }
    }

    return { byId, byProductId, unitCostById };
  }, [products]);

  // Financial & payment aggregations strictly from active (non-voided) orders
  const metrics = useMemo(() => {
    const activeOrders = filteredOrders.filter((o) => !o.isVoided);
    const totalRevenue = activeOrders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
    const totalDiscount = activeOrders.reduce((sum, o) => sum + (Number(o.discountAmount) || 0), 0);
    const totalTransactions = activeOrders.length;
    const avgTicket = totalTransactions > 0 ? Math.round(totalRevenue / totalTransactions) : 0;
    const voidCount = filteredOrders.filter((o) => o.isVoided).length;

    // Priority 1-4 weighted HPP calculation (matches /api/analytics)
    let matchedCost = 0;
    let matchedRevenue = 0;
    let estimatedRevenue = 0;

    for (const o of activeOrders) {
      const activeItems = (o.items || []).filter((it: any) => !it.isVoided);
      if (activeItems.length === 0) {
        estimatedRevenue += Number(o.totalAmount) || 0;
        continue;
      }

      for (const item of activeItems) {
        const lineRev = (Number(item.qty) || 0) * (Number(item.price) || 0);
        let matchedVariant: any = null;

        // Priority 1: variantId exists & matched
        if (item.variantId && variantMaps.byId.has(item.variantId)) {
          matchedVariant = variantMaps.byId.get(item.variantId);
        } else {
          // Priority 2: exact productId + price match (prefer Cup)
          const candidates = (variantMaps.byProductId.get(item.productId) || []).filter(
            (v: any) => Number(v.price) === Number(item.price)
          );
          if (candidates.length > 0) {
            matchedVariant =
              candidates.find((v: any) => v.packaging === "Cup") ?? candidates[0];
          }
        }

        if (matchedVariant) {
          const uCost = variantMaps.unitCostById.get(matchedVariant.id) ?? 0;
          matchedCost += (Number(item.qty) || 0) * uCost;
          matchedRevenue += lineRev;
        } else if (Array.isArray(item.variant?.ingredients) && item.variant.ingredients.length > 0) {
          const recipeHpp = item.variant.ingredients.reduce(
            (s: number, ing: any) =>
              s + (Number(ing.amount) || 0) * (Number(ing.rawMaterial?.costPerUnit) ?? 0),
            0
          );
          const uCost = recipeHpp > 0 ? recipeHpp : Number(item.variant?.cost) || 0;
          if (uCost > 0) {
            matchedCost += (Number(item.qty) || 0) * uCost;
            matchedRevenue += lineRev;
          } else {
            estimatedRevenue += lineRev;
          }
        } else {
          // Priority 3: unmatched lump-sum item -> estimated revenue (NEVER use Product.cost)
          estimatedRevenue += lineRev;
        }
      }
    }

    const avgHppRatio = matchedRevenue > 0 ? matchedCost / matchedRevenue : 0;
    const totalHpp = Math.round(matchedCost + estimatedRevenue * avgHppRatio);
    const totalGrossProfit = Math.round(totalRevenue - totalHpp);
    const profitMarginPct =
      totalRevenue > 0 ? Math.round((totalGrossProfit / totalRevenue) * 1000) / 10 : 0;
    const hasEstimatedCost = estimatedRevenue > 0;

    // Payments strictly from active (non-voided) orders, including TRANSFER
    let qrisTotal = 0;
    let cashTotal = 0;
    let transferTotal = 0;
    const qrisOrders = new Set<string>();
    const cashOrders = new Set<string>();
    const transferOrders = new Set<string>();

    for (const o of activeOrders) {
      for (const p of o.payments || []) {
        const method = String(p.method || "").toUpperCase().trim();
        const amt = Number(p.amount) || 0;
        if (method === "QRIS") {
          qrisTotal += amt;
          qrisOrders.add(o.id);
        } else if (method === "CASH" || method === "TUNAI") {
          cashTotal += amt;
          cashOrders.add(o.id);
        } else if (method === "TRANSFER") {
          transferTotal += amt;
          transferOrders.add(o.id);
        }
      }
    }

    const totalPaidSum = qrisTotal + cashTotal + transferTotal;
    const denom = totalPaidSum || 1;

    return {
      totalRevenue,
      totalDiscount,
      totalTransactions,
      avgTicket,
      voidCount,
      totalHpp,
      totalGrossProfit,
      profitMarginPct,
      hasEstimatedCost,
      qrisTotal,
      cashTotal,
      transferTotal,
      qrisTxCount: qrisOrders.size,
      cashTxCount: cashOrders.size,
      transferTxCount: transferOrders.size,
      qrisPct: totalPaidSum > 0 ? ((qrisTotal / denom) * 100).toFixed(1) : "0",
      cashPct: totalPaidSum > 0 ? ((cashTotal / denom) * 100).toFixed(1) : "0",
      transferPct: totalPaidSum > 0 ? ((transferTotal / denom) * 100).toFixed(1) : "0",
    };
  }, [filteredOrders, variantMaps]);

  const visibleOrders = useMemo(
    () => filteredOrders.slice(0, visibleCount),
    [filteredOrders, visibleCount]
  );

  // CSV Export (Blob + URL.createObjectURL)
  const handleExportCsv = () => {
    if (!filteredOrders.length) {
      alert("Tidak ada data transaksi untuk diekspor.");
      return;
    }
    const headers = [
      "No Order",
      "Tanggal",
      "Sumber",
      "Pelanggan",
      "No WA",
      "Event",
      "Item",
      "Diskon",
      "Total",
      "Status Bayar",
      "Metode Bayar",
      "Status Order",
      "Void",
    ];
    const rows = filteredOrders.map((o) => {
      const cust = o.customer?.name || o.customerName || "Pelanggan Umum";
      const phone = o.customer?.phoneNumber?.trim() || "";
      const itemsText = (o.items || [])
        .map((it: any) => {
          const v = it.variant ? ` (${it.variant.packaging} ${it.variant.size})` : "";
          return `${it.product?.name || "Item"}${v} x${it.qty}`;
        })
        .join("; ");
      const methods = [
        ...new Set(
          (o.payments || [])
            .map((p: any) => String(p.method || "").toUpperCase())
            .filter(Boolean)
        ),
      ].join("/");

      return [
        o.orderNumber,
        new Date(o.createdAt).toLocaleString("id-ID"),
        o.orderSource,
        `"${cust.replace(/"/g, '""')}"`,
        phone,
        `"${(o.event?.name || "Booth Mandiri").replace(/"/g, '""')}"`,
        `"${itemsText.replace(/"/g, '""')}"`,
        o.discountAmount || 0,
        o.totalAmount || 0,
        o.paymentStatus || "-",
        methods || "-",
        o.status || "-",
        o.isVoided ? "VOID" : "AKTIF",
      ];
    });
    downloadCsvBlob(`Laporan_Transaksi_${orderSource}_${selectedEventId}.csv`, headers, rows);
  };

  return (
    <div
      className="-mx-4 -mt-6 -mb-20 px-4 pt-5 pb-28 sm:-mx-6 sm:px-6 md:-mx-8 md:-mt-7 md:-mb-8 md:px-7 md:pt-6 md:pb-10 min-h-[calc(100vh-56px)] text-[#FBF7F4] space-y-5 print:m-0 print:p-0 print:bg-white print:text-slate-900 print:min-h-0"
      style={{
        background:
          "radial-gradient(ellipse 90% 70% at 22% 12%, #5E1210 0%, #340908 48%, #210505 100%)",
      }}
    >
      {/* Slim 1-Row Editorial Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/15 pb-3.5 no-print">
        <h1 className="font-bold text-lg sm:text-xl text-[#FBF7F4] tracking-tight whitespace-nowrap">
          Laporan Penjualan
        </h1>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={handleExportCsv}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-[#FBF7F4] font-semibold text-xs transition cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-300" />
            <span>CSV</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-[#F5EDE8] active:scale-95 text-[#4C0908] font-bold text-xs transition cursor-pointer whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Cetak</span>
          </button>
        </div>
      </div>

      {/* Slim Filter Row */}
      <div className="space-y-2 no-print">
        <div className="grid grid-cols-2 lg:flex lg:flex-wrap items-center gap-2">
          <select
            value={orderSource}
            onChange={(e) => setOrderSource(e.target.value)}
            className="text-xs font-semibold bg-white/[0.08] text-[#FBF7F4] border border-white/20 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-white/25 cursor-pointer"
          >
            <option value="all" style={DARK_OPTION_STYLE}>Semua Sumber</option>
            <option value="DIRECT" style={DARK_OPTION_STYLE}>Direct Booth</option>
            <option value="PO" style={DARK_OPTION_STYLE}>Pre-Order (PO)</option>
          </select>

          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="text-xs font-semibold bg-white/[0.08] text-[#FBF7F4] border border-white/20 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-white/25 cursor-pointer"
          >
            <option value="all" style={DARK_OPTION_STYLE}>Semua Event</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id} style={DARK_OPTION_STYLE}>
                {ev.name}
              </option>
            ))}
          </select>

          <select
            value={paymentStatus}
            onChange={(e) => setPaymentStatus(e.target.value)}
            className="text-xs font-semibold bg-white/[0.08] text-[#FBF7F4] border border-white/20 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-white/25 cursor-pointer"
          >
            <option value="all" style={DARK_OPTION_STYLE}>Semua Bayar</option>
            <option value="lunas" style={DARK_OPTION_STYLE}>Lunas</option>
            <option value="dp" style={DARK_OPTION_STYLE}>Bayar DP</option>
            <option value="belum_bayar" style={DARK_OPTION_STYLE}>Belum Bayar</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs font-semibold bg-white/[0.08] text-[#FBF7F4] border border-white/20 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-white/25 cursor-pointer"
          >
            <option value="all" style={DARK_OPTION_STYLE}>Semua Status</option>
            <option value="selesai" style={DARK_OPTION_STYLE}>Selesai</option>
            <option value="siap diambil" style={DARK_OPTION_STYLE}>Siap Diambil</option>
            <option value="diproses" style={DARK_OPTION_STYLE}>Diproses</option>
            <option value="pending" style={DARK_OPTION_STYLE}>Menunggu</option>
            <option value="dibatalkan" style={DARK_OPTION_STYLE}>Void / Batal</option>
          </select>

          <div className="col-span-2 flex items-center gap-1.5">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              aria-label="Tanggal mulai"
              className="flex-1 lg:w-36 text-xs px-2.5 py-1.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] border border-white/20 [color-scheme:dark] focus:outline-none focus:ring-2 focus:ring-white/25"
            />
            <span className="text-xs text-white/45">–</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              aria-label="Tanggal akhir"
              className="flex-1 lg:w-36 text-xs px-2.5 py-1.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] border border-white/20 [color-scheme:dark] focus:outline-none focus:ring-2 focus:ring-white/25"
            />
          </div>

          <div className="col-span-2 relative lg:flex-1 lg:min-w-[180px]">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-white/45" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari no. order / nama / event..."
              className="w-full text-xs pl-9 pr-3 py-1.5 rounded-lg bg-white/[0.06] text-[#FBF7F4] placeholder:text-white/45 border border-white/15 focus:outline-none focus:ring-2 focus:ring-white/25"
            />
          </div>
        </div>
      </div>

      {/* Printable Report Container */}
      <div id="printable-report" className="space-y-4">
        {/* Printable Header (print only) */}
        <div className="hidden print:block pb-4 border-b-2 border-slate-800">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-xl font-black tracking-tight text-slate-900 uppercase">
                REKAP LAPORAN TRANSAKSI &amp; PENJUALAN
              </h1>
              <p className="text-xs text-slate-600 mt-0.5">
                Audit histori penjualan booth bazaar, status pelunasan PO, dan rekapitulasi omzet
              </p>
            </div>
            <div className="text-right text-xs text-slate-600">
              <div>
                <strong>Waktu Cetak:</strong> {new Date().toLocaleString("id-ID")}
              </div>
              <div>
                <strong>Total Order:</strong> {filteredOrders.length} Transaksi
              </div>
            </div>
          </div>
        </div>

        {/* Unified Hairline Stat Strip */}
        <div className="grid grid-cols-3 py-3 border-y border-white/15 divide-x divide-white/10 print:border-slate-300 print:divide-slate-300">
          <div className="pr-3 min-w-0">
            <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider print:text-slate-500">
              Total Omzet
            </div>
            <div className="text-sm sm:text-base font-bold text-[#FFFFFF] mt-0.5 tabular-nums truncate print:text-slate-900">
              {formatRupiah(metrics.totalRevenue)}
            </div>
            <div className="text-[10px] text-white/50 tabular-nums print:text-slate-600">
              HPP: {formatRupiah(metrics.totalHpp)}
              {metrics.hasEstimatedCost ? " *est." : ""}
            </div>
          </div>

          <div className="px-3 sm:px-4 min-w-0">
            <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider print:text-slate-500">
              Estimasi Laba
            </div>
            <div className="text-sm sm:text-base font-bold text-emerald-300 mt-0.5 tabular-nums truncate print:text-emerald-700">
              {formatRupiah(metrics.totalGrossProfit)}
            </div>
            <div className="text-[10px] text-white/55 tabular-nums print:text-slate-600">
              Margin {metrics.profitMarginPct}%{metrics.hasEstimatedCost ? " (*est.)" : ""}
            </div>
          </div>

          <div className="pl-3 sm:pl-4 min-w-0">
            <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider print:text-slate-500">
              Transaksi
            </div>
            <div className="text-sm sm:text-base font-bold text-[#FBF7F4] mt-0.5 tabular-nums truncate print:text-slate-900">
              {metrics.totalTransactions}
            </div>
            <div className="text-[10px] text-white/50 tabular-nums print:text-slate-600">
              Avg {formatRupiah(metrics.avgTicket)} &bull; {metrics.voidCount} void
            </div>
          </div>
        </div>

        {/* Compact Payment Methods Micro Row (Active Orders Only, Includes Transfer) */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] text-white/75 tabular-nums print:text-slate-700">
          <span className="inline-flex items-center gap-1.5">
            <QrCode className="h-3.5 w-3.5 text-[#F5C6C0]" />
            QRIS:{" "}
            <strong className="text-[#FFFFFF] print:text-slate-900">
              {formatRupiah(metrics.qrisTotal)}
            </strong>{" "}
            <span className="text-white/50">
              ({metrics.qrisTxCount} trx &bull; {metrics.qrisPct}%)
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Banknote className="h-3.5 w-3.5 text-emerald-300" />
            Cash:{" "}
            <strong className="text-[#FFFFFF] print:text-slate-900">
              {formatRupiah(metrics.cashTotal)}
            </strong>{" "}
            <span className="text-white/50">
              ({metrics.cashTxCount} trx &bull; {metrics.cashPct}%)
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CreditCard className="h-3.5 w-3.5 text-sky-300" />
            Transfer:{" "}
            <strong className="text-[#FFFFFF] print:text-slate-900">
              {formatRupiah(metrics.transferTotal)}
            </strong>{" "}
            <span className="text-white/50">
              ({metrics.transferTxCount} trx &bull; {metrics.transferPct}%)
            </span>
          </span>
          {metrics.totalDiscount > 0 && (
            <span className="text-amber-200/85 print:text-amber-700">
              Diskon: <strong>{formatRupiah(metrics.totalDiscount)}</strong>
            </span>
          )}
        </div>

        {/* Compact Per-Row List + Expandable Detail */}
        {loading ? (
          <div className="py-12 text-center text-xs text-white/65 print:text-slate-600">
            Memuat data transaksi...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="py-12 px-4 text-center text-xs text-white/65 bg-[#1C0505]/50 rounded-xl border border-dashed border-white/20 print:bg-white print:text-slate-600">
            Tidak ada riwayat transaksi yang cocok dengan filter.
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between text-[11px] text-white/55 tabular-nums no-print">
              <span>
                Menampilkan <strong className="text-white">{visibleOrders.length}</strong> dari{" "}
                <strong className="text-white">{filteredOrders.length}</strong> transaksi
              </span>
              {metrics.hasEstimatedCost && (
                <span className="text-white/50">
                  *est. = termasuk estimasi HPP (data lama tanpa rincian varian)
                </span>
              )}
            </div>

            <div className="bg-[#1C0505]/65 backdrop-blur-sm border border-white/15 rounded-xl divide-y divide-white/10 overflow-hidden print:bg-white print:border-slate-300 print:divide-slate-200">
              {visibleOrders.map((order) => {
                const statusBadge = getOxbloodStatusBadge(order.status);
                const paymentBadge = getOxbloodPaymentBadge(order.paymentStatus);
                const isVoided = order.isVoided;
                const isExpanded = expandedOrderId === order.id;
                const custName =
                  order.orderSource === "PO"
                    ? order.customer?.name || order.customerName || "Customer PO"
                    : order.customerName || "Pelanggan Umum";
                const phone = order.customer?.phoneNumber?.trim();
                const methods = [
                  ...new Set(
                    (order.payments || [])
                      .map((p: any) => String(p.method || "").toUpperCase())
                      .filter(Boolean)
                  ),
                ];
                const methodLabel =
                  methods.length === 0
                    ? "—"
                    : methods.length > 1
                    ? "Campuran"
                    : String(methods[0]);

                return (
                  <div
                    key={order.id}
                    className={`transition ${
                      isVoided ? "bg-rose-950/30 opacity-75" : "hover:bg-white/[0.02]"
                    }`}
                  >
                    {/* Compact Row: 1-line md+, 2-line mobile */}
                    <div className="px-4 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-2 md:gap-3">
                      {/* Left */}
                      <div className="flex items-start justify-between gap-2 min-w-0 flex-1">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono font-bold text-xs text-[#FBF7F4] tabular-nums whitespace-nowrap print:text-slate-900">
                              {order.orderNumber}
                            </span>
                            <span
                              className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-md border ${
                                order.orderSource === "PO"
                                  ? "bg-white/15 text-white border-white/25"
                                  : "bg-[#5C110F]/40 text-[#F5C6C0] border-white/15"
                              }`}
                            >
                              {order.orderSource}
                            </span>
                            <span className="hidden md:inline text-[11px] text-white/55 tabular-nums whitespace-nowrap print:text-slate-600">
                              &bull; {formatDateTime(order.createdAt)}
                            </span>
                          </div>
                          <div className="text-[11px] text-white/75 truncate mt-0.5 print:text-slate-700">
                            <span className="font-semibold text-[#FBF7F4] print:text-slate-900">
                              {custName}
                            </span>
                            {order.event?.name && (
                              <span className="text-emerald-300 ml-1.5 print:text-emerald-700">
                                &bull; {order.event.name}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Mobile badges */}
                        <div className="md:hidden flex items-center gap-1 shrink-0">
                          <span
                            className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md border whitespace-nowrap ${paymentBadge.cls}`}
                          >
                            {paymentBadge.label}
                          </span>
                          <span
                            className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md border whitespace-nowrap ${statusBadge.cls}`}
                          >
                            {statusBadge.label}
                          </span>
                        </div>
                      </div>

                      {/* Desktop Middle (fixed column widths) */}
                      <div className="hidden md:flex items-center gap-2 shrink-0 text-[11px]">
                        <span className="w-[72px] text-center text-white/75 truncate whitespace-nowrap print:text-slate-700">
                          {methodLabel}
                        </span>
                        <span
                          className={`w-[58px] text-center font-semibold px-2 py-0.5 rounded-md border whitespace-nowrap ${paymentBadge.cls}`}
                        >
                          {paymentBadge.label}
                        </span>
                        <span
                          className={`w-[68px] text-center font-semibold px-2 py-0.5 rounded-md border whitespace-nowrap ${statusBadge.cls}`}
                        >
                          {statusBadge.label}
                        </span>
                      </div>

                      {/* Bottom (mobile) / Right (desktop) */}
                      <div className="flex items-center justify-between md:justify-end gap-2 shrink-0">
                        <div className="flex items-center gap-2 md:w-24 md:justify-end">
                          <span className="text-sm font-bold text-[#FFFFFF] tabular-nums whitespace-nowrap print:text-slate-900">
                            {formatRupiah(order.totalAmount)}
                          </span>
                          <span className="md:hidden text-[11px] text-white/60 whitespace-nowrap">
                            {methodLabel}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0 no-print">
                          <button
                            type="button"
                            onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer whitespace-nowrap ${
                              isExpanded
                                ? "bg-white/20 text-white"
                                : "bg-white/[0.08] hover:bg-white/[0.15] text-white/85"
                            }`}
                            aria-expanded={isExpanded}
                          >
                            <span>Detail</span>
                            <ChevronDown
                              className={`h-3.5 w-3.5 transition-transform ${
                                isExpanded ? "rotate-180" : ""
                              }`}
                            />
                          </button>

                          <button
                            type="button"
                            onClick={() => setSelectedReceiptOrder(order)}
                            className="p-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] text-white/85 transition cursor-pointer"
                            title="Lihat Struk / Invoice"
                          >
                            <Printer className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Expandable Detail Panel */}
                    {isExpanded && (
                      <div className="bg-black/25 border-t border-white/10 px-4 py-3 space-y-3 no-print">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-white/65">
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Clock className="h-3 w-3 shrink-0" />
                            {formatDateTime(order.createdAt)}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[#FBF7F4]">
                            <User className="h-3 w-3 text-white/55 shrink-0" />
                            {custName}
                            {phone ? ` (${phone})` : ""}
                          </span>
                          {order.event?.name && (
                            <span className="inline-flex items-center gap-1 text-emerald-300">
                              <MapPin className="h-3 w-3 shrink-0" />
                              {order.event.name}
                            </span>
                          )}
                          {order.discountAmount > 0 && (
                            <span className="text-amber-200 tabular-nums">
                              Diskon: -{formatRupiah(order.discountAmount)}
                            </span>
                          )}
                        </div>

                        {isVoided && order.voidReason && (
                          <div className="text-xs text-rose-200 italic bg-rose-500/15 px-3 py-2 rounded-lg border border-rose-400/25">
                            Alasan Void: {order.voidReason}
                          </div>
                        )}

                        <div className="space-y-1.5 pt-2 border-t border-white/10">
                          {!order.items || order.items.length === 0 ? (
                            <div className="text-xs italic text-white/50">
                              Belum ada rincian item
                            </div>
                          ) : (
                            order.items.map((it: any, idx: number) => (
                              <div
                                key={it.id || idx}
                                className="text-xs flex items-start justify-between gap-3"
                              >
                                <div className="min-w-0">
                                  <span className="font-bold text-[#FBF7F4] tabular-nums">
                                    {it.qty}x{" "}
                                  </span>
                                  <span className="text-[#FBF7F4]/90">
                                    {it.product?.name || "Item"}
                                  </span>
                                  {it.variant && (
                                    <span className="ml-1.5 text-[10px] text-white/55">
                                      ({it.variant.packaging} {it.variant.size})
                                    </span>
                                  )}
                                  {it.notes && (
                                    <div className="text-[10px] text-[#F5C6C0] italic mt-0.5">
                                      Catatan: {it.notes}
                                    </div>
                                  )}
                                </div>
                                <span className="text-white/70 tabular-nums text-[11px] shrink-0">
                                  {formatRupiah((it.price || 0) * (it.qty || 0))}
                                </span>
                              </div>
                            ))
                          )}
                        </div>

                        {/* Payment Breakdown + Actions */}
                        <div className="pt-2.5 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-white/70 tabular-nums">
                            {(order.payments || []).length === 0 ? (
                              <span>Belum ada pembayaran</span>
                            ) : (
                              (order.payments || []).map((p: any, idx: number) => (
                                <span
                                  key={p.id || idx}
                                  className="px-2 py-0.5 rounded-md bg-white/[0.08] border border-white/10"
                                >
                                  {String(p.method || "-").toUpperCase()}:{" "}
                                  <strong className="text-white">
                                    {formatRupiah(p.amount || 0)}
                                  </strong>
                                  {p.isDownPayment ? " (DP)" : ""}
                                </span>
                              ))
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {!isVoided && order.status !== "selesai" && (
                              <>
                                <select
                                  value={order.status}
                                  onChange={(e) => handleUpdateStatus(order.id, e.target.value)}
                                  className="text-[11px] font-semibold bg-white/[0.08] text-[#FBF7F4] border border-white/20 rounded-lg px-2.5 py-1.5 focus:outline-none cursor-pointer"
                                >
                                  <option value="pending" style={DARK_OPTION_STYLE}>Menunggu</option>
                                  <option value="diproses" style={DARK_OPTION_STYLE}>Diproses</option>
                                  <option value="siap diambil" style={DARK_OPTION_STYLE}>Siap Diambil</option>
                                  <option value="selesai" style={DARK_OPTION_STYLE}>Selesai</option>
                                </select>

                                <button
                                  type="button"
                                  onClick={() => handleUpdateStatus(order.id, "selesai")}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-bold rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] transition cursor-pointer whitespace-nowrap"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  <span>Selesai</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => setVoidTargetOrder(order)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg bg-white/[0.08] hover:bg-rose-500/20 text-white/80 hover:text-rose-200 border border-white/15 transition cursor-pointer whitespace-nowrap"
                                >
                                  <Ban className="h-3.5 w-3.5" />
                                  <span>Batalkan</span>
                                </button>
                              </>
                            )}

                            <button
                              type="button"
                              onClick={() => setDeleteTargetOrder(order)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg bg-white/[0.08] hover:bg-rose-500/20 text-white/80 hover:text-rose-200 border border-white/15 transition cursor-pointer whitespace-nowrap"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Hapus</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {visibleCount < filteredOrders.length && (
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1 no-print">
                <button
                  type="button"
                  onClick={() => setVisibleCount((v) => v + 50)}
                  className="px-4 py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-[#FBF7F4] text-xs font-semibold transition cursor-pointer"
                >
                  Tampilkan 50 lagi
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleCount(filteredOrders.length)}
                  className="px-4 py-2 rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] text-xs font-bold transition cursor-pointer"
                >
                  Semua ({filteredOrders.length})
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Modals */}
      {selectedReceiptOrder && (
        <ReceiptModal
          order={selectedReceiptOrder}
          onClose={() => setSelectedReceiptOrder(null)}
        />
      )}

      {voidTargetOrder && (
        <VoidModal
          order={voidTargetOrder}
          isOpen={Boolean(voidTargetOrder)}
          onClose={() => setVoidTargetOrder(null)}
          onSuccess={loadReports}
        />
      )}

      {deleteTargetOrder && (
        <DeleteOrderModal
          order={deleteTargetOrder}
          isOpen={Boolean(deleteTargetOrder)}
          onClose={() => setDeleteTargetOrder(null)}
          onSuccess={loadReports}
        />
      )}
    </div>
  );
}
