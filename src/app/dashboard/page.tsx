"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatRupiah, formatDateTime, formatDate, getStatusBadge, getPaymentBadge } from "@/lib/format";
import {
  Store,
  DollarSign,
  ShoppingCart,
  Clock,
  AlertTriangle,
  ArrowUpRight,
  PlusCircle,
  Calendar,
  CheckCircle,
  TrendingUp,
  MapPin,
  ChevronRight,
  Boxes,
} from "lucide-react";
import ReceiptModal from "@/components/ReceiptModal";

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [ongoingEvent, setOngoingEvent] = useState<any>(null);
  const [upcomingEvent, setUpcomingEvent] = useState<any>(null);
  const [todayRevenue, setTodayRevenue] = useState(0);
  const [todayOrdersCount, setTodayOrdersCount] = useState(0);
  const [pendingPO, setPendingPO] = useState<any[]>([]);
  const [lowStockProducts, setLowStockProducts] = useState<any[]>([]);
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [topProducts, setTopProducts] = useState<any[]>([]);
  const [selectedReceiptOrder, setSelectedReceiptOrder] = useState<any>(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    // 1. Render data instan dari session cache (0ms perceived latency)
    try {
      const cached = sessionStorage.getItem("dashboard_cache");
      if (cached) {
        const d = JSON.parse(cached);
        if (d.ongoingEvent !== undefined) setOngoingEvent(d.ongoingEvent);
        if (d.upcomingEvent !== undefined) setUpcomingEvent(d.upcomingEvent);
        if (d.todayRevenue !== undefined) setTodayRevenue(d.todayRevenue);
        if (d.todayOrdersCount !== undefined) setTodayOrdersCount(d.todayOrdersCount);
        if (d.pendingPO) setPendingPO(d.pendingPO);
        if (d.recentOrders) setRecentOrders(d.recentOrders);
        if (d.lowStockProducts) setLowStockProducts(d.lowStockProducts);
        if (d.topProducts) setTopProducts(d.topProducts);
        setLoading(false);
      }
    } catch (e) {}

    // 2. Fetch fresh data di background
    try {
      // 1. Fetch Events
      const evRes = await fetch("/api/events");
      const evData = await evRes.json();
      let currentOngoing = null;
      let currentUpcoming = null;
      if (Array.isArray(evData)) {
        currentOngoing = evData.find((e: any) => e.status === "ongoing") || null;
        currentUpcoming = evData.find((e: any) => e.status === "upcoming") || null;
        setOngoingEvent(currentOngoing);
        setUpcomingEvent(currentUpcoming);
      }

      // 2. Fetch Orders
      const ordRes = await fetch("/api/orders");
      const ordData = await ordRes.json();
      let rev = 0;
      let count = 0;
      let unfulfilledPO: any[] = [];
      let recent: any[] = [];
      if (Array.isArray(ordData)) {
        const todayStr = new Date().toISOString().split("T")[0];
        const activeOrders = ordData.filter((o: any) => !o.isVoided);

        // Filter order hari ini
        const todayOrders = activeOrders.filter((o: any) => {
          const ordDate = new Date(o.createdAt).toISOString().split("T")[0];
          return ordDate === todayStr;
        });

        rev = todayOrders.reduce((sum: number, o: any) => sum + o.totalAmount, 0);
        count = todayOrders.length;
        setTodayRevenue(rev);
        setTodayOrdersCount(count);

        // Filter PO yang belum selesai (pending, diproses, siap diambil) - FIFO: tertua di urutan pertama
        unfulfilledPO = activeOrders
          .filter(
            (o: any) => o.orderSource === "PO" && o.status !== "selesai" && o.status !== "dibatalkan"
          )
          .sort((a: any, b: any) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
        recent = activeOrders.slice(0, 6);
        setPendingPO(unfulfilledPO.slice(0, 5));
        setRecentOrders(recent);
      }

      // 3. Fetch Stock
      let lowStock: any[] = [];
      const stockRes = await fetch("/api/stock");
      const stockData = await stockRes.json();
      if (stockData.lowStockProducts) {
        lowStock = stockData.lowStockProducts;
        setLowStockProducts(lowStock);
      }

      // 4. Fetch Top 8 Products (agregasi varian) dari Analytics
      let topProds: any[] = [];
      try {
        const anRes = await fetch("/api/analytics?range=30");
        if (anRes.ok) {
          const anData = await anRes.json();
          if (Array.isArray(anData.topProducts)) {
            topProds = anData.topProducts.slice(0, 8);
            setTopProducts(topProds);
          }
        }
      } catch (e) {}

      // Simpan ke cache untuk navigasi berikutnya
      sessionStorage.setItem(
        "dashboard_cache",
        JSON.stringify({
          ongoingEvent: currentOngoing,
          upcomingEvent: currentUpcoming,
          todayRevenue: rev,
          todayOrdersCount: count,
          pendingPO: unfulfilledPO.slice(0, 5),
          recentOrders: recent,
          lowStockProducts: lowStock,
          topProducts: topProds,
        })
      );
    } catch (error) {
      console.error("Failed to load dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Quick Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1B1412] dark:text-[#F5EFE6] tracking-tight">Dashboard Booth</h1>
          <p className="text-xs text-[#786D68] dark:text-[#A89A90] mt-0.5">
            Ringkasan operasional bazaar event dan pesanan Pre-Order hari ini
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/stock"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.07] dark:border-white/[0.08] text-[#1B1412] dark:text-[#F5EFE6] text-xs font-semibold hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition"
          >
            <Boxes className="h-4 w-4 text-[#786D68] dark:text-[#A89A90]" />
            Alokasi Stok
          </Link>
          <Link
            href="/po"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#181413] dark:bg-[#2A2220] text-white text-xs font-semibold hover:bg-[#2C2422] transition"
          >
            <PlusCircle className="h-4 w-4" />
            Buat PO Baru
          </Link>
          <Link
            href="/pos"
            className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#5C110F] hover:bg-[#751714] text-white text-xs font-semibold shadow-xs transition"
          >
            <ShoppingCart className="h-4 w-4" />
            Buka Kasir POS
          </Link>
        </div>
      </div>

      {/* Ongoing Event Hero Banner */}
      {ongoingEvent ? (
        <div className="relative overflow-hidden rounded-[20px] bg-[#181413] p-6 text-white border border-white/[0.08]">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/25 text-[11px] font-semibold text-emerald-300 mb-2.5">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                EVENT BAZAAR AKTIF SEKARANG
              </div>
              <h2 className="text-xl md:text-2xl font-bold tracking-tight">{ongoingEvent.name}</h2>
              <div className="flex flex-wrap items-center gap-2 text-xs text-white/70 mt-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-white/60" />
                <span>{ongoingEvent.location}</span>
                <span className="text-white/30">&bull;</span>
                <span>{formatDate(ongoingEvent.startDate)} - {formatDate(ongoingEvent.endDate)}</span>
              </div>
              {ongoingEvent.notes && (
                <p className="text-xs text-white/75 mt-2.5 italic bg-white/[0.06] border border-white/[0.08] px-3 py-1.5 rounded-xl inline-block">
                  Catatan: {ongoingEvent.notes}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/pos"
                className="px-4 py-2.5 rounded-full bg-[#5C110F] hover:bg-[#751714] text-white font-semibold text-xs transition flex items-center gap-1.5"
              >
                <ShoppingCart className="h-4 w-4" />
                Mulai Transaksi di Booth
              </Link>
              <Link
                href="/events"
                className="px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/15 text-white text-xs font-semibold border border-white/10 transition"
              >
                Detail Event
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-[20px] border border-dashed border-black/[0.12] dark:border-white/[0.12] bg-[#F7F5F2]/70 dark:bg-[#221B1A]/70 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="h-10 w-10 rounded-2xl bg-white dark:bg-[#191414] border border-black/[0.06] dark:border-white/[0.08] flex items-center justify-center text-[#786D68] dark:text-[#A89A90] shrink-0">
              <Calendar className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#1B1412] dark:text-[#F5EFE6]">Tidak ada event bazaar yang sedang berjalan</h3>
              <p className="text-xs text-[#786D68] dark:text-[#A89A90] mt-0.5">
                {upcomingEvent
                  ? `Event berikutnya: ${upcomingEvent.name} (${formatDate(upcomingEvent.startDate)})`
                  : "Tambahkan event bazaar baru untuk mulai alokasi stok dan penjualan booth."}
              </p>
            </div>
          </div>
          <Link
            href="/events"
            className="text-xs font-semibold text-[#5C110F] dark:text-[#E8A59E] hover:underline flex items-center gap-1 shrink-0"
          >
            Kelola Event <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* 4 Bento KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Primary KPI: Omzet Hari Ini */}
        <div className="p-5 rounded-[20px] bg-[#340807] text-white flex items-center justify-between shadow-xs">
          <div>
            <span className="text-[11px] font-semibold text-white/70 uppercase tracking-wider">
              Omzet Hari Ini
            </span>
            <div className="text-2xl font-bold text-white mt-1.5 tabular-nums tracking-tight">
              {formatRupiah(todayRevenue)}
            </div>
            <div className="text-[11px] text-white/65 mt-1 tabular-nums">
              {todayOrdersCount} transaksi tercatat hari ini
            </div>
          </div>
          <div className="h-11 w-11 rounded-2xl bg-white/10 text-white flex items-center justify-center shrink-0">
            <DollarSign className="h-5 w-5" />
          </div>
        </div>

        {/* Secondary: PO Belum Diambil / Siap */}
        <div className="p-5 rounded-[20px] bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-[#786D68] dark:text-[#A89A90] uppercase tracking-wider">
              PO Belum Diambil
            </span>
            <div className="text-2xl font-bold text-[#1B1412] dark:text-[#F5EFE6] mt-1.5 tabular-nums">
              {pendingPO.length} <span className="text-sm font-medium text-[#786D68] dark:text-[#A89A90]">pesanan</span>
            </div>
            <div className="text-[11px] text-[#786D68] dark:text-[#A89A90] mt-1">
              Perlu disiapkan / siap pickup
            </div>
          </div>
          <div className="h-11 w-11 rounded-2xl bg-white dark:bg-[#191414] border border-black/[0.06] dark:border-white/[0.08] text-[#5C110F] dark:text-[#E8A59E] flex items-center justify-center shrink-0">
            <Clock className="h-5 w-5" />
          </div>
        </div>

        {/* Secondary: Alert Stok Menipis */}
        <div className="p-5 rounded-[20px] bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-[#786D68] dark:text-[#A89A90] uppercase tracking-wider">
              Alert Stok Menipis
            </span>
            <div className="text-2xl font-bold text-amber-700 dark:text-amber-400 mt-1.5 tabular-nums">
              {lowStockProducts.length} <span className="text-sm font-medium text-[#786D68] dark:text-[#A89A90]">menu</span>
            </div>
            <div className="text-[11px] text-[#786D68] dark:text-[#A89A90] mt-1">
              Stok tersisa &le; 10 unit
            </div>
          </div>
          <div className="h-11 w-11 rounded-2xl bg-amber-500/10 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
            <AlertTriangle className="h-5 w-5" />
          </div>
        </div>

        {/* Secondary: Status Booth */}
        <div className="p-5 rounded-[20px] bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between">
          <div className="min-w-0">
            <span className="text-[11px] font-semibold text-[#786D68] dark:text-[#A89A90] uppercase tracking-wider">
              Status Booth
            </span>
            <div className="text-lg font-bold text-[#1B1412] dark:text-[#F5EFE6] mt-1.5 truncate max-w-[160px]">
              {ongoingEvent ? ongoingEvent.name : "Non-Event"}
            </div>
            <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold mt-1 flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              POS Siap Beroperasi
            </div>
          </div>
          <div className="h-11 w-11 rounded-2xl bg-white dark:bg-[#191414] border border-black/[0.06] dark:border-white/[0.08] text-[#1B1412] dark:text-[#F5EFE6] flex items-center justify-center shrink-0">
            <Store className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Main Grid: Pending POs & Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Pre-Orders Pending Pickup */}
        <div className="lg:col-span-2 bg-white dark:bg-[#191414] rounded-[20px] border border-black/[0.07] dark:border-white/[0.08] p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-bold text-base text-[#1B1412] dark:text-[#F5EFE6]">Pre-Order (PO) yang Harus Dipantau</h2>
              <p className="text-xs text-[#786D68] dark:text-[#A89A90]">Pesanan masuk lewat WhatsApp yang perlu disiapkan atau diambil</p>
            </div>
            <Link
              href="/po"
              className="text-xs font-semibold text-[#5C110F] dark:text-[#E8A59E] hover:underline flex items-center gap-1"
            >
              Lihat Semua PO <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          {pendingPO.length === 0 ? (
            <div className="text-center py-10 text-[#786D68] dark:text-[#A89A90] text-xs">
              Tidak ada antrean pesanan PO saat ini.
            </div>
          ) : (
            <div className="space-y-3">
              {pendingPO.map((order) => {
                const statusBadge = getStatusBadge(order.status);
                const paymentBadge = getPaymentBadge(order.paymentStatus);

                return (
                  <div
                    key={order.id}
                    className="p-4 rounded-2xl bg-[#F7F5F2]/80 dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08] hover:border-[#5C110F]/30 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-xs text-[#1B1412] dark:text-[#F5EFE6] tabular-nums">{order.orderNumber}</span>
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${statusBadge.bg}`}>
                          {statusBadge.label}
                        </span>
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${paymentBadge.bg}`}>
                          {paymentBadge.label}
                        </span>
                      </div>

                      <div className="text-xs text-[#786D68] dark:text-[#A89A90] mt-1.5 font-medium">
                        Pelanggan: <strong className="text-[#1B1412] dark:text-[#F5EFE6]">{order.customer?.name || "Customer"}</strong> (
                        {order.customer?.phoneNumber})
                      </div>

                      <div className="text-[11px] text-[#786D68] dark:text-[#A89A90] mt-0.5 flex flex-wrap items-center gap-2">
                        <span>Ambil: {formatDate(order.pickupDate)}</span>
                        <span>&bull;</span>
                        <span className="capitalize">{order.pickupMethod || "Event / COD"}</span>
                        <span>&bull;</span>
                        <span>{order.items?.length || 0} item</span>
                      </div>
                    </div>

                    <div className="flex items-center sm:flex-col sm:items-end justify-between gap-2 shrink-0">
                      <div className="text-sm font-bold text-[#1B1412] dark:text-[#F5EFE6] tabular-nums">
                        {formatRupiah(order.totalAmount)}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => setSelectedReceiptOrder(order)}
                          className="px-3 py-1.5 text-[11px] font-semibold rounded-full bg-white dark:bg-[#191414] border border-black/[0.08] dark:border-white/[0.1] text-[#1B1412] dark:text-[#F5EFE6] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition"
                        >
                          Invoice / WA
                        </button>
                        <Link
                          href="/po"
                          className="px-3 py-1.5 text-[11px] font-semibold rounded-full bg-[#181413] dark:bg-[#5C110F] text-white hover:bg-[#5C110F] dark:hover:bg-[#751714] transition"
                        >
                          Kelola
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right 1 Col: Alert Stok Menipis & Quick Info */}
        <div className="space-y-6">
          {/* Low Stock Widget */}
          <div className="bg-white dark:bg-[#191414] rounded-[20px] border border-black/[0.07] dark:border-white/[0.08] p-5">
            <div className="flex items-center justify-between mb-3.5">
              <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
                <AlertTriangle className="h-4 w-4" />
                <h3 className="font-bold text-sm text-[#1B1412] dark:text-[#F5EFE6]">Stok Menipis</h3>
              </div>
              <Link href="/stock" className="text-xs font-semibold text-[#5C110F] dark:text-[#E8A59E] hover:underline">
                Kelola
              </Link>
            </div>

            {lowStockProducts.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#786D68] dark:text-[#A89A90]">
                Semua stok produk dalam kondisi aman (di atas 10 unit).
              </div>
            ) : (
              <div className="space-y-2.5">
                {lowStockProducts.slice(0, 5).map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between p-3 rounded-2xl bg-amber-500/[0.07] border border-amber-500/20 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-[#1B1412] dark:text-[#F5EFE6]">{p.name}</div>
                      <div className="text-[11px] text-[#786D68] dark:text-[#A89A90]">{p.category?.name}</div>
                    </div>
                    <div className="text-right tabular-nums">
                      <span className="font-bold text-amber-700 dark:text-amber-400 text-sm">{p.stock}</span>{" "}
                      <span className="text-[11px] text-[#786D68] dark:text-[#A89A90]">{p.unit}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick Shortcuts */}
          <div className="bg-[#340807] rounded-[20px] p-5 text-white">
            <h3 className="font-bold text-sm mb-1">Akses Cepat Kasir Booth</h3>
            <p className="text-xs text-white/70 mb-4 leading-relaxed">
              Langsung layani pembeli di booth bazaar dengan sistem kasir cepat.
            </p>
            <Link
              href="/pos"
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-full bg-white text-[#340807] font-semibold text-xs hover:bg-[#F7F5F2] transition"
            >
              <ShoppingCart className="h-4 w-4" />
              Buka Layar Kasir (POS)
            </Link>
          </div>
        </div>
      </div>

      {/* Top 8 Produk Terlaris */}
      <div className="bg-white dark:bg-[#191414] rounded-[20px] border border-black/[0.07] dark:border-white/[0.08] p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-2xl bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08] text-[#5C110F] dark:text-[#E8A59E] flex items-center justify-center">
              <TrendingUp className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-bold text-base text-[#1B1412] dark:text-[#F5EFE6]">Top 8 Produk Terlaris</h2>
              <p className="text-xs text-[#786D68] dark:text-[#A89A90]">Agregasi penjualan semua varian/ukuran (30 hari terakhir)</p>
            </div>
          </div>
          <Link
            href="/analytics"
            className="text-xs font-semibold text-[#5C110F] dark:text-[#E8A59E] hover:underline flex items-center gap-1"
          >
            Lihat Detail Analitik <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        {topProducts.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#786D68] dark:text-[#A89A90]">
            Belum ada data penjualan produk dalam rentang waktu ini.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {topProducts.map((prod, index) => {
              const rankColor =
                index === 0
                  ? "bg-[#5C110F] text-white font-bold"
                  : index === 1
                  ? "bg-[#181413] text-white font-bold"
                  : index === 2
                  ? "bg-[#786D68] text-white font-bold"
                  : "bg-black/[0.06] dark:bg-white/[0.08] text-[#786D68] dark:text-[#A89A90] font-semibold";

              return (
                <div
                  key={prod.name}
                  className="p-3.5 rounded-2xl bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08] hover:border-[#5C110F]/30 transition flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`h-6 w-6 rounded-lg flex items-center justify-center text-[11px] shrink-0 tabular-nums ${rankColor}`}>
                      #{index + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="font-semibold text-xs text-[#1B1412] dark:text-[#F5EFE6] truncate" title={prod.name}>
                        {prod.name}
                      </div>
                      <div className="text-[11px] text-[#786D68] dark:text-[#A89A90] font-medium tabular-nums">
                        {prod.qty} terjual
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-bold text-[#1B1412] dark:text-[#F5EFE6] tabular-nums">
                      {formatRupiah(prod.revenue)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Recent Orders List */}
      <div className="bg-white dark:bg-[#191414] rounded-[20px] border border-black/[0.07] dark:border-white/[0.08] p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-bold text-base text-[#1B1412] dark:text-[#F5EFE6]">Transaksi Terbaru</h2>
            <p className="text-xs text-[#786D68] dark:text-[#A89A90]">Riwayat transaksi kasir dan pesanan Pre-Order terakhir</p>
          </div>
          <Link
            href="/reports"
            className="text-xs font-semibold text-[#5C110F] dark:text-[#E8A59E] hover:underline flex items-center gap-1"
          >
            Semua Laporan <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F7F5F2] dark:bg-[#221B1A] text-[#786D68] dark:text-[#A89A90] font-semibold border-b border-black/[0.07] dark:border-white/[0.08]">
              <tr>
                <th className="py-3 px-4 rounded-tl-xl">No. Order</th>
                <th className="py-3 px-4">Waktu</th>
                <th className="py-3 px-4">Sumber</th>
                <th className="py-3 px-4">Event / Customer</th>
                <th className="py-3 px-4">Total</th>
                <th className="py-3 px-4">Status Bayar</th>
                <th className="py-3 px-4 text-right rounded-tr-xl">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.06] dark:divide-white/[0.07]">
              {recentOrders.map((order) => {
                const paymentBadge = getPaymentBadge(order.paymentStatus);
                return (
                  <tr key={order.id} className="hover:bg-[#F7F5F2]/60 dark:hover:bg-white/[0.03] transition">
                    <td className="py-3.5 px-4 font-semibold text-[#1B1412] dark:text-[#F5EFE6] tabular-nums">{order.orderNumber}</td>
                    <td className="py-3.5 px-4 text-[#786D68] dark:text-[#A89A90] tabular-nums">{formatDateTime(order.createdAt)}</td>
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
                    <td className="py-3.5 px-4 text-[#1B1412] dark:text-[#F5EFE6] font-medium">
                      {order.orderSource === "PO" ? order.customer?.name || "Customer" : order.event?.name || "Kasir Booth"}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-[#1B1412] dark:text-[#F5EFE6] tabular-nums">
                      {formatRupiah(order.totalAmount)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${paymentBadge.bg}`}>
                        {paymentBadge.label}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => setSelectedReceiptOrder(order)}
                        className="px-3 py-1 text-[11px] font-semibold rounded-full bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.07] dark:border-white/[0.08] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] text-[#1B1412] dark:text-[#F5EFE6] transition"
                      >
                        Struk
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Struk Modal */}
      {selectedReceiptOrder && (
        <ReceiptModal
          order={selectedReceiptOrder}
          onClose={() => setSelectedReceiptOrder(null)}
        />
      )}
    </div>
  );
}

