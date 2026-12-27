"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatRupiah, formatDateTime, formatDate } from "@/lib/format";
import {
  ShoppingCart,
  AlertTriangle,
  PlusCircle,
  Calendar,
  MapPin,
  ChevronRight,
  Boxes,
  Printer,
} from "lucide-react";
import ReceiptModal from "@/components/ReceiptModal";

const CACHE_TTL_MS = 30_000;

function getWibDateKey(dateInput: Date | string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(dateInput));
}

function getOxbloodStatusBadge(status: string) {
  switch (status?.toLowerCase()) {
    case "selesai":
      return { label: "Selesai", cls: "bg-emerald-500/20 text-emerald-200 border-emerald-400/30" };
    case "siap diambil":
      return { label: "Siap", cls: "bg-sky-500/20 text-sky-200 border-sky-400/30" };
    case "diproses":
      return { label: "Diracik", cls: "bg-amber-500/20 text-amber-200 border-amber-400/30" };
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

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [ongoingEvent, setOngoingEvent] = useState<any>(null);
  const [upcomingEvent, setUpcomingEvent] = useState<any>(null);
  const [todayRevenue, setTodayRevenue] = useState(0);
  const [todayOrdersCount, setTodayOrdersCount] = useState(0);
  const [pendingPO, setPendingPO] = useState<any[]>([]);
  const [pendingPoCount, setPendingPoCount] = useState(0);
  const [lowStockProducts, setLowStockProducts] = useState<any[]>([]);
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [topProducts, setTopProducts] = useState<any[]>([]);
  const [selectedReceiptOrder, setSelectedReceiptOrder] = useState<any>(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    // 1. Read session cache only if fresh (< 30s TTL)
    try {
      const cached = sessionStorage.getItem("dashboard_cache");
      if (cached) {
        const d = JSON.parse(cached);
        if (d.cachedAt && Date.now() - d.cachedAt < CACHE_TTL_MS) {
          if (d.ongoingEvent !== undefined) setOngoingEvent(d.ongoingEvent);
          if (d.upcomingEvent !== undefined) setUpcomingEvent(d.upcomingEvent);
          if (d.todayRevenue !== undefined) setTodayRevenue(d.todayRevenue);
          if (d.todayOrdersCount !== undefined) setTodayOrdersCount(d.todayOrdersCount);
          if (d.pendingPO) setPendingPO(d.pendingPO);
          if (d.pendingPoCount !== undefined) setPendingPoCount(d.pendingPoCount);
          if (d.recentOrders) setRecentOrders(d.recentOrders);
          if (d.lowStockProducts) setLowStockProducts(d.lowStockProducts);
          if (d.topProducts) setTopProducts(d.topProducts);
          setLoading(false);
        }
      }
    } catch {}

    // 2. Fetch fresh data in background with no-store
    try {
      const [evRes, ordRes, stockRes, anRes] = await Promise.all([
        fetch("/api/events", { cache: "no-store" }),
        fetch("/api/orders?sort=desc", { cache: "no-store" }),
        fetch("/api/stock", { cache: "no-store" }),
        fetch("/api/analytics?range=30", { cache: "no-store" }),
      ]);

      const [evData, ordData, stockData] = await Promise.all([
        evRes.ok ? evRes.json() : [],
        ordRes.ok ? ordRes.json() : [],
        stockRes.ok ? stockRes.json() : ({} as any),
      ]);

      let currentOngoing = null;
      let currentUpcoming = null;
      if (Array.isArray(evData)) {
        currentOngoing = evData.find((e: any) => e.status === "ongoing") || null;
        currentUpcoming = evData.find((e: any) => e.status === "upcoming") || null;
        setOngoingEvent(currentOngoing);
        setUpcomingEvent(currentUpcoming);
      }

      let rev = 0;
      let count = 0;
      let unfulfilledPO: any[] = [];
      let recent: any[] = [];
      if (Array.isArray(ordData)) {
        const todayWibKey = getWibDateKey(new Date());
        const activeOrders = ordData.filter((o: any) => !o.isVoided);

        const todayOrders = activeOrders.filter(
          (o: any) => getWibDateKey(o.createdAt) === todayWibKey
        );

        rev = todayOrders.reduce((sum: number, o: any) => sum + (Number(o.totalAmount) || 0), 0);
        count = todayOrders.length;
        setTodayRevenue(rev);
        setTodayOrdersCount(count);

        unfulfilledPO = activeOrders
          .filter(
            (o: any) => o.orderSource === "PO" && o.status !== "selesai" && o.status !== "dibatalkan"
          )
          .sort((a: any, b: any) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

        recent = activeOrders.slice(0, 6);
        setPendingPoCount(unfulfilledPO.length);
        setPendingPO(unfulfilledPO.slice(0, 5));
        setRecentOrders(recent);
      }

      let lowStock: any[] = [];
      if (Array.isArray(stockData?.lowStockProducts)) {
        lowStock = stockData.lowStockProducts;
        setLowStockProducts(lowStock);
      }

      let topProds: any[] = [];
      if (anRes.ok) {
        const anData = await anRes.json();
        if (Array.isArray(anData?.topProducts)) {
          topProds = anData.topProducts.slice(0, 8);
          setTopProducts(topProds);
        }
      }

      sessionStorage.setItem(
        "dashboard_cache",
        JSON.stringify({
          cachedAt: Date.now(),
          ongoingEvent: currentOngoing,
          upcomingEvent: currentUpcoming,
          todayRevenue: rev,
          todayOrdersCount: count,
          pendingPO: unfulfilledPO.slice(0, 5),
          pendingPoCount: unfulfilledPO.length,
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
    <div
      className="-mx-4 -mt-6 -mb-20 px-4 pt-5 pb-28 sm:-mx-6 sm:px-6 md:-mx-8 md:-mt-7 md:-mb-8 md:px-7 md:pt-6 md:pb-10 min-h-[calc(100vh-56px)] text-[#FBF7F4] space-y-5"
      style={{
        background:
          "radial-gradient(ellipse 90% 70% at 22% 12%, #5E1210 0%, #340908 48%, #210505 100%)",
      }}
    >
      {/* Slim 1-Row Editorial Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/15 pb-3.5">
        <div className="flex items-center gap-2.5">
          <h1 className="font-bold text-lg sm:text-xl text-[#FBF7F4] tracking-tight">
            Ringkasan Booth
          </h1>
          {ongoingEvent && (
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/30 text-[10px] font-semibold text-emerald-200 whitespace-nowrap">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {ongoingEvent.name}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Link
            href="/stock"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-[#FBF7F4] text-xs font-semibold transition whitespace-nowrap"
          >
            <Boxes className="h-3.5 w-3.5 text-[#F5C6C0]" />
            <span className="hidden sm:inline">Stok</span>
          </Link>
          <Link
            href="/po"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-[#FBF7F4] text-xs font-semibold transition whitespace-nowrap"
          >
            <PlusCircle className="h-3.5 w-3.5 text-[#F5C6C0]" />
            <span>PO Baru</span>
          </Link>
          <Link
            href="/pos"
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-[#F5EDE8] active:scale-95 text-[#4C0908] font-bold text-xs transition whitespace-nowrap"
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            <span>Kasir POS</span>
          </Link>
        </div>
      </div>

      {/* Unified Hairline Stat Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-3 py-3 border-b border-white/15 lg:divide-x lg:divide-white/10">
        <div className="min-w-0">
          <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider">
            Omzet Hari Ini
          </div>
          <div className="text-base sm:text-lg font-bold text-[#FFFFFF] mt-0.5 tabular-nums truncate">
            {formatRupiah(todayRevenue)}
          </div>
        </div>

        <div className="min-w-0 lg:pl-4">
          <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider">
            Transaksi Hari Ini
          </div>
          <div className="text-base sm:text-lg font-bold text-[#FBF7F4] mt-0.5 tabular-nums truncate">
            {todayOrdersCount}{" "}
            <span className="text-xs font-normal text-white/55">order</span>
          </div>
        </div>

        <div className="min-w-0 lg:pl-4">
          <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider">
            PO Belum Diambil
          </div>
          <div className="text-base sm:text-lg font-bold text-[#F5C6C0] mt-0.5 tabular-nums truncate">
            {pendingPoCount}{" "}
            <span className="text-xs font-normal text-white/55">pesanan</span>
          </div>
        </div>

        <div className="min-w-0 lg:pl-4">
          <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider">
            Stok Menipis
          </div>
          <div
            className={`text-base sm:text-lg font-bold mt-0.5 tabular-nums truncate ${
              lowStockProducts.length > 0 ? "text-amber-300" : "text-emerald-300"
            }`}
          >
            {lowStockProducts.length}{" "}
            <span className="text-xs font-normal text-white/55">menu</span>
          </div>
          <div className="text-[10px] text-white/50">Berdasarkan stok minimum / resep</div>
        </div>
      </div>

      {/* Compact Event Context Line */}
      {ongoingEvent ? (
        <div className="bg-[#1C0505]/65 backdrop-blur-sm border border-white/15 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-bold text-[#FBF7F4]">{ongoingEvent.name}</span>
            <span className="inline-flex items-center gap-1 text-white/65">
              <MapPin className="h-3 w-3 text-[#F5C6C0] shrink-0" />
              {ongoingEvent.location}
            </span>
            <span className="text-white/55 tabular-nums">
              {formatDate(ongoingEvent.startDate)} – {formatDate(ongoingEvent.endDate)}
            </span>
          </div>
          <Link
            href="/events"
            className="text-xs font-semibold text-[#F5C6C0] hover:text-white inline-flex items-center gap-1 shrink-0"
          >
            Detail Event <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : upcomingEvent ? (
        <div className="bg-[#1C0505]/55 border border-dashed border-white/20 rounded-xl px-4 py-3 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-white/70 min-w-0">
            <Calendar className="h-4 w-4 text-[#F5C6C0] shrink-0" />
            <span className="truncate">
              Event berikutnya: <strong className="text-[#FBF7F4]">{upcomingEvent.name}</strong> (
              {formatDate(upcomingEvent.startDate)})
            </span>
          </div>
          <Link
            href="/events"
            className="text-xs font-semibold text-[#F5C6C0] hover:text-white shrink-0"
          >
            Kelola
          </Link>
        </div>
      ) : null}

      {/* Main Grid: Active POs & Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Pending POs */}
        <div className="lg:col-span-2 bg-[#1C0505]/65 backdrop-blur-sm rounded-xl border border-white/15 overflow-hidden">
          <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
            <h2 className="font-bold text-sm text-[#FBF7F4]">
              PO Aktif ({pendingPoCount})
            </h2>
            <Link
              href="/po"
              className="text-xs font-semibold text-[#F5C6C0] hover:text-white inline-flex items-center gap-0.5"
            >
              Semua PO <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading && pendingPO.length === 0 ? (
            <div className="py-10 text-center text-xs text-white/55">Memuat...</div>
          ) : pendingPO.length === 0 ? (
            <div className="py-10 text-center text-xs text-white/55">
              Tidak ada antrean PO aktif saat ini.
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {pendingPO.map((order) => {
                const statusBadge = getOxbloodStatusBadge(order.status);
                const paymentBadge = getOxbloodPaymentBadge(order.paymentStatus);
                const phone = order.customer?.phoneNumber?.trim();

                return (
                  <div
                    key={order.id}
                    className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-white/[0.02] transition"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono font-bold text-xs text-[#FBF7F4] tabular-nums">
                          {order.orderNumber}
                        </span>
                        <span
                          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md border ${statusBadge.cls}`}
                        >
                          {statusBadge.label}
                        </span>
                        <span
                          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md border ${paymentBadge.cls}`}
                        >
                          {paymentBadge.label}
                        </span>
                      </div>
                      <div className="text-[11px] text-white/65 mt-0.5 truncate">
                        <strong className="text-[#FBF7F4]">
                          {order.customer?.name || "Customer"}
                        </strong>
                        {phone ? ` (${phone})` : ""}
                        {order.pickupDate ? ` • ${formatDate(order.pickupDate)}` : ""}
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                      <span className="text-sm font-bold text-[#FFFFFF] tabular-nums">
                        {formatRupiah(order.totalAmount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedReceiptOrder(order)}
                        className="p-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] text-white/85 transition cursor-pointer"
                        title="Invoice / WA"
                      >
                        <Printer className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Low Stock Alert List */}
        <div className="bg-[#1C0505]/65 backdrop-blur-sm rounded-xl border border-white/15 overflow-hidden">
          <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
            <h3 className="font-bold text-sm text-[#FBF7F4] flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 text-amber-300" />
              Stok Menipis
            </h3>
            <Link
              href="/stock"
              className="text-xs font-semibold text-[#F5C6C0] hover:text-white"
            >
              Kelola
            </Link>
          </div>

          {lowStockProducts.length === 0 ? (
            <div className="py-10 px-4 text-center text-xs text-white/55">
              Semua kesiapan produk aman.
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {lowStockProducts.slice(0, 6).map((p) => (
                <div
                  key={p.id}
                  className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-[#FBF7F4] truncate">{p.name}</div>
                    <div className="text-[10px] text-white/55 truncate">{p.category?.name}</div>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <span className="font-bold text-amber-300">
                      {p.maxProducible ?? p.stock}
                    </span>{" "}
                    <span className="text-[10px] text-white/55">porsi</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Top 8 Products */}
      <div className="bg-[#1C0505]/65 backdrop-blur-sm rounded-xl border border-white/15 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-sm text-[#FBF7F4]">Top 8 Produk (30 Hari)</h2>
          <Link
            href="/analytics"
            className="text-xs font-semibold text-[#F5C6C0] hover:text-white inline-flex items-center gap-0.5"
          >
            Analitik <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {topProducts.length === 0 ? (
          <div className="py-6 text-center text-xs text-white/55">
            Belum ada data penjualan produk.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {topProducts.map((prod, idx) => (
              <div
                key={prod.name}
                className="px-3 py-2.5 rounded-lg bg-black/20 border border-white/10 flex items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`h-6 w-6 rounded-md flex items-center justify-center text-[10px] font-bold shrink-0 tabular-nums ${
                      idx === 0
                        ? "bg-white text-[#4C0908]"
                        : "bg-white/10 text-white/80"
                    }`}
                  >
                    #{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="font-semibold text-[#FBF7F4] truncate">{prod.name}</div>
                    <div className="text-[10px] text-white/55 tabular-nums">{prod.qty} terjual</div>
                  </div>
                </div>
                <span className="font-bold text-[#F5C6C0] tabular-nums shrink-0 text-[11px]">
                  {formatRupiah(prod.revenue)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Orders */}
      <div className="bg-[#1C0505]/65 backdrop-blur-sm rounded-xl border border-white/15 overflow-hidden">
        <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
          <h2 className="font-bold text-sm text-[#FBF7F4]">Transaksi Terbaru</h2>
          <Link
            href="/reports"
            className="text-xs font-semibold text-[#F5C6C0] hover:text-white inline-flex items-center gap-0.5"
          >
            Semua Laporan <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <div className="py-10 text-center text-xs text-white/55">Belum ada transaksi.</div>
        ) : (
          <div className="divide-y divide-white/10">
            {recentOrders.map((order) => {
              const paymentBadge = getOxbloodPaymentBadge(order.paymentStatus);
              return (
                <div
                  key={order.id}
                  className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs hover:bg-white/[0.02] transition"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono font-bold text-[#FBF7F4] tabular-nums">
                        {order.orderNumber}
                      </span>
                      <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-md bg-white/10 text-white/80">
                        {order.orderSource}
                      </span>
                      <span className="text-[11px] text-white/55 tabular-nums">
                        {formatDateTime(order.createdAt)}
                      </span>
                    </div>
                    <div className="text-[11px] text-white/65 truncate mt-0.5">
                      {order.orderSource === "PO"
                        ? order.customer?.name || "Customer"
                        : order.event?.name || "Kasir Booth"}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${paymentBadge.cls}`}
                    >
                      {paymentBadge.label}
                    </span>
                    <span className="font-bold text-[#FFFFFF] tabular-nums w-24 text-right">
                      {formatRupiah(order.totalAmount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedReceiptOrder(order)}
                      className="p-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] text-white/85 transition cursor-pointer"
                      title="Lihat Struk"
                    >
                      <Printer className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Receipt Modal */}
      {selectedReceiptOrder && (
        <ReceiptModal
          order={selectedReceiptOrder}
          onClose={() => setSelectedReceiptOrder(null)}
        />
      )}
    </div>
  );
}
