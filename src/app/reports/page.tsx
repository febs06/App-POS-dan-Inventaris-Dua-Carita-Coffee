"use client";

import { useEffect, useState, useMemo } from "react";
import { formatRupiah, formatDateTime, formatDate, getStatusBadge, getPaymentBadge } from "@/lib/format";
import {
  FileText,
  Filter,
  Search,
  Printer,
  Ban,
  Calendar,
  DollarSign,
  TrendingUp,
  Download,
  AlertCircle,
  Eye,
  Trash2,
  RotateCcw,
  QrCode,
  Banknote,
  Check,
  ArrowUpDown,
} from "lucide-react";
import ReceiptModal from "@/components/ReceiptModal";
import VoidModal from "@/components/VoidModal";
import DeleteOrderModal from "@/components/DeleteOrderModal";
import SortableHeader from "@/components/SortableHeader";


export default function ReportsPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [orderSource, setOrderSource] = useState("all");
  const [selectedEventId, setSelectedEventId] = useState("all");
  const [paymentStatus, setPaymentStatus] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Modals
  const [selectedReceiptOrder, setSelectedReceiptOrder] = useState<any>(null);
  const [voidTargetOrder, setVoidTargetOrder] = useState<any>(null);
  const [deleteTargetOrder, setDeleteTargetOrder] = useState<any>(null);

  useEffect(() => {
    loadReports();
    loadEvents();
  }, [orderSource, selectedEventId, paymentStatus, statusFilter]);

  const loadReports = async () => {
    setLoading(true);
    try {
      let url = "/api/orders?includeIngredients=true";
      if (orderSource !== "all") url += `&orderSource=${orderSource}`;
      if (selectedEventId !== "all") url += `&eventId=${selectedEventId}`;
      if (paymentStatus !== "all") url += `&paymentStatus=${paymentStatus}`;
      if (statusFilter !== "all") url += `&status=${statusFilter}`;
      if (startDate) url += `&startDate=${startDate}`;
      if (endDate) url += `&endDate=${endDate}`;

      const res = await fetch(url);
      const data = await res.json();
      if (Array.isArray(data)) setOrders(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadEvents = async () => {
    try {
      const res = await fetch("/api/events");
      const data = await res.json();
      if (Array.isArray(data)) setEvents(data);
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
      if (res.ok) {
        loadReports();
      }
    } catch (err) {
      console.error("Failed to update status:", err);
    }
  };

  // Filter Search
  const filteredOrders = orders.filter((o) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const matchNo = o.orderNumber?.toLowerCase().includes(q);
    const matchCust =
      o.customer?.name?.toLowerCase().includes(q) ||
      o.customerName?.toLowerCase().includes(q);
    const matchEvent = o.event?.name?.toLowerCase().includes(q);
    return matchNo || matchCust || matchEvent;
  });

  // Aggregated Summary from filtered orders
  const activeOrders = filteredOrders.filter((o) => !o.isVoided);
  const totalRevenue = activeOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const totalDiscount = activeOrders.reduce((sum, o) => sum + o.discountAmount, 0);
  const totalTransactions = activeOrders.length;
  const avgTicket = totalTransactions > 0 ? Math.round(totalRevenue / totalTransactions) : 0;
  const voidCount = filteredOrders.filter((o) => o.isVoided).length;

  // Perhitungan Total HPP (Modal Resep / Bahan Baku)
  const totalHpp = activeOrders.reduce((orderSum: number, o: any) => {
    const orderHpp = (o.items || []).reduce((itemSum: number, item: any) => {
      if (item.isVoided) return itemSum;
      const ingredients = item.variant?.ingredients;
      let unitHpp = 0;
      if (Array.isArray(ingredients) && ingredients.length > 0) {
        const recipeHpp = ingredients.reduce(
          (sum: number, ing: any) =>
            sum + (Number(ing.amount) || 0) * (Number(ing.rawMaterial?.costPerUnit) ?? 0),
          0
        );
        unitHpp = recipeHpp > 0 ? recipeHpp : Number(item.variant?.cost ?? item.product?.cost ?? 0);
      } else {
        unitHpp = Number(item.variant?.cost ?? item.product?.cost ?? 0);
      }
      return itemSum + (Number(item.qty) || 0) * unitHpp;
    }, 0);
    return orderSum + orderHpp;
  }, 0);

  // Perhitungan Total Laba Kotor & Gross Margin %
  const totalGrossProfit = totalRevenue - totalHpp;
  const grossMargin =
    totalRevenue > 0 ? ((totalGrossProfit / totalRevenue) * 100).toFixed(1) : "0";

  // Rekap per metode pembayaran (dari semua payments dalam filtered orders)
  const allPayments = filteredOrders.flatMap((o) => o.payments || []);
  const qrisTotal = allPayments
    .filter((p: any) => p.method?.toUpperCase() === "QRIS")
    .reduce((sum: number, p: any) => sum + (p.amount || 0), 0);
  const cashTotal = allPayments
    .filter((p: any) => p.method?.toUpperCase() === "CASH")
    .reduce((sum: number, p: any) => sum + (p.amount || 0), 0);
  const qrisTxCount = new Set(
    filteredOrders
      .filter((o) => (o.payments || []).some((p: any) => p.method?.toUpperCase() === "QRIS"))
      .map((o) => o.id)
  ).size;
  const cashTxCount = new Set(
    filteredOrders
      .filter((o) => (o.payments || []).some((p: any) => p.method?.toUpperCase() === "CASH"))
      .map((o) => o.id)
  ).size;

  // SteamDB-style Column Sorting State
  const [sortConfig, setSortConfig] = useState<{
    key: string | null;
    direction: "asc" | "desc";
  }>({ key: null, direction: "desc" });

  const handleSort = (key: string) => {
    setSortConfig((prev) => {
      if (prev.key === key) {
        if (prev.direction === "asc") return { key, direction: "desc" };
        return { key: null, direction: "desc" };
      }
      return { key, direction: "asc" };
    });
  };

  const sortedOrders = useMemo(() => {
    if (!sortConfig.key) return filteredOrders;

    const { key, direction } = sortConfig;

    return [...filteredOrders].sort((a, b) => {
      let aVal: any;
      let bVal: any;

      if (key === "totalAmount") {
        aVal = a.totalAmount ?? 0;
        bVal = b.totalAmount ?? 0;
      } else if (key === "createdAt") {
        aVal = new Date(a.createdAt).getTime();
        bVal = new Date(b.createdAt).getTime();
      } else if (key === "orderNumber") {
        aVal = a.orderNumber || "";
        bVal = b.orderNumber || "";
      } else if (key === "orderSource") {
        aVal = a.orderSource || "";
        bVal = b.orderSource || "";
      } else if (key === "customerName") {
        aVal = (a.customer?.name || a.customerName || a.event?.name || "").toLowerCase();
        bVal = (b.customer?.name || b.customerName || b.event?.name || "").toLowerCase();
      } else if (key === "paymentStatus") {
        aVal = a.paymentStatus || "";
        bVal = b.paymentStatus || "";
      } else if (key === "status") {
        aVal = a.status || "";
        bVal = b.status || "";
      } else {
        aVal = (a[key as keyof typeof a] ?? "").toString().toLowerCase();
        bVal = (b[key as keyof typeof b] ?? "").toString().toLowerCase();
      }

      if (typeof aVal === "number" && typeof bVal === "number") {
        return direction === "asc" ? aVal - bVal : bVal - aVal;
      }

      const aStr = String(aVal || "").toLowerCase();
      const bStr = String(bVal || "").toLowerCase();
      if (aStr < bStr) return direction === "asc" ? -1 : 1;
      if (aStr > bStr) return direction === "asc" ? 1 : -1;
      return 0;
    });
  }, [filteredOrders, sortConfig]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold text-[#1B1412] dark:text-[#F5EFE6] tracking-tight">Riwayat &amp; Laporan Transaksi</h1>
          <p className="text-xs text-[#786D68] dark:text-[#A89A90] mt-0.5">
            Audit histori penjualan booth bazaar, status pelunasan PO, dan pembatalan transaksi
          </p>
        </div>

        <button
          onClick={() => window.print()}
          className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#5C110F] hover:bg-[#751714] text-white font-semibold text-xs shadow-xs transition cursor-pointer"
        >
          <Printer className="h-4 w-4" />
          Cetak Rekap Laporan
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-[#F7F5F2] dark:bg-[#221B1A] rounded-[20px] border border-black/[0.06] dark:border-white/[0.08] p-4 space-y-3 no-print">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {/* Sumber Order */}
          <div>
            <label className="text-[10px] font-semibold text-[#786D68] dark:text-[#A89A90] uppercase tracking-wider block mb-1.5">Sumber Order</label>
            <select
              value={orderSource}
              onChange={(e) => setOrderSource(e.target.value)}
              className="w-full text-xs font-semibold bg-white dark:bg-[#191414] text-[#1B1412] dark:text-[#F5EFE6] border border-black/[0.08] dark:border-white/[0.1] rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
            >
              <option value="all">Semua Sumber (PO + Direct)</option>
              <option value="DIRECT">Direct Kasir Booth</option>
              <option value="PO">Pre-Order (PO)</option>
            </select>
          </div>

          {/* Event */}
          <div>
            <label className="text-[10px] font-semibold text-[#786D68] dark:text-[#A89A90] uppercase tracking-wider block mb-1.5">Event Bazaar</label>
            <select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="w-full text-xs font-semibold bg-white dark:bg-[#191414] text-[#1B1412] dark:text-[#F5EFE6] border border-black/[0.08] dark:border-white/[0.1] rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
            >
              <option value="all">Semua Event</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.name}
                </option>
              ))}
            </select>
          </div>

          {/* Payment Status */}
          <div>
            <label className="text-[10px] font-semibold text-[#786D68] dark:text-[#A89A90] uppercase tracking-wider block mb-1.5">Status Pembayaran</label>
            <select
              value={paymentStatus}
              onChange={(e) => setPaymentStatus(e.target.value)}
              className="w-full text-xs font-semibold bg-white dark:bg-[#191414] text-[#1B1412] dark:text-[#F5EFE6] border border-black/[0.08] dark:border-white/[0.1] rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
            >
              <option value="all">Semua Status Bayar</option>
              <option value="lunas">Lunas</option>
              <option value="dp">Bayar DP</option>
              <option value="belum_bayar">Belum Bayar</option>
            </select>
          </div>

          {/* Order Status */}
          <div>
            <label className="text-[10px] font-semibold text-[#786D68] dark:text-[#A89A90] uppercase tracking-wider block mb-1.5">Status Order</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full text-xs font-semibold bg-white dark:bg-[#191414] text-[#1B1412] dark:text-[#F5EFE6] border border-black/[0.08] dark:border-white/[0.1] rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
            >
              <option value="all">Semua Status Order</option>
              <option value="selesai">Selesai</option>
              <option value="siap diambil">Siap Diambil</option>
              <option value="diproses">Diproses</option>
              <option value="pending">Menunggu</option>
              <option value="dibatalkan">Dibatalkan (Void)</option>
            </select>
          </div>

          {/* Search */}
          <div>
            <label className="text-[10px] font-semibold text-[#786D68] dark:text-[#A89A90] uppercase tracking-wider block mb-1.5">Cari No Order / Nama</label>
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#786D68]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari..."
                className="w-full text-xs pl-8.5 pr-3 py-2 rounded-xl bg-white dark:bg-[#191414] text-[#1B1412] dark:text-[#F5EFE6] placeholder:text-[#786D68] border border-black/[0.08] dark:border-white/[0.1] focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Printable Report Container */}
      <div id="printable-report" className="space-y-6">
        {/* Printable Official Header (Only visible on paper print) */}
        <div className="hidden print:block pb-4 border-b-2 border-slate-800">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-xl font-black tracking-tight text-slate-900 uppercase">
                DUA CARITA COFFEE - REKAP LAPORAN TRANSAKSI &amp; PENJUALAN
              </h1>
              <p className="text-xs text-slate-600 mt-0.5">
                Audit histori penjualan booth bazaar, status pelunasan PO, dan rekapitulasi omzet
              </p>
            </div>
            <div className="text-right text-xs text-slate-600">
              <div><strong>Waktu Cetak:</strong> {new Date().toLocaleString("id-ID")}</div>
              <div><strong>Total Order:</strong> {filteredOrders.length} Transaksi</div>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-slate-700 bg-slate-100 p-2 rounded-lg border border-slate-200">
            <span><strong>Sumber:</strong> {orderSource === "all" ? "Semua (PO + Direct)" : orderSource}</span>
            <span><strong>Event:</strong> {selectedEventId === "all" ? "Semua Event" : (events.find((e) => e.id === selectedEventId)?.name || selectedEventId)}</span>
            <span><strong>Status Bayar:</strong> {paymentStatus === "all" ? "Semua" : paymentStatus}</span>
            <span><strong>Status Order:</strong> {statusFilter === "all" ? "Semua" : statusFilter}</span>
            {searchQuery && <span><strong>Pencarian:</strong> &quot;{searchQuery}&quot;</span>}
          </div>
        </div>

        {/* Metrics Cards (Tessel Bento Hierarchy) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 print:grid-cols-3 print:gap-2">
          <div className="p-4 rounded-[20px] bg-[#340807] text-white shadow-xs print:bg-white print:text-slate-900 print:border print:border-slate-300 print:p-3">
            <span className="text-[11px] font-semibold text-white/70 uppercase tracking-wider print:text-[10px] print:text-slate-500">Total Omzet</span>
            <div className="text-xl font-bold text-white mt-1.5 tabular-nums print:text-lg print:text-slate-900">
              {formatRupiah(totalRevenue)}
            </div>
            <div className="text-[10px] text-white/65 mt-1 tabular-nums print:text-slate-600">Dari {totalTransactions} order berhasil</div>
          </div>

          <div className="p-4 rounded-[20px] bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08] print:bg-white print:border-slate-300 print:p-3">
            <span className="text-[11px] font-semibold text-[#786D68] dark:text-[#A89A90] uppercase tracking-wider print:text-[10px]">Total HPP (Modal)</span>
            <div className="text-xl font-bold text-[#1B1412] dark:text-[#F5EFE6] mt-1.5 tabular-nums print:text-lg">
              {formatRupiah(totalHpp)}
            </div>
            <div className="text-[10px] text-[#786D68] dark:text-[#A89A90] mt-1 print:text-slate-600">Modal resep &amp; bahan baku</div>
          </div>

          <div className="p-4 rounded-[20px] bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08] print:bg-white print:border-slate-300 print:p-3">
            <span className="text-[11px] font-semibold text-[#786D68] dark:text-[#A89A90] uppercase tracking-wider print:text-[10px]">Total Laba Kotor</span>
            <div className="text-xl font-bold text-emerald-700 dark:text-emerald-400 mt-1.5 tabular-nums print:text-lg">
              {formatRupiah(totalGrossProfit)}
            </div>
            <div className="text-[10px] text-[#786D68] dark:text-[#A89A90] mt-1 tabular-nums print:text-slate-600">Margin: {grossMargin}% dari omzet</div>
          </div>

          <div className="p-4 rounded-[20px] bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08] print:bg-white print:border-slate-300 print:p-3">
            <span className="text-[11px] font-semibold text-[#786D68] dark:text-[#A89A90] uppercase tracking-wider print:text-[10px]">Total Diskon</span>
            <div className="text-xl font-bold text-amber-700 dark:text-amber-400 mt-1.5 tabular-nums print:text-lg">
              {formatRupiah(totalDiscount)}
            </div>
            <div className="text-[10px] text-[#786D68] dark:text-[#A89A90] mt-1 print:text-slate-600">Voucher &amp; diskon manual</div>
          </div>

          <div className="p-4 rounded-[20px] bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08] print:bg-white print:border-slate-300 print:p-3">
            <span className="text-[11px] font-semibold text-[#786D68] dark:text-[#A89A90] uppercase tracking-wider print:text-[10px]">Rata-rata Order</span>
            <div className="text-xl font-bold text-[#1B1412] dark:text-[#F5EFE6] mt-1.5 tabular-nums print:text-lg">
              {formatRupiah(avgTicket)}
            </div>
            <div className="text-[10px] text-[#786D68] dark:text-[#A89A90] mt-1 print:text-slate-600">Average ticket transaksi</div>
          </div>

          <div className="p-4 rounded-[20px] bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08] print:bg-white print:border-slate-300 print:p-3">
            <span className="text-[11px] font-semibold text-[#786D68] dark:text-[#A89A90] uppercase tracking-wider print:text-[10px]">Void / Batal</span>
            <div className="text-xl font-bold text-rose-700 dark:text-rose-400 mt-1.5 tabular-nums print:text-lg">
              {voidCount} <span className="text-xs font-medium text-[#786D68] dark:text-[#A89A90]">order</span>
            </div>
            <div className="text-[10px] text-[#786D68] dark:text-[#A89A90] mt-1 print:text-slate-600">Stok otomatis kembali</div>
          </div>
        </div>

        {/* Payment Method Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 print:gap-2">
          {/* QRIS Card */}
          <div className="p-5 rounded-[20px] border border-black/[0.06] dark:border-white/[0.08] bg-[#F7F5F2] dark:bg-[#221B1A] print:p-3 print:bg-white print:border-slate-300">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#786D68] dark:text-[#A89A90] uppercase tracking-wider flex items-center gap-1.5">
                <QrCode className="h-3.5 w-3.5 text-[#5C110F] dark:text-[#E8A59E]" />
                Total Masuk via QRIS
              </span>
              <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-white dark:bg-[#191414] text-[#1B1412] dark:text-[#F5EFE6] border border-black/[0.07] dark:border-white/[0.08] tabular-nums">
                {qrisTxCount} transaksi
              </span>
            </div>
            <div className="text-2xl font-bold text-[#1B1412] dark:text-[#F5EFE6] mt-2 tabular-nums print:text-lg">
              {formatRupiah(qrisTotal)}
            </div>
            <div className="text-[11px] text-[#786D68] dark:text-[#A89A90] mt-1 tabular-nums">
              {totalRevenue > 0 ? ((qrisTotal / (qrisTotal + cashTotal || 1)) * 100).toFixed(1) : "0"}% dari total penerimaan
            </div>
          </div>

          {/* Cash Card */}
          <div className="p-5 rounded-[20px] border border-black/[0.06] dark:border-white/[0.08] bg-[#F7F5F2] dark:bg-[#221B1A] print:p-3 print:bg-white print:border-slate-300">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#786D68] dark:text-[#A89A90] uppercase tracking-wider flex items-center gap-1.5">
                <Banknote className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                Total Masuk via Cash
              </span>
              <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-white dark:bg-[#191414] text-[#1B1412] dark:text-[#F5EFE6] border border-black/[0.07] dark:border-white/[0.08] tabular-nums">
                {cashTxCount} transaksi
              </span>
            </div>
            <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 mt-2 tabular-nums print:text-lg">
              {formatRupiah(cashTotal)}
            </div>
            <div className="text-[11px] text-[#786D68] dark:text-[#A89A90] mt-1 tabular-nums">
              {cashTotal > 0 ? ((cashTotal / (qrisTotal + cashTotal || 1)) * 100).toFixed(1) : "0"}% dari total penerimaan
            </div>
          </div>
        </div>

        {/* Active Sorting Banner */}
        {sortConfig.key && (
          <div className="flex items-center justify-between px-4 py-2.5 rounded-full bg-[#5C110F]/[0.06] dark:bg-[#5C110F]/20 border border-[#5C110F]/20 text-xs no-print">
            <span className="text-[#5C110F] dark:text-[#E8A59E] font-semibold flex items-center gap-2">
              <ArrowUpDown className="h-3.5 w-3.5" />
              <span>Diurutkan berdasarkan:</span>
              <strong className="uppercase font-bold">{sortConfig.key}</strong>
              <span>({sortConfig.direction === "asc" ? "Terkecil ke Terbesar / A-Z" : "Terbesar ke Terkecil / Z-A"})</span>
            </span>
            <button
              onClick={() => setSortConfig({ key: null, direction: "desc" })}
              className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white dark:bg-[#191414] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] text-[#1B1412] dark:text-[#F5EFE6] text-[11px] font-semibold cursor-pointer transition border border-black/[0.08] dark:border-white/[0.1]"
            >
              <RotateCcw className="h-3 w-3" />
              Reset Urutan
            </button>
          </div>
        )}

        {/* Reports Table */}
        <div className="bg-white dark:bg-[#191414] rounded-[20px] border border-black/[0.07] dark:border-white/[0.08] overflow-hidden print:border-none print:shadow-none">
          <div className="overflow-x-auto print:overflow-visible">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F5F2] dark:bg-[#221B1A] text-[#786D68] dark:text-[#A89A90] font-semibold border-b border-black/[0.07] dark:border-white/[0.08]">
                <tr>
                  <SortableHeader
                    label="No. Order"
                    columnKey="orderNumber"
                    currentSortKey={sortConfig.key}
                    sortDirection={sortConfig.direction}
                    onSort={handleSort}
                    className="py-3.5 px-4 text-[#786D68] dark:text-[#A89A90]"
                  />
                  <SortableHeader
                    label="Waktu"
                    columnKey="createdAt"
                    currentSortKey={sortConfig.key}
                    sortDirection={sortConfig.direction}
                    onSort={handleSort}
                    className="py-3.5 px-4 text-[#786D68] dark:text-[#A89A90]"
                  />
                  <SortableHeader
                    label="Tipe"
                    columnKey="orderSource"
                    currentSortKey={sortConfig.key}
                    sortDirection={sortConfig.direction}
                    onSort={handleSort}
                    className="py-3.5 px-4 text-[#786D68] dark:text-[#A89A90]"
                  />
                  <SortableHeader
                    label="Pelanggan / Event"
                    columnKey="customerName"
                    currentSortKey={sortConfig.key}
                    sortDirection={sortConfig.direction}
                    onSort={handleSort}
                    className="py-3.5 px-4 text-[#786D68] dark:text-[#A89A90]"
                  />
                  <th className="py-3.5 px-4 text-[#786D68] dark:text-[#A89A90]">Item Pesanan</th>
                  <SortableHeader
                    label="Total Tagihan"
                    columnKey="totalAmount"
                    currentSortKey={sortConfig.key}
                    sortDirection={sortConfig.direction}
                    onSort={handleSort}
                    align="right"
                    className="py-3.5 px-4 text-right text-[#786D68] dark:text-[#A89A90] font-semibold"
                  />
                  <SortableHeader
                    label="Status Bayar"
                    columnKey="paymentStatus"
                    currentSortKey={sortConfig.key}
                    sortDirection={sortConfig.direction}
                    onSort={handleSort}
                    className="py-3.5 px-4 text-[#786D68] dark:text-[#A89A90]"
                  />
                  <th className="py-3.5 px-4 text-[#786D68] dark:text-[#A89A90]">Tipe Bayar</th>
                  <SortableHeader
                    label="Status Order"
                    columnKey="status"
                    currentSortKey={sortConfig.key}
                    sortDirection={sortConfig.direction}
                    onSort={handleSort}
                    className="py-3.5 px-4 text-[#786D68] dark:text-[#A89A90]"
                  />
                  <th className="py-3.5 px-4 text-right text-[#786D68] dark:text-[#A89A90] no-print">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06] dark:divide-white/[0.07]">
                {loading ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-[#786D68]">
                      Memuat data transaksi...
                    </td>
                  </tr>
                ) : sortedOrders.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-[#786D68]">
                      Tidak ada riwayat transaksi yang cocok dengan filter.
                    </td>
                  </tr>
                ) : (
                  sortedOrders.map((order) => {
                    const statusBadge = getStatusBadge(order.status);
                    const paymentBadge = getPaymentBadge(order.paymentStatus);
                    const isVoided = order.isVoided;

                    return (
                      <tr
                        key={order.id}
                        className={`hover:bg-[#F7F5F2]/60 dark:hover:bg-white/[0.03] transition ${
                          isVoided ? "bg-rose-500/[0.04] text-[#786D68]" : ""
                        }`}
                      >
                        <td className="py-3.5 px-4 font-bold text-[#1B1412] dark:text-[#F5EFE6] tabular-nums">
                          {order.orderNumber}
                          {isVoided && (
                            <span className="block text-[10px] text-rose-600 font-medium">
                              [VOID: {order.voidReason}]
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-[#786D68] dark:text-[#A89A90] tabular-nums">
                          {formatDateTime(order.createdAt)}
                        </td>

                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                              order.orderSource === "PO"
                                ? "bg-[#181413] text-white dark:bg-white/15"
                                : "bg-[#5C110F]/10 text-[#5C110F] dark:bg-[#5C110F]/25 dark:text-[#E8A59E]"
                            }`}
                          >
                            {order.orderSource}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          {order.orderSource === "PO" ? (
                            <div>
                              <div className="font-semibold text-[#1B1412] dark:text-[#F5EFE6]">
                                {order.customer?.name || order.customerName || "Customer PO"}
                              </div>
                              <div className="text-[10px] text-[#786D68] dark:text-[#A89A90]">
                                {order.customer?.phoneNumber || "-"}
                              </div>
                            </div>
                          ) : (
                            <div>
                              <div className="font-semibold text-[#1B1412] dark:text-[#F5EFE6]">
                                {order.customerName || "Pelanggan Umum"}
                              </div>
                              <div className="text-[10px] text-[#786D68] dark:text-[#A89A90]">
                                {order.event?.name || "Booth Mandiri"}
                              </div>
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="text-[11px] text-[#786D68] dark:text-[#A89A90] line-clamp-2 max-w-[200px]">
                            {order.items?.map((it: any) => `${it.product?.name} (${it.qty})`).join(", ")}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 font-bold text-[#1B1412] dark:text-[#F5EFE6] text-right tabular-nums">
                          {formatRupiah(order.totalAmount)}
                          {order.discountAmount > 0 && (
                            <span className="block text-[10px] text-emerald-700 dark:text-emerald-400 font-normal">
                              Hemat {formatRupiah(order.discountAmount)}
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${paymentBadge.bg}`}>
                            {paymentBadge.label}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          {(() => {
                            const methods = (order.payments || [])
                              .map((p: any) => (p.method as string)?.toUpperCase())
                              .filter((m: string | undefined): m is string => Boolean(m));
                            const unique = [...new Set(methods)];
                            if (unique.length === 0) return <span className="text-[#786D68]/50 text-[10px]">—</span>;
                            if (unique.length > 1) return (
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold border bg-black/[0.05] text-[#1B1412] dark:bg-white/10 dark:text-[#F5EFE6] border-black/[0.08] dark:border-white/[0.1]">
                                Campuran
                              </span>
                            );
                            const m = unique[0] as string;
                            return (
                              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                                m === "QRIS"
                                  ? "bg-[#5C110F]/[0.08] text-[#5C110F] dark:text-[#E8A59E] border-[#5C110F]/20"
                                  : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                              }`}>
                                {m}
                              </span>
                            );
                          })()}
                        </td>

                        <td className="py-3.5 px-4">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${statusBadge.bg}`}>
                            {statusBadge.label}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right no-print">
                          <div className="flex items-center justify-end gap-1.5">
                            {!isVoided && order.status === "diproses" && (
                              <button
                                onClick={() => handleUpdateStatus(order.id, "selesai")}
                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-800 dark:text-emerald-300 font-semibold text-[10px] rounded-full transition"
                                title="Tandai pesanan selesai dibuat/diserahkan"
                              >
                                <Check className="h-3 w-3" />
                                Selesai
                              </button>
                            )}

                            <button
                              onClick={() => setSelectedReceiptOrder(order)}
                              className="p-1.5 text-[#786D68] hover:text-[#1B1412] dark:hover:text-[#F5EFE6] hover:bg-black/[0.05] dark:hover:bg-white/[0.07] rounded-full transition-colors"
                              title="Lihat Struk / Invoice"
                            >
                              <Printer className="h-3.5 w-3.5" />
                            </button>

                            {!isVoided && order.status !== "selesai" && (
                              <button
                                onClick={() => setVoidTargetOrder(order)}
                                className="p-1.5 text-[#786D68] hover:text-rose-600 hover:bg-rose-500/10 rounded-full transition-colors"
                                title="Batalkan / Void"
                              >
                                <Ban className="h-3.5 w-3.5" />
                              </button>
                            )}

                            <button
                              onClick={() => setDeleteTargetOrder(order)}
                              className="p-1.5 text-[#786D68] hover:text-rose-600 hover:bg-rose-500/10 rounded-full transition-colors"
                              title="Hapus Transaksi Permanen"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Struk Modal */}
      {selectedReceiptOrder && (
        <ReceiptModal
          order={selectedReceiptOrder}
          onClose={() => setSelectedReceiptOrder(null)}
        />
      )}

      {/* Void Modal */}
      {voidTargetOrder && (
        <VoidModal
          order={voidTargetOrder}
          isOpen={Boolean(voidTargetOrder)}
          onClose={() => setVoidTargetOrder(null)}
          onSuccess={loadReports}
        />
      )}

      {/* Delete Order Modal */}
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

