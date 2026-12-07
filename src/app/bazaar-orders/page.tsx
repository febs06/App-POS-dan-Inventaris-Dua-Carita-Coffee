"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  Calendar,
  Search,
  CheckCircle2,
  Clock,
  Printer,
  ShoppingBag,
  RefreshCw,
  Plus,
  Store,
  Sparkles,
  Check,
  ChevronRight,
  Receipt,
  User,
  Banknote,
  QrCode,
  ArrowRight,
  MapPin,
} from "lucide-react";
import { formatRupiah, formatDateTime, getStatusBadge, getPaymentBadge } from "@/lib/format";
import ReceiptModal from "@/components/ReceiptModal";

export default function BazaarOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>("ongoing");
  const [statusTab, setStatusTab] = useState<"all" | "diproses" | "selesai">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedReceiptOrder, setSelectedReceiptOrder] = useState<any>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    loadEvents();
  }, []);

  useEffect(() => {
    loadOrders();
    // Smart Polling: hanya polling saat tab aktif terlihat di layar (hemat kuota database)
    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        loadOrders();
      }
    }, 45000);

    const onVisibilityChange = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        loadOrders();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [selectedEventId]);

  const loadEvents = async () => {
    try {
      const res = await fetch("/api/events");
      const data = await res.json();
      if (Array.isArray(data)) {
        setEvents(data);
        const ongoing = data.find((e: any) => e.status === "ongoing");
        if (ongoing) {
          setSelectedEventId(ongoing.id);
        } else if (data.length > 0) {
          setSelectedEventId(data[0].id);
        } else {
          setSelectedEventId("all");
        }
      }
    } catch (err) {
      console.error("Gagal memuat event:", err);
    }
  };

  const loadOrders = async () => {
    try {
      let url = "/api/orders?sort=desc";
      if (selectedEventId && selectedEventId !== "all" && selectedEventId !== "ongoing") {
        url += `&eventId=${selectedEventId}`;
      }

      const res = await fetch(url);
      const data = await res.json();
      if (Array.isArray(data)) {
        setOrders(data);
      }
    } catch (err) {
      console.error("Gagal memuat pesanan:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkComplete = async (orderId: string) => {
    setUpdatingId(orderId);
    try {
      const res = await fetch("/api/orders", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: orderId,
          status: "selesai",
        }),
      });

      if (res.ok) {
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, status: "selesai" } : o))
        );
      } else {
        alert("Gagal memperbarui status pesanan");
      }
    } catch {
      alert("Terjadi kesalahan jaringan");
    } finally {
      setUpdatingId(null);
    }
  };

  const activeEvent = useMemo(() => {
    return events.find((e) => e.id === selectedEventId);
  }, [events, selectedEventId]);

  // Filter orders by event, tab, and search
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      // Event filter
      if (selectedEventId && selectedEventId !== "all" && selectedEventId !== "ongoing") {
        if (o.eventId !== selectedEventId) return false;
      }

      // Status tab
      if (statusTab === "diproses" && o.status !== "diproses") return false;
      if (statusTab === "selesai" && o.status !== "selesai") return false;

      // Exclude voided orders from live queue
      if (o.isVoided) return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchNumber = o.orderNumber?.toLowerCase().includes(q);
        const matchCust = (o.customerName || o.customer?.name || "")
          .toLowerCase()
          .includes(q);
        const matchItems = o.items?.some((it: any) =>
          it.product?.name?.toLowerCase().includes(q)
        );
        return matchNumber || matchCust || matchItems;
      }

      return true;
    });
  }, [orders, selectedEventId, statusTab, searchQuery]);

  // Statistics
  const stats = useMemo(() => {
    const relevant = orders.filter((o) => {
      if (selectedEventId && selectedEventId !== "all" && selectedEventId !== "ongoing") {
        return o.eventId === selectedEventId && !o.isVoided;
      }
      return !o.isVoided;
    });

    const totalRevenue = relevant.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
    const totalItems = relevant.reduce(
      (sum, o) => sum + (o.items?.reduce((s: number, it: any) => s + (it.qty || 0), 0) || 0),
      0
    );
    const processingCount = relevant.filter(
      (o) => o.status === "diproses" || o.status?.toLowerCase() === "sedang diracik"
    ).length;
    const completedCount = relevant.filter(
      (o) => o.status === "selesai" || o.status?.toLowerCase() === "siap diambil"
    ).length;

    const isCashMethod = (method?: string | null) => {
      if (!method) return false;
      const m = String(method).toUpperCase().trim();
      return m === "CASH" || m === "TUNAI";
    };

    const isQrisMethod = (method?: string | null) => {
      if (!method) return false;
      const m = String(method).toUpperCase().trim();
      return m === "QRIS";
    };

    let cashTotal = 0;
    let qrisTotal = 0;
    const cashOrderIds = new Set<string>();
    const qrisOrderIds = new Set<string>();

    relevant.forEach((o) => {
      const payments = o.payments || [];
      if (payments.length > 0) {
        payments.forEach((p: any) => {
          if (isCashMethod(p.method)) {
            cashTotal += Number(p.amount) || 0;
            cashOrderIds.add(o.id);
          } else if (isQrisMethod(p.method)) {
            qrisTotal += Number(p.amount) || 0;
            qrisOrderIds.add(o.id);
          }
        });
      } else if (o.paymentMethod) {
        if (isCashMethod(o.paymentMethod)) {
          cashTotal += Number(o.totalAmount) || 0;
          cashOrderIds.add(o.id);
        } else if (isQrisMethod(o.paymentMethod)) {
          qrisTotal += Number(o.totalAmount) || 0;
          qrisOrderIds.add(o.id);
        }
      }
    });

    const cashTxCount = cashOrderIds.size;
    const qrisTxCount = qrisOrderIds.size;

    return {
      totalRevenue,
      totalItems,
      processingCount,
      completedCount,
      totalOrders: relevant.length,
      cashTotal,
      cashTxCount,
      qrisTotal,
      qrisTxCount,
    };
  }, [orders, selectedEventId]);

  return (
    <div className="space-y-6">
      {/* Top Header Bar */}
      <div className="bg-[#F7F5F2] dark:bg-[#221B1A] rounded-[20px] border border-black/[0.06] dark:border-white/[0.08] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Live Bazaar Feed
            </span>
            <span className="text-xs text-[#786D68] dark:text-[#A89A90]">&bull; Auto-refresh aktif</span>
            <button
              type="button"
              onClick={() => loadOrders()}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#786D68] dark:text-[#A89A90] hover:text-[#1B1412] dark:hover:text-[#F5EFE6] bg-white dark:bg-[#191414] border border-black/[0.07] dark:border-white/[0.08] px-2.5 py-0.5 rounded-full transition cursor-pointer ml-1"
              title="Perbarui Data Antrean"
            >
              <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin text-[#5C110F]" : ""}`} />
              <span>Refresh</span>
            </button>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1B1412] dark:text-[#F5EFE6] tracking-tight flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#5C110F] dark:text-[#E8A59E]" />
            <span>Pesanan Bazaar Hari Ini</span>
          </h1>
          <p className="text-xs text-[#786D68] dark:text-[#A89A90] mt-1">
            Antrean pesanan booth live, status penyajian barista, dan cetak ulang struk tanpa tercampur histori pembukuan umum
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Event Selector */}
          <div className="flex items-center gap-1.5 bg-white dark:bg-[#191414] border border-black/[0.08] dark:border-white/[0.1] rounded-full px-3.5 py-2 text-xs">
            <Calendar className="h-3.5 w-3.5 text-[#5C110F] dark:text-[#E8A59E] shrink-0" />
            <select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="bg-transparent font-semibold text-[#1B1412] dark:text-[#F5EFE6] focus:outline-none cursor-pointer"
            >
              <option value="all">Semua Lokasi Event</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.name} {ev.status === "ongoing" ? "(Ongoing)" : ""}
                </option>
              ))}
            </select>
          </div>

          {/* Quick POS Button */}
          <Link
            href="/pos"
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#5C110F] hover:bg-[#751714] active:scale-95 text-white font-semibold text-xs shadow-xs transition"
          >
            <Plus className="h-4 w-4" />
            <span>Input Pesanan (POS)</span>
          </Link>
        </div>
      </div>

      {/* Metric Stat Cards / Ringkasan Kasir (Tessel Bento Hierarchy) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3.5">
        <div className="p-4 rounded-[20px] bg-[#340807] text-white flex flex-col justify-between shadow-xs">
          <div>
            <div className="text-[10px] font-semibold text-white/70 uppercase tracking-wider">Omset Hari Ini</div>
            <div className="text-lg sm:text-xl font-bold text-white mt-1.5 tabular-nums">
              {formatRupiah(stats.totalRevenue)}
            </div>
          </div>
          <div className="text-[11px] text-white/65 mt-1.5 tabular-nums">{stats.totalOrders} total transaksi</div>
        </div>

        <div className="p-4 rounded-[20px] bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08] flex flex-col justify-between">
          <div>
            <div className="text-[10px] font-semibold text-[#786D68] dark:text-[#A89A90] uppercase tracking-wider">Cup Terjual</div>
            <div className="text-lg sm:text-xl font-bold text-[#1B1412] dark:text-[#F5EFE6] mt-1.5 tabular-nums">
              {stats.totalItems} <span className="text-xs font-medium text-[#786D68] dark:text-[#A89A90]">cup</span>
            </div>
          </div>
          <div className="text-[11px] text-[#786D68] dark:text-[#A89A90] mt-1.5">Produk &amp; cup di booth</div>
        </div>

        <div className="p-4 rounded-[20px] bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08] flex flex-col justify-between">
          <div>
            <div className="text-[10px] font-semibold text-[#786D68] dark:text-[#A89A90] uppercase tracking-wider flex items-center gap-1">
              <Banknote className="h-3.5 w-3.5 text-[#5C110F] dark:text-[#E8A59E]" />
              <span>Masuk via CASH</span>
            </div>
            <div className="text-lg sm:text-xl font-bold text-[#1B1412] dark:text-[#F5EFE6] mt-1.5 tabular-nums">
              {formatRupiah(stats.cashTotal)}
            </div>
          </div>
          <div className="text-[11px] text-[#786D68] dark:text-[#A89A90] mt-1.5 tabular-nums">{stats.cashTxCount} transaksi tunai</div>
        </div>

        <div className="p-4 rounded-[20px] bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08] flex flex-col justify-between">
          <div>
            <div className="text-[10px] font-semibold text-[#786D68] dark:text-[#A89A90] uppercase tracking-wider flex items-center gap-1">
              <QrCode className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
              <span>Masuk via QRIS</span>
            </div>
            <div className="text-lg sm:text-xl font-bold text-emerald-700 dark:text-emerald-400 mt-1.5 tabular-nums">
              {formatRupiah(stats.qrisTotal)}
            </div>
          </div>
          <div className="text-[11px] text-[#786D68] dark:text-[#A89A90] mt-1.5 tabular-nums">{stats.qrisTxCount} transaksi QRIS</div>
        </div>

        <div className="p-4 rounded-[20px] bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08] flex flex-col justify-between">
          <div>
            <div className="text-[10px] font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              <span>Sedang Diracik</span>
            </div>
            <div className="text-lg sm:text-xl font-bold text-amber-700 dark:text-amber-400 mt-1.5 tabular-nums">
              {stats.processingCount} <span className="text-xs font-medium text-[#786D68] dark:text-[#A89A90]">antrean</span>
            </div>
          </div>
          <div className="text-[11px] text-[#786D68] dark:text-[#A89A90] mt-1.5">Pesanan sedang diracik</div>
        </div>

        <div className="p-4 rounded-[20px] bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08] flex flex-col justify-between">
          <div>
            <div className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Selesai / Diambil</span>
            </div>
            <div className="text-lg sm:text-xl font-bold text-emerald-700 dark:text-emerald-400 mt-1.5 tabular-nums">
              {stats.completedCount} <span className="text-xs font-medium text-[#786D68] dark:text-[#A89A90]">pesanan</span>
            </div>
          </div>
          <div className="text-[11px] text-[#786D68] dark:text-[#A89A90] mt-1.5">Sudah diserahkan</div>
        </div>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Status Tabs */}
        <div className="flex items-center gap-1 p-1 bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08] rounded-full w-fit">
          <button
            type="button"
            onClick={() => setStatusTab("all")}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
              statusTab === "all"
                ? "bg-[#181413] dark:bg-[#5C110F] text-white"
                : "text-[#786D68] dark:text-[#A89A90] hover:text-[#1B1412] dark:hover:text-[#F5EFE6]"
            }`}
          >
            Semua ({stats.totalOrders})
          </button>
          <button
            type="button"
            onClick={() => setStatusTab("diproses")}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
              statusTab === "diproses"
                ? "bg-[#181413] dark:bg-[#5C110F] text-white"
                : "text-[#786D68] dark:text-[#A89A90] hover:text-[#1B1412] dark:hover:text-[#F5EFE6]"
            }`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            <span>Sedang Diracik ({stats.processingCount})</span>
          </button>
          <button
            type="button"
            onClick={() => setStatusTab("selesai")}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
              statusTab === "selesai"
                ? "bg-[#181413] dark:bg-[#5C110F] text-white"
                : "text-[#786D68] dark:text-[#A89A90] hover:text-[#1B1412] dark:hover:text-[#F5EFE6]"
            }`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span>Selesai ({stats.completedCount})</span>
          </button>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-[#786D68]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama pembeli, no struk, menu..."
            className="w-full text-xs pl-10 pr-4 py-2.5 rounded-full bg-white dark:bg-[#191414] border border-black/[0.08] dark:border-white/[0.1] focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F] font-medium text-[#1B1412] dark:text-[#F5EFE6] placeholder:text-[#786D68]"
          />
        </div>
      </div>

      {/* Orders List / Cards Grid */}
      {loading ? (
        <div className="p-16 text-center text-[#786D68] dark:text-[#A89A90] text-xs bg-white dark:bg-[#191414] rounded-[20px] border border-black/[0.07] dark:border-white/[0.08]">
          <RefreshCw className="h-6 w-6 animate-spin mx-auto text-[#5C110F] mb-2" />
          <span>Memuat antrean pesanan bazaar...</span>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="p-16 text-center bg-[#F7F5F2]/60 dark:bg-[#221B1A]/60 rounded-[20px] border border-dashed border-black/[0.12] dark:border-white/[0.12] space-y-3">
          <div className="h-12 w-12 rounded-2xl bg-white dark:bg-[#191414] border border-black/[0.06] dark:border-white/[0.08] flex items-center justify-center mx-auto text-[#786D68]">
            <ShoppingBag className="h-6 w-6" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-[#1B1412] dark:text-[#F5EFE6]">Belum ada pesanan bazaar yang sesuai</h3>
            <p className="text-xs text-[#786D68] dark:text-[#A89A90] mt-1 max-w-sm mx-auto">
              Pesanan yang diinput melalui kasir direct saat event bazaar akan otomatis tampil di sini secara live.
            </p>
          </div>
          <Link
            href="/pos"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#5C110F] hover:bg-[#751714] text-white font-semibold text-xs transition"
          >
            <Plus className="h-4 w-4" />
            <span>Buka Kasir &amp; Buat Pesanan Baru</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredOrders.map((order) => {
            const isProcessing = order.status === "diproses";
            const custName = order.customerName || order.customer?.name || "Pelanggan Booth";
            const payment = order.payments?.[0];
            const isQris = payment?.method?.toUpperCase() === "QRIS";
            const isTransfer = payment?.method?.toUpperCase() === "TRANSFER";
            const methodLabel = isQris ? "QRIS" : isTransfer ? "Transfer" : "Tunai";

            return (
              <div
                key={order.id}
                className={`bg-white dark:bg-[#191414] rounded-[20px] border transition flex flex-col justify-between overflow-hidden ${
                  isProcessing
                    ? "border-[#5C110F]/40 ring-1 ring-[#5C110F]/15"
                    : "border-black/[0.07] dark:border-white/[0.08] hover:border-black/[0.14] dark:hover:border-white/[0.15]"
                }`}
              >
                {/* Order Card Header */}
                <div className="p-4 border-b border-black/[0.06] dark:border-white/[0.07] bg-[#F7F5F2]/70 dark:bg-[#221B1A] flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-bold text-xs text-[#1B1412] dark:text-[#F5EFE6]">
                        {order.orderNumber}
                      </span>
                      {order.orderSource === "PO" && (
                        <span className="text-[9px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#181413] text-white">
                          Pre-Order
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#786D68] dark:text-[#A89A90] mt-0.5 flex items-center gap-1 tabular-nums">
                      <Clock className="h-3 w-3" />
                      <span>{formatDateTime(order.createdAt)}</span>
                    </div>
                  </div>

                  <div className="text-right">
                    {isProcessing ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/25">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                        Sedang Diracik
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                        <Check className="h-3 w-3" />
                        <span>Selesai</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Customer Info & Order Items */}
                <div className="p-4 space-y-3 flex-1">
                  <div className="flex items-center justify-between text-xs pb-2.5 border-b border-black/[0.06] dark:border-white/[0.07]">
                    <div className="flex items-center gap-1.5 font-semibold text-[#1B1412] dark:text-[#F5EFE6] truncate">
                      <User className="h-3.5 w-3.5 text-[#786D68] shrink-0" />
                      <span className="truncate">{custName}</span>
                    </div>
                    <div className="text-[11px] font-medium text-[#786D68] truncate max-w-[160px]">
                      {order.event ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400" title={`${order.event.name}${order.event.location ? ` (${order.event.location})` : ""}`}>
                          <MapPin className="h-3 w-3 shrink-0" />
                          <span className="truncate">{order.event.name}</span>
                        </span>
                      ) : (
                        <span className="text-[#786D68]">Booth Mandiri</span>
                      )}
                    </div>
                  </div>

                  {/* Items List */}
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {order.items?.map((it: any) => (
                      <div key={it.id} className="text-xs flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <span className="font-bold text-[#1B1412] dark:text-[#F5EFE6] tabular-nums">{it.qty}x </span>
                          <span className="text-[#1B1412] dark:text-[#F5EFE6] font-medium">{it.product?.name}</span>
                          {it.notes && (
                            <div className="text-[10px] text-[#5C110F] dark:text-[#E8A59E] font-medium italic mt-0.5">
                              Catatan: {it.notes}
                            </div>
                          )}
                        </div>
                        <span className="text-[#786D68] dark:text-[#A89A90] tabular-nums text-[11px] shrink-0">
                          {formatRupiah(it.price * it.qty)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Card Footer: Total, Payment & Actions */}
                <div className="p-4 border-t border-black/[0.06] dark:border-white/[0.07] bg-[#F7F5F2]/50 dark:bg-[#221B1A]/60 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-semibold text-[#786D68] dark:text-[#A89A90] block">Total Bayar</span>
                      <span className="text-base font-bold text-[#5C110F] dark:text-[#E8A59E] tabular-nums">
                        {formatRupiah(order.totalAmount)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] uppercase font-semibold text-[#786D68] dark:text-[#A89A90] block">Metode</span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1B1412] dark:text-[#F5EFE6] bg-white dark:bg-[#191414] px-2.5 py-0.5 rounded-full border border-black/[0.07] dark:border-white/[0.08]">
                        {methodLabel === "QRIS" ? (
                          <QrCode className="h-3 w-3 text-emerald-600" />
                        ) : (
                          <Banknote className="h-3 w-3 text-[#5C110F] dark:text-[#E8A59E]" />
                        )}
                        <span>{methodLabel}</span>
                      </span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2 pt-1">
                    {isProcessing && (
                      <button
                        type="button"
                        disabled={updatingId === order.id}
                        onClick={() => handleMarkComplete(order.id)}
                        className="flex-1 py-2 rounded-full bg-[#5C110F] hover:bg-[#751714] active:scale-95 text-white font-semibold text-xs transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Check className="h-4 w-4" />
                        <span>{updatingId === order.id ? "Menyimpan..." : "Tandai Selesai"}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setSelectedReceiptOrder(order)}
                      className={`py-2 px-3.5 rounded-full border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#191414] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] text-[#1B1412] dark:text-[#F5EFE6] font-semibold text-xs transition flex items-center justify-center gap-1.5 cursor-pointer ${
                        !isProcessing ? "flex-1" : ""
                      }`}
                      title="Cetak Ulang Struk"
                    >
                      <Printer className="h-3.5 w-3.5 text-[#786D68]" />
                      <span>Struk</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Thermal Receipt Modal */}
      {selectedReceiptOrder && (
        <ReceiptModal
          order={selectedReceiptOrder}
          onClose={() => setSelectedReceiptOrder(null)}
        />
      )}
    </div>
  );
}
