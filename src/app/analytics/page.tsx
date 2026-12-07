"use client";

import { useEffect, useState } from "react";
import { formatRupiah } from "@/lib/format";
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  ShoppingCart,
  Percent,
  Calendar,
  BarChart3,
  PieChart as PieIcon,
  Award,
  Layers,
  CalendarDays,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  Sparkles,
} from "lucide-react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
} from "recharts";

export default function AnalyticsPage() {
  const [activeTab, setActiveTab] = useState<"daily" | "monthly">("daily");
  const [data, setData] = useState<any>(null);
  const [range, setRange] = useState("all");
  const [selectedYear, setSelectedYear] = useState<string>("2026");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, [range, selectedYear]);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/analytics?range=${range}&year=${selectedYear}`);
      const json = await res.json();
      setData(json);
    } catch (err) {
      console.error("Failed to load analytics:", err);
    } finally {
      setLoading(false);
    }
  };

  const summary = data?.summary || {
    totalRevenue: 0,
    totalOrders: 0,
    avgOrderValue: 0,
    totalDiscount: 0,
    grossProfit: 0,
  };

  const monthlySummary = data?.monthlySummary || {
    selectedYear: Number(selectedYear),
    annualTotalRevenue: 0,
    annualTotalOrders: 0,
    averageMonthlyRevenue: 0,
    bestMonthName: "-",
    bestMonthRevenue: 0,
  };

  const monthlyRevenue = data?.monthlyRevenue || [];

  const COLORS = ["#5C110F", "#181413", "#15803d", "#9a3412", "#786D68", "#340807"];

  return (
    <div className="space-y-6">
      {/* Header & Main Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1B1412] dark:text-[#F5EFE6] tracking-tight">Visual Analytics &amp; Omzet</h1>
          <p className="text-xs text-[#786D68] dark:text-[#A89A90] mt-0.5">
            Analisis data tren omzet harian &amp; bulanan, perbandingan event bazaar, dan performa produk
          </p>
        </div>

        {activeTab === "daily" ? (
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#786D68] dark:text-[#A89A90] font-semibold">Rentang Waktu:</span>
            <select
              value={range}
              onChange={(e) => setRange(e.target.value)}
              className="text-xs font-semibold bg-white dark:bg-[#191414] text-[#1B1412] dark:text-[#F5EFE6] border border-black/[0.08] dark:border-white/[0.1] rounded-full px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
            >
              <option value="all">Semua Waktu (All Time)</option>
              <option value="2026">Sepanjang Tahun 2026</option>
              <option value="this_month">Bulan Ini (November 2026)</option>
              <option value="last_month">Bulan Lalu (Oktober 2026)</option>
              <option value="90">90 Hari Terakhir</option>
              <option value="30">30 Hari Terakhir</option>
              <option value="7">7 Hari Terakhir</option>
            </select>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#786D68] dark:text-[#A89A90] font-semibold">Pilih Tahun:</span>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="text-xs font-semibold bg-white dark:bg-[#191414] text-[#1B1412] dark:text-[#F5EFE6] border border-black/[0.08] dark:border-white/[0.1] rounded-full px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
            >
              <option value="2026">Tahun 2026 (Aktif)</option>
              <option value="2025">Tahun 2025</option>
              <option value="2024">Tahun 2024</option>
            </select>
          </div>
        )}
      </div>

      {/* Tabs Switcher */}
      <div className="flex flex-wrap gap-1 p-1 bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08] rounded-full w-fit">
        <button
          onClick={() => setActiveTab("daily")}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-full transition cursor-pointer ${
            activeTab === "daily"
              ? "bg-[#181413] dark:bg-[#5C110F] text-white"
              : "text-[#786D68] dark:text-[#A89A90] hover:text-[#1B1412] dark:hover:text-[#F5EFE6]"
          }`}
        >
          <BarChart3 className="h-4 w-4" />
          <span>Performa Harian &amp; Produk</span>
        </button>

        <button
          onClick={() => setActiveTab("monthly")}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-full transition cursor-pointer ${
            activeTab === "monthly"
              ? "bg-[#181413] dark:bg-[#5C110F] text-white"
              : "text-[#786D68] dark:text-[#A89A90] hover:text-[#1B1412] dark:hover:text-[#F5EFE6]"
          }`}
        >
          <CalendarDays className="h-4 w-4" />
          <span>Rekapitulasi Omzet Bulanan (Tahun {selectedYear})</span>
        </button>
      </div>

      {loading ? (
        <div className="p-16 text-center text-[#786D68] text-sm">
          Memuat visual analytics &amp; omzet...
        </div>
      ) : activeTab === "daily" ? (
        <>
          {/* 4 Bento KPI Cards Harian */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-[20px] bg-[#340807] text-white flex items-center justify-between shadow-xs">
              <div>
                <span className="text-[11px] font-semibold text-white/70 uppercase tracking-wider">
                  Total Omzet
                </span>
                <div className="text-2xl font-bold text-white mt-1.5 tabular-nums">
                  {formatRupiah(summary.totalRevenue)}
                </div>
                <div className="text-xs text-emerald-300 font-semibold mt-1 flex items-center gap-1 tabular-nums">
                  <TrendingUp className="h-3.5 w-3.5" />
                  Laba: {formatRupiah(summary.grossProfit)}
                </div>
              </div>
              <div className="h-11 w-11 rounded-2xl bg-white/10 text-white flex items-center justify-center shrink-0">
                <DollarSign className="h-5 w-5" />
              </div>
            </div>

            <div className="p-5 rounded-[20px] bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-[#786D68] dark:text-[#A89A90] uppercase tracking-wider">
                  Total Transaksi
                </span>
                <div className="text-2xl font-bold text-[#1B1412] dark:text-[#F5EFE6] mt-1.5 tabular-nums">
                  {summary.totalOrders} <span className="text-xs font-medium text-[#786D68] dark:text-[#A89A90]">order</span>
                </div>
                <div className="text-xs text-[#786D68] dark:text-[#A89A90] mt-1">PO dan Kasir Direct</div>
              </div>
              <div className="h-11 w-11 rounded-2xl bg-white dark:bg-[#191414] border border-black/[0.06] dark:border-white/[0.08] text-[#5C110F] dark:text-[#E8A59E] flex items-center justify-center shrink-0">
                <ShoppingCart className="h-5 w-5" />
              </div>
            </div>

            <div className="p-5 rounded-[20px] bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-[#786D68] dark:text-[#A89A90] uppercase tracking-wider">
                  Rata-rata Order
                </span>
                <div className="text-2xl font-bold text-[#1B1412] dark:text-[#F5EFE6] mt-1.5 tabular-nums">
                  {formatRupiah(summary.avgOrderValue)}
                </div>
                <div className="text-xs text-[#786D68] dark:text-[#A89A90] mt-1">Average ticket transaksi</div>
              </div>
              <div className="h-11 w-11 rounded-2xl bg-white dark:bg-[#191414] border border-black/[0.06] dark:border-white/[0.08] text-[#5C110F] dark:text-[#E8A59E] flex items-center justify-center shrink-0">
                <Percent className="h-5 w-5" />
              </div>
            </div>

            <div className="p-5 rounded-[20px] bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-[#786D68] dark:text-[#A89A90] uppercase tracking-wider">
                  Total Diskon Promo
                </span>
                <div className="text-2xl font-bold text-rose-700 dark:text-rose-400 mt-1.5 tabular-nums">
                  {formatRupiah(summary.totalDiscount)}
                </div>
                <div className="text-xs text-[#786D68] dark:text-[#A89A90] mt-1">Potongan voucher &amp; manual</div>
              </div>
              <div className="h-11 w-11 rounded-2xl bg-rose-500/10 text-rose-700 dark:text-rose-400 flex items-center justify-center shrink-0">
                <Award className="h-5 w-5" />
              </div>
            </div>
          </div>

          {/* Section 1: Line Chart Tren Omzet Harian */}
          <div className="bg-white dark:bg-[#191414] rounded-[20px] border border-black/[0.07] dark:border-white/[0.08] p-5">
            <h2 className="font-bold text-base text-[#1B1412] dark:text-[#F5EFE6] mb-1">1. Tren Omzet Harian (Direct Kasir vs Pre-Order)</h2>
            <p className="text-xs text-[#786D68] dark:text-[#A89A90] mb-4">
              Visualisasi pergerakan pemasukan harian dan kontribusi dari booth kasir vs pesanan PO
            </p>

            <div className="h-72 w-full">
              {data?.revenueTrend && data.revenueTrend.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.revenueTrend}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ece7e1" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} tickLine={false} />
                    <YAxis
                      tick={{ fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(val) => `Rp${(val / 1000).toFixed(0)}k`}
                    />
                    <Tooltip
                      formatter={(val: any) => formatRupiah(Number(val))}
                      contentStyle={{
                        borderRadius: "14px",
                        fontSize: "12px",
                        border: "1px solid rgba(27,20,18,0.1)",
                        boxShadow: "0 4px 12px rgb(0 0 0 / 0.06)",
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }} />
                    <Line
                      type="monotone"
                      dataKey="total"
                      name="Total Omzet"
                      stroke="#5C110F"
                      strokeWidth={3}
                      dot={{ r: 4 }}
                      activeDot={{ r: 6 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="direct"
                      name="Direct Kasir"
                      stroke="#15803d"
                      strokeWidth={2}
                      strokeDasharray="3 3"
                    />
                    <Line
                      type="monotone"
                      dataKey="po"
                      name="Pre-Order (PO)"
                      stroke="#181413"
                      strokeWidth={2}
                      strokeDasharray="3 3"
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-[#786D68]">
                  Belum ada data transaksi pada rentang waktu ini.
                </div>
              )}
            </div>
          </div>

          {/* Section 2: Donut Chart PO vs Direct & Bar Chart Antar Event */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white dark:bg-[#191414] rounded-[20px] border border-black/[0.07] dark:border-white/[0.08] p-5 flex flex-col justify-between">
              <div>
                <h2 className="font-bold text-base text-[#1B1412] dark:text-[#F5EFE6] mb-1">2. Porsi Sumber Penjualan</h2>
                <p className="text-xs text-[#786D68] dark:text-[#A89A90] mb-4">Perbandingan omzet Pre-Order vs Direct Booth</p>
              </div>

              <div className="h-64 flex items-center justify-center">
                {data?.sourceComparison && data.sourceComparison.some((s: any) => s.revenue > 0) ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.sourceComparison}
                        dataKey="revenue"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={85}
                        paddingAngle={4}
                      >
                        {data.sourceComparison.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val: any) => formatRupiah(Number(val))}
                        contentStyle={{
                          borderRadius: "14px",
                          fontSize: "12px",
                          border: "1px solid rgba(27,20,18,0.1)",
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-xs text-[#786D68]">Belum ada transaksi tercatat.</div>
                )}
              </div>
            </div>

            <div className="lg:col-span-2 bg-white dark:bg-[#191414] rounded-[20px] border border-black/[0.07] dark:border-white/[0.08] p-5">
              <h2 className="font-bold text-base text-[#1B1412] dark:text-[#F5EFE6] mb-1">3. Perbandingan Omzet Antar Event Bazaar</h2>
              <p className="text-xs text-[#786D68] dark:text-[#A89A90] mb-4">
                Total pemasukan yang diraih di masing-masing event/bazaar
              </p>

              <div className="h-64">
                {data?.eventComparison && data.eventComparison.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.eventComparison}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ece7e1" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} tickLine={false} />
                      <YAxis
                        tick={{ fontSize: 11 }}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(val) => `Rp${(val / 1000).toFixed(0)}k`}
                      />
                      <Tooltip
                        formatter={(val: any) => formatRupiah(Number(val))}
                        contentStyle={{
                          borderRadius: "14px",
                          fontSize: "12px",
                          border: "1px solid rgba(27,20,18,0.1)",
                        }}
                      />
                      <Bar dataKey="revenue" name="Total Omzet" fill="#5C110F" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-[#786D68]">
                    Belum ada data event tercatat.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Section 4 & 5: Top Products & Payment Methods */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white dark:bg-[#191414] rounded-[20px] border border-black/[0.07] dark:border-white/[0.08] p-5">
              <h2 className="font-bold text-base text-[#1B1412] dark:text-[#F5EFE6] mb-1">4. Top 8 Produk Terlaris</h2>
              <p className="text-xs text-[#786D68] dark:text-[#A89A90] mb-4">
                Katalog produk dengan volume penjualan tertinggi dalam rentang waktu ini
              </p>

              <div className="h-64">
                {data?.topProducts && data.topProducts.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.topProducts} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#ece7e1" />
                      <XAxis type="number" tick={{ fontSize: 11 }} tickLine={false} />
                      <YAxis
                        dataKey="name"
                        type="category"
                        width={130}
                        tick={{ fontSize: 10 }}
                        tickLine={false}
                      />
                      <Tooltip
                        formatter={(val: any) => `${val} porsi / cup`}
                        contentStyle={{
                          borderRadius: "14px",
                          fontSize: "12px",
                          border: "1px solid rgba(27,20,18,0.1)",
                        }}
                      />
                      <Bar dataKey="qty" name="Qty Terjual" fill="#340807" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-[#786D68]">
                    Belum ada produk yang terjual.
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white dark:bg-[#191414] rounded-[20px] border border-black/[0.07] dark:border-white/[0.08] p-5 flex flex-col justify-between">
              <div>
                <h2 className="font-bold text-base text-[#1B1412] dark:text-[#F5EFE6] mb-1">5. Metode Pembayaran</h2>
                <p className="text-xs text-[#786D68] dark:text-[#A89A90] mb-4">Distribusi nominal transaksi QRIS, Tunai, dan Transfer</p>
              </div>

              <div className="h-64 flex items-center justify-center">
                {data?.paymentDistribution && data.paymentDistribution.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.paymentDistribution}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={85}
                      >
                        {data.paymentDistribution.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={entry.color || COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val: any) => formatRupiah(Number(val))}
                        contentStyle={{
                          borderRadius: "14px",
                          fontSize: "12px",
                          border: "1px solid rgba(27,20,18,0.1)",
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-xs text-[#786D68]">Belum ada data pembayaran.</div>
                )}
              </div>
            </div>
          </div>
        </>
      ) : (
        /* ========================================================================= */
        /* TAB 2: ANALISIS & REKAPITULASI OMZET BULANAN (TAHUNAN) */
        /* ========================================================================= */
        <div className="space-y-6">
          {/* 4 Bento KPI Cards Tahunan / Bulanan */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-[20px] bg-[#340807] text-white shadow-xs">
              <span className="text-[11px] font-semibold text-white/70 uppercase tracking-wider">
                Total Omzet Tahun {selectedYear}
              </span>
              <div className="text-2xl font-bold text-white mt-1.5 tabular-nums">
                {formatRupiah(monthlySummary.annualTotalRevenue)}
              </div>
              <div className="text-[11px] text-white/65 mt-1">Akumulasi omzet bersih 12 bulan</div>
            </div>

            <div className="p-5 rounded-[20px] bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08]">
              <span className="text-[11px] font-semibold text-[#786D68] dark:text-[#A89A90] uppercase tracking-wider">
                Rata-rata Omzet / Bulan
              </span>
              <div className="text-2xl font-bold text-[#1B1412] dark:text-[#F5EFE6] mt-1.5 tabular-nums">
                {formatRupiah(monthlySummary.averageMonthlyRevenue)}
              </div>
              <div className="text-[11px] text-[#786D68] dark:text-[#A89A90] mt-1">Rata-rata bulan aktif</div>
            </div>

            <div className="p-5 rounded-[20px] bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08]">
              <span className="text-[11px] font-semibold text-[#786D68] dark:text-[#A89A90] uppercase tracking-wider">
                Bulan Omzet Tertinggi
              </span>
              <div className="text-2xl font-bold text-[#5C110F] dark:text-[#E8A59E] mt-1.5">
                {monthlySummary.bestMonthName}
              </div>
              <div className="text-[11px] text-[#786D68] dark:text-[#A89A90] mt-1 tabular-nums">
                {formatRupiah(monthlySummary.bestMonthRevenue)}
              </div>
            </div>

            <div className="p-5 rounded-[20px] bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08]">
              <span className="text-[11px] font-semibold text-[#786D68] dark:text-[#A89A90] uppercase tracking-wider">
                Total Transaksi Tahun {selectedYear}
              </span>
              <div className="text-2xl font-bold text-[#1B1412] dark:text-[#F5EFE6] mt-1.5 tabular-nums">
                {monthlySummary.annualTotalOrders} <span className="text-xs font-medium text-[#786D68] dark:text-[#A89A90]">order</span>
              </div>
              <div className="text-[11px] text-[#786D68] dark:text-[#A89A90] mt-1">Total pesanan berhasil</div>
            </div>
          </div>

          {/* Monthly Revenue Bar Chart (12 Bulan) */}
          <div className="bg-white dark:bg-[#191414] rounded-[20px] border border-black/[0.07] dark:border-white/[0.08] p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-bold text-base text-[#1B1412] dark:text-[#F5EFE6]">
                  Grafik Pertumbuhan Omzet Bulanan (Januari – Desember {selectedYear})
                </h2>
                <p className="text-xs text-[#786D68] dark:text-[#A89A90]">
                  Perbandingan omzet kotor, potongan diskon voucher, dan omzet bersih per bulan
                </p>
              </div>
              <span className="text-xs font-semibold text-[#5C110F] dark:text-[#E8A59E] bg-[#5C110F]/[0.08] px-3 py-1 rounded-full border border-[#5C110F]/20 w-fit">
                Tahun {selectedYear}
              </span>
            </div>

            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyRevenue}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ece7e1" />
                  <XAxis dataKey="monthShort" tick={{ fontSize: 11 }} tickLine={false} />
                  <YAxis
                    tick={{ fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(val) => `Rp${(val / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    formatter={(val: any) => formatRupiah(Number(val))}
                    contentStyle={{
                      borderRadius: "14px",
                      fontSize: "12px",
                      border: "1px solid rgba(27,20,18,0.1)",
                      boxShadow: "0 4px 12px rgb(0 0 0 / 0.06)",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }} />
                  <Bar
                    dataKey="netRevenue"
                    name="Omzet Bersih"
                    fill="#5C110F"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="directRevenue"
                    name="Kasir Booth"
                    fill="#181413"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="poRevenue"
                    name="Pre-Order (PO)"
                    fill="#786D68"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Monthly Summary Table (12 Bulan Lengkap) */}
          <div className="bg-white dark:bg-[#191414] rounded-[20px] border border-black/[0.07] dark:border-white/[0.08] overflow-hidden">
            <div className="px-6 py-4 border-b border-black/[0.07] dark:border-white/[0.08] flex justify-between items-center bg-[#F7F5F2]/70 dark:bg-[#221B1A]">
              <div>
                <h2 className="font-bold text-sm text-[#1B1412] dark:text-[#F5EFE6]">
                  Tabel Rincian Rekapitulasi Omzet Bulanan {selectedYear}
                </h2>
                <p className="text-xs text-[#786D68] dark:text-[#A89A90]">
                  Audit lengkap performa per bulan beserta pertumbuhan MoM (Month-over-Month)
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F7F5F2] dark:bg-[#221B1A] text-[#786D68] dark:text-[#A89A90] font-semibold border-b border-black/[0.07] dark:border-white/[0.08]">
                  <tr>
                    <th className="py-3.5 px-4">Bulan</th>
                    <th className="py-3.5 px-4">Total Order</th>
                    <th className="py-3.5 px-4">Direct Booth</th>
                    <th className="py-3.5 px-4">Pre-Order (PO)</th>
                    <th className="py-3.5 px-4">Total Diskon</th>
                    <th className="py-3.5 px-4">Omzet Bersih</th>
                    <th className="py-3.5 px-4">Rata-rata Order</th>
                    <th className="py-3.5 px-4 text-right">Pertumbuhan (MoM)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.06] dark:divide-white/[0.07]">
                  {monthlyRevenue.map((m: any) => {
                    const isPositive = m.momGrowth > 0;
                    const isNegative = m.momGrowth < 0;

                    return (
                      <tr key={m.monthIndex} className="hover:bg-[#F7F5F2]/60 dark:hover:bg-white/[0.03] transition">
                        <td className="py-3.5 px-4 font-bold text-[#1B1412] dark:text-[#F5EFE6]">
                          {m.monthName}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-[#786D68] dark:text-[#A89A90] tabular-nums">
                          {m.ordersCount} transaksi
                        </td>
                        <td className="py-3.5 px-4 text-[#786D68] dark:text-[#A89A90] tabular-nums">
                          {formatRupiah(m.directRevenue)}
                        </td>
                        <td className="py-3.5 px-4 text-[#786D68] dark:text-[#A89A90] tabular-nums">
                          {formatRupiah(m.poRevenue)}
                        </td>
                        <td className="py-3.5 px-4 text-rose-700 dark:text-rose-400 tabular-nums">
                          {m.discount > 0 ? `-${formatRupiah(m.discount)}` : "Rp 0"}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-[#1B1412] dark:text-[#F5EFE6] tabular-nums">
                          {formatRupiah(m.netRevenue)}
                        </td>
                        <td className="py-3.5 px-4 text-[#786D68] dark:text-[#A89A90] tabular-nums">
                          {formatRupiah(m.avgTicket)}
                        </td>
                        <td className="py-3.5 px-4 text-right tabular-nums">
                          {m.ordersCount === 0 ? (
                            <span className="text-[#786D68]/50">-</span>
                          ) : m.monthIndex === 0 ? (
                            <span className="text-[#786D68] text-[10px]">Awal Tahun</span>
                          ) : isPositive ? (
                            <span className="inline-flex items-center gap-0.5 text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full font-semibold text-[11px]">
                              <ArrowUpRight className="h-3 w-3" />
                              +{m.momGrowth}%
                            </span>
                          ) : isNegative ? (
                            <span className="inline-flex items-center gap-0.5 text-rose-700 dark:text-rose-400 bg-rose-500/10 px-2.5 py-0.5 rounded-full font-semibold text-[11px]">
                              <ArrowDownRight className="h-3 w-3" />
                              {m.momGrowth}%
                            </span>
                          ) : (
                            <span className="text-[#786D68] font-medium text-[11px]">0%</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
