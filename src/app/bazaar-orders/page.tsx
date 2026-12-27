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
  ChevronDown,
  Receipt,
  User,
  Banknote,
  QrCode,
  ArrowRight,
  MapPin,
  LayoutList,
  LayoutGrid,
} from "lucide-react";
import { formatRupiah, formatDateTime, getStatusBadge, getPaymentBadge } from "@/lib/format";
import ReceiptModal from "@/components/ReceiptModal";

export default function BazaarOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>("");
  const [statusTab, setStatusTab] = useState<"all" | "diproses" | "selesai">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedReceiptOrder, setSelectedReceiptOrder] = useState<any>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"list" | "card">("list");
  const [isViewMenuOpen, setIsViewMenuOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("bazaar_orders_view_mode");
      if (saved === "list" || saved === "card") {
        setViewMode(saved);
      }
    } catch {}
  }, []);

  const handleSetViewMode = (mode: "list" | "card") => {
    setViewMode(mode);
    setIsViewMenuOpen(false);
    try {
      localStorage.setItem("bazaar_orders_view_mode", mode);
    } catch {}
  };

  useEffect(() => {
    loadEvents();
  }, []);

  useEffect(() => {
    if (!selectedEventId) return;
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
      } else {
        setSelectedEventId("all");
      }
    } catch (err) {
      console.error("Gagal memuat event:", err);
      setSelectedEventId("all");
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
    <div
      className="-mx-4 -mt-6 -mb-20 px-4 pt-5 pb-28 sm:-mx-6 sm:px-6 md:-mx-8 md:-mt-7 md:-mb-8 md:px-7 md:pt-6 md:pb-10 min-h-[calc(100vh-56px)] text-[#FBF7F4] space-y-4"
      style={{
        background:
          "radial-gradient(ellipse 90% 70% at 22% 12%, #5E1210 0%, #340908 48%, #210505 100%)",
      }}
    >
      {/* Slim 1-Row Editorial Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-white/15 pb-3.5">
        <div className="flex items-center justify-between md:justify-start gap-3 flex-nowrap">
          <div className="flex items-center gap-2.5 min-w-0">
            <h1 className="font-bold text-lg sm:text-xl text-[#FBF7F4] tracking-tight whitespace-nowrap">
              Pesanan Bazaar
            </h1>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-300 whitespace-nowrap shrink-0">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Live
            </span>
          </div>
          <button
            type="button"
            onClick={() => loadOrders()}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-white/65 hover:text-white transition cursor-pointer shrink-0 whitespace-nowrap"
            title="Perbarui Data Antrean"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin text-white" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full md:w-auto">
          {/* Event Selector */}
          <div className="flex items-center gap-1.5 bg-white/[0.08] border border-white/20 text-[#FBF7F4] rounded-lg px-3 py-1.5 text-xs w-full sm:w-auto sm:min-w-[180px]">
            <Calendar className="h-3.5 w-3.5 text-[#F5C6C0] shrink-0" />
            <select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="flex-1 bg-transparent font-semibold text-[#FBF7F4] focus:outline-none cursor-pointer"
            >
              <option value="all" style={{ backgroundColor: "#2B0707", color: "#FBF7F4" }}>
                Semua Lokasi Event
              </option>
              {events.map((ev) => (
                <option
                  key={ev.id}
                  value={ev.id}
                  style={{ backgroundColor: "#2B0707", color: "#FBF7F4" }}
                >
                  {ev.name} {ev.status === "ongoing" ? "(Ongoing)" : ""}
                </option>
              ))}
            </select>
          </div>

          {/* Quick POS Button */}
          <Link
            href="/pos"
            className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-[#F5EDE8] active:scale-95 text-[#4C0908] font-bold text-xs transition w-full sm:w-auto whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Input Pesanan</span>
          </Link>
        </div>
      </div>

      {/* Unified Hairline Stat Strip (6 Metrics, Zero Boxes) */}
      <div className="grid grid-cols-3 lg:grid-cols-6 gap-x-4 gap-y-3 py-3 border-b border-white/15 lg:divide-x lg:divide-white/10">
        <div className="min-w-0">
          <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider">Omset</div>
          <div className="text-sm sm:text-base font-bold text-[#FFFFFF] mt-0.5 tabular-nums truncate">
            {formatRupiah(stats.totalRevenue)}
          </div>
          <div className="text-[10px] text-white/50 tabular-nums">{stats.totalOrders} trx</div>
        </div>

        <div className="min-w-0 lg:pl-4">
          <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider">Terjual</div>
          <div className="text-sm sm:text-base font-bold text-[#FBF7F4] mt-0.5 tabular-nums truncate">
            {stats.totalItems} <span className="text-xs font-normal text-white/55">cup</span>
          </div>
        </div>

        <div className="min-w-0 lg:pl-4">
          <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider">Cash</div>
          <div className="text-sm sm:text-base font-bold text-[#FBF7F4] mt-0.5 tabular-nums truncate">
            {formatRupiah(stats.cashTotal)}
          </div>
          <div className="text-[10px] text-white/50 tabular-nums">{stats.cashTxCount} trx</div>
        </div>

        <div className="min-w-0 lg:pl-4">
          <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider">QRIS</div>
          <div className="text-sm sm:text-base font-bold text-emerald-300 mt-0.5 tabular-nums truncate">
            {formatRupiah(stats.qrisTotal)}
          </div>
          <div className="text-[10px] text-white/50 tabular-nums">{stats.qrisTxCount} trx</div>
        </div>

        <div className="min-w-0 lg:pl-4">
          <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider">Diracik</div>
          <div className="text-sm sm:text-base font-bold text-amber-300 mt-0.5 tabular-nums truncate">
            {stats.processingCount}
          </div>
        </div>

        <div className="min-w-0 lg:pl-4">
          <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider">Selesai</div>
          <div className="text-sm sm:text-base font-bold text-emerald-300 mt-0.5 tabular-nums truncate">
            {stats.completedCount}
          </div>
        </div>
      </div>

      {/* Clean Editorial Underline Tabs + Slim Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/15 pb-3 sm:pb-0">
        <div className="grid grid-cols-3 sm:flex sm:w-fit items-center gap-4 sm:gap-5 w-full">
          <button
            type="button"
            onClick={() => setStatusTab("all")}
            className={`pb-2.5 text-xs border-b-2 transition flex items-center justify-center whitespace-nowrap cursor-pointer ${
              statusTab === "all"
                ? "border-white text-white font-bold"
                : "border-transparent text-white/60 hover:text-white font-medium"
            }`}
          >
            Semua ({stats.totalOrders})
          </button>
          <button
            type="button"
            onClick={() => setStatusTab("diproses")}
            className={`pb-2.5 text-xs border-b-2 transition flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
              statusTab === "diproses"
                ? "border-white text-white font-bold"
                : "border-transparent text-white/60 hover:text-white font-medium"
            }`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400 shrink-0" />
            <span className="sm:hidden">Diracik ({stats.processingCount})</span>
            <span className="hidden sm:inline">Sedang Diracik ({stats.processingCount})</span>
          </button>
          <button
            type="button"
            onClick={() => setStatusTab("selesai")}
            className={`pb-2.5 text-xs border-b-2 transition flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
              statusTab === "selesai"
                ? "border-white text-white font-bold"
                : "border-transparent text-white/60 hover:text-white font-medium"
            }`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0" />
            <span>Selesai ({stats.completedCount})</span>
          </button>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto sm:pb-2">
          <div className="relative flex-1 sm:flex-none sm:w-64">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-white/45" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama pembeli, no struk, menu..."
              className="w-full text-xs pl-9 pr-3 py-2 rounded-lg bg-white/[0.06] border border-white/15 focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/35 font-medium text-[#FBF7F4] placeholder:text-white/45"
            />
          </div>

          {/* File-Manager-Style View Switcher */}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setIsViewMenuOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 text-xs font-semibold text-[#FBF7F4] transition cursor-pointer whitespace-nowrap"
              aria-haspopup="menu"
              aria-expanded={isViewMenuOpen}
              title="Ubah tampilan daftar pesanan"
            >
              {viewMode === "list" ? (
                <LayoutList className="h-3.5 w-3.5 text-[#F5C6C0]" />
              ) : (
                <LayoutGrid className="h-3.5 w-3.5 text-[#F5C6C0]" />
              )}
              <span>View</span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-white/60 transition-transform ${
                  isViewMenuOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {isViewMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setIsViewMenuOpen(false)}
                  aria-hidden="true"
                />
                <div
                  role="menu"
                  className="absolute right-0 mt-1.5 w-44 rounded-xl bg-[#3f0e0b] border border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.55)] p-1.5 z-30 space-y-0.5"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleSetViewMode("list")}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs transition cursor-pointer ${
                      viewMode === "list"
                        ? "bg-white/[0.14] text-white font-semibold"
                        : "text-white/75 hover:bg-white/[0.08] hover:text-white font-medium"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                        viewMode === "list" ? "bg-[#F5C6C0]" : "bg-transparent"
                      }`}
                    />
                    <LayoutList className="h-3.5 w-3.5 shrink-0" />
                    <span>List (Simpel)</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleSetViewMode("card")}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs transition cursor-pointer ${
                      viewMode === "card"
                        ? "bg-white/[0.14] text-white font-semibold"
                        : "text-white/75 hover:bg-white/[0.08] hover:text-white font-medium"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                        viewMode === "card" ? "bg-[#F5C6C0]" : "bg-transparent"
                      }`}
                    />
                    <LayoutGrid className="h-3.5 w-3.5 shrink-0" />
                    <span>Card (Lengkap)</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Orders List / Cards Grid */}
      {loading ? (
        <div className="py-16 text-center text-white/65 text-xs">
          <RefreshCw className="h-5 w-5 animate-spin mx-auto text-[#F5C6C0] mb-2" />
          <span>Memuat antrean pesanan bazaar...</span>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="py-16 text-center bg-[#1C0505]/50 rounded-xl border border-dashed border-white/20 space-y-3">
          <div className="h-11 w-11 rounded-xl bg-white/[0.08] flex items-center justify-center mx-auto text-[#F5C6C0]">
            <ShoppingBag className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-[#FBF7F4]">Belum ada pesanan bazaar yang sesuai</h3>
            <p className="text-xs text-white/60 mt-1 max-w-sm mx-auto">
              Pesanan yang diinput melalui kasir direct saat event bazaar akan otomatis tampil di sini secara live.
            </p>
          </div>
          <Link
            href="/pos"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] font-bold text-xs whitespace-nowrap transition"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Buka Kasir POS</span>
          </Link>
        </div>
      ) : viewMode === "card" ? (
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
                className={`bg-[#1C0505]/60 backdrop-blur-sm rounded-xl border p-4 transition flex flex-col justify-between gap-3 ${
                  isProcessing
                    ? "border-white/30"
                    : "border-white/12 hover:border-white/25"
                }`}
              >
                {/* Card Header */}
                <div className="pb-2.5 border-b border-white/10 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono font-bold text-xs text-[#FBF7F4] whitespace-nowrap">
                        {order.orderNumber}
                      </span>
                      {order.orderSource === "PO" && (
                        <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-md bg-white/15 text-white shrink-0">
                          PO
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-white/60 mt-0.5 flex items-center gap-1 tabular-nums">
                      <Clock className="h-3 w-3 shrink-0" />
                      <span>{formatDateTime(order.createdAt)}</span>
                    </div>
                  </div>

                  {isProcessing ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-500/20 text-amber-200 border border-amber-400/30 whitespace-nowrap shrink-0">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                      Diracik
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 whitespace-nowrap shrink-0">
                      <Check className="h-3 w-3" />
                      Selesai
                    </span>
                  )}
                </div>

                {/* Customer, Event & Items */}
                <div className="space-y-2.5 flex-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#FBF7F4] truncate min-w-0">
                      <User className="h-3.5 w-3.5 text-white/55 shrink-0" />
                      <span className="truncate">{custName}</span>
                    </span>
                    <span className="text-[11px] truncate max-w-[150px] shrink-0">
                      {order.event ? (
                        <span
                          className="inline-flex items-center gap-1 text-emerald-300 font-medium"
                          title={`${order.event.name}${order.event.location ? ` (${order.event.location})` : ""}`}
                        >
                          <MapPin className="h-3 w-3 shrink-0" />
                          <span className="truncate">{order.event.name}</span>
                        </span>
                      ) : (
                        <span className="text-white/55">Booth Mandiri</span>
                      )}
                    </span>
                  </div>

                  <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                    {order.items?.map((it: any) => (
                      <div key={it.id} className="text-xs flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-bold text-[#FBF7F4] tabular-nums">{it.qty}x </span>
                          <span className="text-[#FBF7F4]/90">{it.product?.name}</span>
                          {it.notes && (
                            <div className="text-[10px] text-[#F5C6C0] italic mt-0.5">
                              Catatan: {it.notes}
                            </div>
                          )}
                        </div>
                        <span className="text-white/70 tabular-nums text-[11px] shrink-0">
                          {formatRupiah(it.price * it.qty)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Card Footer */}
                <div className="pt-2.5 border-t border-white/10 flex items-end justify-between gap-2">
                  <div>
                    <div className="text-base font-bold text-[#FFFFFF] tabular-nums leading-tight">
                      {formatRupiah(order.totalAmount)}
                    </div>
                    <div className="inline-flex items-center gap-1 text-[11px] text-white/70 mt-0.5">
                      {methodLabel === "QRIS" ? (
                        <QrCode className="h-3 w-3 text-emerald-300 shrink-0" />
                      ) : (
                        <Banknote className="h-3 w-3 text-[#F5C6C0] shrink-0" />
                      )}
                      <span>{methodLabel}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {isProcessing && (
                      <button
                        type="button"
                        disabled={updatingId === order.id}
                        onClick={() => handleMarkComplete(order.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-[#F5EDE8] active:scale-95 text-[#4C0908] font-bold text-xs transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>{updatingId === order.id ? "..." : "Selesai"}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setSelectedReceiptOrder(order)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] text-white/90 font-semibold text-xs transition cursor-pointer whitespace-nowrap"
                      title="Cetak Ulang Struk"
                    >
                      <Printer className="h-3.5 w-3.5 text-white/75" />
                      <span>Struk</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-[#1C0505]/65 backdrop-blur-sm border border-white/15 rounded-xl divide-y divide-white/10 overflow-hidden">
          {filteredOrders.map((order) => {
            const isProcessing = order.status === "diproses";
            const isExpanded = expandedOrderId === order.id;
            const custName = order.customerName || order.customer?.name || "Pelanggan Booth";
            const payment = order.payments?.[0];
            const isQris = payment?.method?.toUpperCase() === "QRIS";
            const isTransfer = payment?.method?.toUpperCase() === "TRANSFER";
            const methodLabel = isQris ? "QRIS" : isTransfer ? "Transfer" : "Tunai";
            const itemCount =
              order.items?.reduce((sum: number, it: any) => sum + (it.qty || 0), 0) || 0;

            return (
              <div
                key={order.id}
                className={`transition ${isProcessing ? "bg-white/[0.03]" : "hover:bg-white/[0.02]"}`}
              >
                {/* Compact Row (2-line on mobile, 1-line on md+) */}
                <div className="px-4 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-2 md:gap-4">
                  {/* Top/Left: Order number, Customer, Event & Time */}
                  <div className="flex items-start justify-between gap-2 md:block min-w-0 flex-1">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono font-bold text-xs text-[#FBF7F4] whitespace-nowrap">
                          {order.orderNumber}
                        </span>
                        {order.orderSource === "PO" && (
                          <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-md bg-white/15 text-white shrink-0">
                            PO
                          </span>
                        )}
                        <span className="md:hidden text-xs font-medium text-white/80 truncate">
                          &bull; {custName}
                        </span>
                        <span className="hidden md:inline-flex items-center gap-1 text-[11px] text-white/55 tabular-nums whitespace-nowrap">
                          &bull; {formatDateTime(order.createdAt)}
                        </span>
                      </div>
                      <div className="hidden md:flex items-center gap-1.5 text-[11px] text-white/75 mt-0.5 truncate">
                        <span className="font-semibold text-[#FBF7F4] truncate">{custName}</span>
                        <span className="text-white/40">&bull;</span>
                        {order.event ? (
                          <span
                            className="inline-flex items-center gap-1 text-emerald-300 font-medium truncate"
                            title={`${order.event.name}${order.event.location ? ` (${order.event.location})` : ""}`}
                          >
                            <MapPin className="h-3 w-3 shrink-0" />
                            <span className="truncate">{order.event.name}</span>
                          </span>
                        ) : (
                          <span className="text-white/55">Booth Mandiri</span>
                        )}
                      </div>
                    </div>

                    {/* Mobile status badge */}
                    <div className="md:hidden shrink-0">
                      {isProcessing ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-500/20 text-amber-200 border border-amber-400/30 whitespace-nowrap">
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                          Diracik
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 whitespace-nowrap">
                          <Check className="h-3 w-3" />
                          Selesai
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Desktop Middle: item count, payment method, status */}
                  <div className="hidden md:flex items-center gap-4 shrink-0 text-xs">
                    <span className="text-white/70 tabular-nums whitespace-nowrap">
                      {itemCount} cup
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-white/80 whitespace-nowrap w-16">
                      {methodLabel === "QRIS" ? (
                        <QrCode className="h-3 w-3 text-emerald-300 shrink-0" />
                      ) : (
                        <Banknote className="h-3 w-3 text-[#F5C6C0] shrink-0" />
                      )}
                      <span>{methodLabel}</span>
                    </span>
                    {isProcessing ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-500/20 text-amber-200 border border-amber-400/30 whitespace-nowrap w-[72px] justify-center">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                        Diracik
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 whitespace-nowrap w-[72px] justify-center">
                        <Check className="h-3 w-3" />
                        Selesai
                      </span>
                    )}
                  </div>

                  {/* Bottom (mobile) / Right (desktop): Total + Actions */}
                  <div className="flex items-center justify-between md:justify-end gap-2 shrink-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-sm md:text-[15px] font-bold text-[#FFFFFF] tabular-nums whitespace-nowrap">
                        {formatRupiah(order.totalAmount)}
                      </span>
                      <span className="md:hidden inline-flex items-center gap-1 text-[11px] text-white/70 whitespace-nowrap">
                        {methodLabel === "QRIS" ? (
                          <QrCode className="h-3 w-3 text-emerald-300 shrink-0" />
                        ) : (
                          <Banknote className="h-3 w-3 text-[#F5C6C0] shrink-0" />
                        )}
                        {methodLabel}
                      </span>
                      <span className="md:hidden text-[11px] text-white/55 tabular-nums whitespace-nowrap">
                        {itemCount} cup
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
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

                      {isProcessing && (
                        <button
                          type="button"
                          disabled={updatingId === order.id}
                          onClick={() => handleMarkComplete(order.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-[#F5EDE8] active:scale-95 text-[#4C0908] font-bold text-xs transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>{updatingId === order.id ? "..." : "Selesai"}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setSelectedReceiptOrder(order)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] text-white/90 font-semibold text-xs transition cursor-pointer whitespace-nowrap"
                        title="Cetak Ulang Struk"
                      >
                        <Printer className="h-3.5 w-3.5 text-white/75" />
                        <span className="hidden sm:inline">Struk</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expandable Detail Panel */}
                {isExpanded && (
                  <div className="bg-black/25 border-t border-white/10 px-4 py-3 space-y-2">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-white/65">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="h-3 w-3 shrink-0" />
                        {formatDateTime(order.createdAt)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#FBF7F4] font-medium">
                        <User className="h-3 w-3 text-white/55 shrink-0" />
                        {custName}
                      </span>
                      {order.event ? (
                        <span className="inline-flex items-center gap-1 text-emerald-300 font-medium">
                          <MapPin className="h-3 w-3 shrink-0" />
                          {order.event.name}
                          {order.event.location ? ` (${order.event.location})` : ""}
                        </span>
                      ) : (
                        <span className="text-white/55">Booth Mandiri</span>
                      )}
                    </div>

                    <div className="space-y-1.5 pt-1 border-t border-white/10">
                      {order.items?.map((it: any) => (
                        <div key={it.id} className="text-xs flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <span className="font-bold text-[#FBF7F4] tabular-nums">{it.qty}x </span>
                            <span className="text-[#FBF7F4]/90">{it.product?.name}</span>
                            {it.notes && (
                              <div className="text-[10px] text-[#F5C6C0] italic mt-0.5">
                                Catatan: {it.notes}
                              </div>
                            )}
                          </div>
                          <span className="text-white/70 tabular-nums text-[11px] shrink-0">
                            {formatRupiah(it.price * it.qty)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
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
