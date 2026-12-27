"use client";

import { useEffect, useState } from "react";
import { formatRupiah } from "@/lib/format";
import {
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  AlertTriangle,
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
} from "recharts";

const DARK_OPTION_STYLE = { backgroundColor: "#2B0707", color: "#FBF7F4" };

const DARK_TOOLTIP_STYLE = {
  backgroundColor: "#2B0707",
  border: "1px solid rgba(255,255,255,0.18)",
  borderRadius: "10px",
  fontSize: "12px",
  color: "#FBF7F4",
};

const TICK_STYLE = { fontSize: 11, fill: "rgba(251,247,244,0.72)" };
const GRID_STROKE = "rgba(255,255,255,0.10)";
const LEGEND_STYLE = { fontSize: "12px", paddingTop: "8px", color: "#FBF7F4" };

export default function AnalyticsPage() {
  const currentYear = new Date().getFullYear();
  const [activeTab, setActiveTab] = useState<"daily" | "monthly">("daily");
  const [data, setData] = useState<any>(null);
  const [range, setRange] = useState("all");
  const [selectedYear, setSelectedYear] = useState<string>(String(currentYear));
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetchAnalytics();
  }, [range, selectedYear]);

  const fetchAnalytics = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/analytics?range=${range}&year=${selectedYear}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Gagal mengambil data analitik.");
      }
      const json = await res.json();
      setData(json);
    } catch (err: any) {
      console.error("Failed to load analytics:", err);
      setErrorMsg(err.message || "Gagal mengambil data analitik.");
    } finally {
      setLoading(false);
    }
  };

  const summary = data?.summary || {
    totalRevenue: 0,
    totalOrders: 0,
    avgOrderValue: 0,
    totalDiscount: 0,
    totalCost: 0,
    grossProfit: 0,
    profitMarginPct: 0,
    hasEstimatedCost: false,
    estimatedRevenue: 0,
    matchedRevenue: 0,
    avgHppRatioPct: 0,
  };

  const availableYears: number[] =
    Array.isArray(data?.availableYears) && data.availableYears.length > 0
      ? data.availableYears
      : [currentYear + 1, currentYear, currentYear - 1];

  const now = new Date();
  const monthYearFormatter = new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
  });
  const thisMonthLabel = monthYearFormatter.format(new Date(now.getFullYear(), now.getMonth(), 1));
  const lastMonthLabel = monthYearFormatter.format(new Date(now.getFullYear(), now.getMonth() - 1, 1));

  const monthlySummary = data?.monthlySummary || {
    selectedYear: Number(selectedYear),
    annualTotalRevenue: 0,
    annualTotalOrders: 0,
    averageMonthlyRevenue: 0,
    bestMonthName: "-",
    bestMonthRevenue: 0,
  };

  const monthlyRevenue = data?.monthlyRevenue || [];
  const PIE_FALLBACK = ["#38BDF8", "#34D399", "#F5C6C0", "#FBBF24", "#A78BFA"];

  const truncateLabel = (val: string) =>
    val && val.length > 12 ? `${val.slice(0, 11)}…` : val;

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
        <h1 className="font-bold text-lg sm:text-xl text-[#FBF7F4] tracking-tight whitespace-nowrap">
          Analitik &amp; Omzet
        </h1>

        {activeTab === "daily" ? (
          <select
            value={range}
            onChange={(e) => setRange(e.target.value)}
            aria-label="Rentang waktu analitik"
            className="text-xs font-semibold bg-white/[0.08] text-[#FBF7F4] border border-white/20 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-white/25 cursor-pointer w-full sm:w-auto"
          >
            <option value="all" style={DARK_OPTION_STYLE}>Semua Waktu (All Time)</option>
            <option value={String(currentYear)} style={DARK_OPTION_STYLE}>
              Sepanjang Tahun {currentYear}
            </option>
            <option value="this_month" style={DARK_OPTION_STYLE}>
              Bulan Ini ({thisMonthLabel})
            </option>
            <option value="last_month" style={DARK_OPTION_STYLE}>
              Bulan Lalu ({lastMonthLabel})
            </option>
            <option value="90" style={DARK_OPTION_STYLE}>90 Hari Terakhir</option>
            <option value="30" style={DARK_OPTION_STYLE}>30 Hari Terakhir</option>
            <option value="7" style={DARK_OPTION_STYLE}>7 Hari Terakhir</option>
          </select>
        ) : (
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            aria-label="Pilih tahun rekap"
            className="text-xs font-semibold bg-white/[0.08] text-[#FBF7F4] border border-white/20 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-white/25 cursor-pointer w-full sm:w-auto"
          >
            {availableYears.map((yr) => (
              <option key={yr} value={String(yr)} style={DARK_OPTION_STYLE}>
                Tahun {yr}{yr === currentYear ? " (Aktif)" : ""}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Error Banner */}
      {errorMsg && (
        <div className="px-4 py-3 rounded-xl bg-rose-500/20 border border-rose-400/30 text-xs text-rose-100 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-rose-300 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Editorial Underline Tabs */}
      <div className="grid grid-cols-2 sm:flex sm:w-fit items-center gap-4 sm:gap-6 border-b border-white/15">
        <button
          type="button"
          onClick={() => setActiveTab("daily")}
          className={`pb-2.5 text-xs border-b-2 transition flex items-center justify-center whitespace-nowrap cursor-pointer ${
            activeTab === "daily"
              ? "border-white text-white font-bold"
              : "border-transparent text-white/60 hover:text-white font-medium"
          }`}
        >
          Harian &amp; Produk
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("monthly")}
          className={`pb-2.5 text-xs border-b-2 transition flex items-center justify-center whitespace-nowrap cursor-pointer ${
            activeTab === "monthly"
              ? "border-white text-white font-bold"
              : "border-transparent text-white/60 hover:text-white font-medium"
          }`}
        >
          Rekap Bulanan
        </button>
      </div>

      {loading ? (
        <div className="py-16 text-center text-white/65 text-xs">
          Memuat visual analytics &amp; omzet...
        </div>
      ) : activeTab === "daily" ? (
        <div className="space-y-5">
          {/* Unified Hairline Stat Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-3 py-3 border-b border-white/15 lg:divide-x lg:divide-white/10">
            <div className="min-w-0">
              <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider">
                Total Omzet
              </div>
              <div className="text-base sm:text-lg font-bold text-[#FFFFFF] mt-0.5 tabular-nums truncate">
                {formatRupiah(summary.totalRevenue)}
              </div>
              <div className="text-[11px] text-emerald-300 font-semibold mt-0.5 inline-flex items-center gap-1 tabular-nums">
                <TrendingUp className="h-3 w-3 shrink-0" />
                <span>
                  Laba: {formatRupiah(summary.grossProfit)} ({summary.profitMarginPct ?? 0}%)
                </span>
              </div>
              {summary.hasEstimatedCost && (
                <div className="text-[10px] text-white/50 mt-0.5">
                  *est. HPP data lama tanpa rincian item
                </div>
              )}
            </div>

            <div className="min-w-0 lg:pl-4">
              <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider">
                Transaksi
              </div>
              <div className="text-base sm:text-lg font-bold text-[#FBF7F4] mt-0.5 tabular-nums truncate">
                {summary.totalOrders}{" "}
                <span className="text-xs font-normal text-white/55">order</span>
              </div>
            </div>

            <div className="min-w-0 lg:pl-4">
              <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider">
                Rata-rata Order
              </div>
              <div className="text-base sm:text-lg font-bold text-[#FBF7F4] mt-0.5 tabular-nums truncate">
                {formatRupiah(summary.avgOrderValue)}
              </div>
            </div>

            <div className="min-w-0 lg:pl-4">
              <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider">
                Total Diskon
              </div>
              <div className="text-base sm:text-lg font-bold text-[#F5C6C0] mt-0.5 tabular-nums truncate">
                {formatRupiah(summary.totalDiscount)}
              </div>
            </div>
          </div>

          {/* 1. Line Chart Tren Omzet Harian */}
          <div className="bg-[#1C0505]/65 backdrop-blur-sm rounded-xl border border-white/15 p-5">
            <h2 className="font-bold text-sm sm:text-base text-[#FBF7F4] mb-0.5">
              1. Tren Omzet Harian
            </h2>
            <p className="text-xs text-white/55 mb-4">
              Pergerakan omzet harian (WIB) Direct Kasir vs Pre-Order
            </p>

            <div className="h-72 w-full">
              {data?.revenueTrend && data.revenueTrend.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.revenueTrend}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={GRID_STROKE} />
                    <XAxis dataKey="date" tick={TICK_STYLE} tickLine={false} stroke={GRID_STROKE} />
                    <YAxis
                      tick={TICK_STYLE}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(val) => `Rp${(val / 1000).toFixed(0)}k`}
                    />
                    <Tooltip
                      formatter={(val: any) => formatRupiah(Number(val))}
                      contentStyle={DARK_TOOLTIP_STYLE}
                      itemStyle={{ color: "#FBF7F4" }}
                      labelStyle={{ color: "#F5C6C0", fontWeight: 700 }}
                    />
                    <Legend wrapperStyle={LEGEND_STYLE} />
                    <Line
                      type="monotone"
                      dataKey="total"
                      name="Total Omzet"
                      stroke="#FFFFFF"
                      strokeWidth={2.5}
                      dot={{ r: 3, fill: "#FFFFFF" }}
                      activeDot={{ r: 5 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="direct"
                      name="Direct Kasir"
                      stroke="#34D399"
                      strokeWidth={2}
                      strokeDasharray="3 3"
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="po"
                      name="Pre-Order (PO)"
                      stroke="#F5C6C0"
                      strokeWidth={2}
                      strokeDasharray="3 3"
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-white/55">
                  Belum ada data transaksi pada rentang waktu ini.
                </div>
              )}
            </div>
          </div>

          {/* 2 & 3: Source Donut & Event Comparison */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="bg-[#1C0505]/65 backdrop-blur-sm rounded-xl border border-white/15 p-5 flex flex-col justify-between">
              <div>
                <h2 className="font-bold text-sm sm:text-base text-[#FBF7F4] mb-0.5">
                  2. Porsi Sumber Penjualan
                </h2>
                <p className="text-xs text-white/55 mb-4">Pre-Order vs Direct Booth</p>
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
                        innerRadius={58}
                        outerRadius={82}
                        paddingAngle={4}
                      >
                        {data.sourceComparison.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val: any) => formatRupiah(Number(val))}
                        contentStyle={DARK_TOOLTIP_STYLE}
                        itemStyle={{ color: "#FBF7F4" }}
                        labelStyle={{ color: "#F5C6C0", fontWeight: 700 }}
                      />
                      <Legend wrapperStyle={LEGEND_STYLE} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-xs text-white/55">Belum ada transaksi tercatat.</div>
                )}
              </div>
            </div>

            <div className="lg:col-span-2 bg-[#1C0505]/65 backdrop-blur-sm rounded-xl border border-white/15 p-5">
              <h2 className="font-bold text-sm sm:text-base text-[#FBF7F4] mb-0.5">
                3. Perbandingan Omzet Antar Event Bazaar
              </h2>
              <p className="text-xs text-white/55 mb-4">
                Omzet, Modal (HPP), Laba, dan Margin per event
              </p>

              <div className="h-64">
                {data?.eventComparison && data.eventComparison.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.eventComparison}
                      layout="vertical"
                      margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={GRID_STROKE} />
                      <XAxis
                        type="number"
                        tick={TICK_STYLE}
                        tickLine={false}
                        stroke={GRID_STROKE}
                        tickFormatter={(val) =>
                          val >= 1000000
                            ? `${(val / 1000000).toFixed(val % 1000000 === 0 ? 0 : 1)}jt`
                            : `${(val / 1000).toFixed(0)}k`
                        }
                      />
                      <YAxis
                        dataKey="name"
                        type="category"
                        width={116}
                        tickFormatter={(v: string) => (v.length > 16 ? `${v.slice(0, 15)}…` : v)}
                        tick={{ fontSize: 10, fill: "rgba(251,247,244,0.8)" }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: "rgba(255,255,255,0.06)" }}
                        content={({ active, payload }) => {
                          if (!active || !payload || !payload.length) return null;
                          const ev = payload[0].payload;
                          return (
                            <div
                              className="rounded-lg border border-white/20 px-3 py-2.5 text-xs shadow-lg space-y-1"
                              style={{ backgroundColor: "#2B0707", color: "#FBF7F4" }}
                            >
                              <div className="font-bold text-[#FBF7F4]">
                                {ev.name}
                                {ev.hasEstimatedCost && (
                                  <span className="ml-1 text-[10px] font-normal text-white/60">
                                    *est.
                                  </span>
                                )}
                              </div>
                              <div className="flex justify-between gap-4 tabular-nums">
                                <span className="text-white/65">Omzet</span>
                                <span className="font-semibold text-white">
                                  {formatRupiah(ev.revenue ?? 0)}
                                </span>
                              </div>
                              <div className="flex justify-between gap-4 tabular-nums">
                                <span className="text-white/65">Modal (HPP)</span>
                                <span className="font-medium text-[#F5C6C0]">
                                  {formatRupiah(ev.cost ?? 0)}
                                </span>
                              </div>
                              <div className="flex justify-between gap-4 border-t border-white/15 pt-1 tabular-nums">
                                <span className="text-emerald-300 font-semibold">Laba</span>
                                <span className="font-bold text-emerald-300">
                                  {formatRupiah(ev.profit ?? 0)} ({ev.marginPct ?? 0}%)
                                </span>
                              </div>
                            </div>
                          );
                        }}
                      />
                      <Bar dataKey="revenue" name="Total Omzet" fill="#F5C6C0" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-white/55">
                    Belum ada data event tercatat.
                  </div>
                )}
              </div>

              {data?.eventComparison && data.eventComparison.length > 0 && (
                <div className="mt-4 overflow-x-auto rounded-lg border border-white/10">
                  <table className="w-full text-left text-xs min-w-[520px]">
                    <thead className="bg-black/25 text-white/65 font-semibold border-b border-white/10">
                      <tr>
                        <th className="py-2.5 px-3">Event / Kegiatan</th>
                        <th className="py-2.5 px-3 text-right">Order</th>
                        <th className="py-2.5 px-3 text-right">Omzet</th>
                        <th className="py-2.5 px-3 text-right">Modal (HPP)</th>
                        <th className="py-2.5 px-3 text-right">Laba</th>
                        <th className="py-2.5 px-3 text-right">Margin</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10 tabular-nums">
                      {data.eventComparison.map((ev: any) => (
                        <tr key={ev.name} className="hover:bg-white/[0.03] transition">
                          <td className="py-2.5 px-3 font-semibold text-[#FBF7F4]">
                            {ev.name}
                            {ev.hasEstimatedCost && (
                              <span
                                className="ml-1 text-[10px] font-normal text-white/50"
                                title="Mengandung estimasi HPP untuk item/order tanpa rincian varian"
                              >
                                *est.
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right text-white/70">{ev.orders}</td>
                          <td className="py-2.5 px-3 text-right font-semibold text-[#FFFFFF]">
                            {formatRupiah(ev.revenue ?? 0)}
                          </td>
                          <td className="py-2.5 px-3 text-right text-[#F5C6C0]">
                            {formatRupiah(ev.cost ?? 0)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-semibold text-emerald-300">
                            {formatRupiah(ev.profit ?? 0)}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <span className="inline-block px-2 py-0.5 rounded-md bg-white/10 text-[#FBF7F4] font-semibold text-[11px]">
                              {ev.marginPct ?? 0}%
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* 4 & 5: Top Products & Payment Methods */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 bg-[#1C0505]/65 backdrop-blur-sm rounded-xl border border-white/15 p-5">
              <h2 className="font-bold text-sm sm:text-base text-[#FBF7F4] mb-0.5">
                4. Top 8 Produk Terlaris
              </h2>
              <p className="text-xs text-white/55 mb-4">
                Volume penjualan tertinggi dalam rentang waktu ini
              </p>

              <div className="h-64">
                {data?.topProducts && data.topProducts.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.topProducts} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={GRID_STROKE} />
                      <XAxis type="number" tick={TICK_STYLE} tickLine={false} stroke={GRID_STROKE} />
                      <YAxis
                        dataKey="name"
                        type="category"
                        width={130}
                        tick={{ fontSize: 10, fill: "rgba(251,247,244,0.8)" }}
                        tickLine={false}
                        stroke={GRID_STROKE}
                      />
                      <Tooltip
                        cursor={{ fill: "rgba(255,255,255,0.06)" }}
                        formatter={(val: any) => `${val} porsi / cup`}
                        contentStyle={DARK_TOOLTIP_STYLE}
                        itemStyle={{ color: "#FBF7F4" }}
                        labelStyle={{ color: "#F5C6C0", fontWeight: 700 }}
                      />
                      <Bar dataKey="qty" name="Qty Terjual" fill="#F5C6C0" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-white/55">
                    Belum ada produk yang terjual.
                  </div>
                )}
              </div>
            </div>

            <div className="bg-[#1C0505]/65 backdrop-blur-sm rounded-xl border border-white/15 p-5 flex flex-col justify-between">
              <div>
                <h2 className="font-bold text-sm sm:text-base text-[#FBF7F4] mb-0.5">
                  5. Metode Pembayaran
                </h2>
                <p className="text-xs text-white/55 mb-4">Distribusi QRIS, Tunai, Transfer &amp; lainnya</p>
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
                        outerRadius={82}
                      >
                        {data.paymentDistribution.map((entry: any, index: number) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={entry.color || PIE_FALLBACK[index % PIE_FALLBACK.length]}
                            stroke="none"
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val: any) => formatRupiah(Number(val))}
                        contentStyle={DARK_TOOLTIP_STYLE}
                        itemStyle={{ color: "#FBF7F4" }}
                        labelStyle={{ color: "#F5C6C0", fontWeight: 700 }}
                      />
                      <Legend wrapperStyle={LEGEND_STYLE} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-xs text-white/55">Belum ada data pembayaran.</div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* TAB 2: REKAPITULASI OMZET BULANAN */
        <div className="space-y-5">
          {/* Unified Hairline Stat Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-3 py-3 border-b border-white/15 lg:divide-x lg:divide-white/10">
            <div className="min-w-0">
              <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider">
                Omzet Tahun {selectedYear}
              </div>
              <div className="text-base sm:text-lg font-bold text-[#FFFFFF] mt-0.5 tabular-nums truncate">
                {formatRupiah(monthlySummary.annualTotalRevenue)}
              </div>
            </div>

            <div className="min-w-0 lg:pl-4">
              <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider">
                Rata-rata / Bulan
              </div>
              <div className="text-base sm:text-lg font-bold text-[#FBF7F4] mt-0.5 tabular-nums truncate">
                {formatRupiah(monthlySummary.averageMonthlyRevenue)}
              </div>
            </div>

            <div className="min-w-0 lg:pl-4">
              <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider">
                Bulan Tertinggi
              </div>
              <div className="text-base sm:text-lg font-bold text-[#F5C6C0] mt-0.5 truncate">
                {monthlySummary.bestMonthName}
              </div>
              <div className="text-[10px] text-white/55 tabular-nums">
                {formatRupiah(monthlySummary.bestMonthRevenue)}
              </div>
            </div>

            <div className="min-w-0 lg:pl-4">
              <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider">
                Total Order
              </div>
              <div className="text-base sm:text-lg font-bold text-emerald-300 mt-0.5 tabular-nums truncate">
                {monthlySummary.annualTotalOrders}{" "}
                <span className="text-xs font-normal text-white/55">order</span>
              </div>
            </div>
          </div>

          {/* Monthly Bar Chart */}
          <div className="bg-[#1C0505]/65 backdrop-blur-sm rounded-xl border border-white/15 p-5 space-y-4">
            <div>
              <h2 className="font-bold text-sm sm:text-base text-[#FBF7F4]">
                Grafik Omzet Bulanan ({selectedYear})
              </h2>
              <p className="text-xs text-white/55">
                Perbandingan omzet, kasir booth, dan pre-order per bulan (sudah dipotong diskon)
              </p>
            </div>

            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyRevenue}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={GRID_STROKE} />
                  <XAxis dataKey="monthShort" tick={TICK_STYLE} tickLine={false} stroke={GRID_STROKE} />
                  <YAxis
                    tick={TICK_STYLE}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(val) => `Rp${(val / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(255,255,255,0.06)" }}
                    formatter={(val: any) => formatRupiah(Number(val))}
                    contentStyle={DARK_TOOLTIP_STYLE}
                    itemStyle={{ color: "#FBF7F4" }}
                    labelStyle={{ color: "#F5C6C0", fontWeight: 700 }}
                  />
                  <Legend wrapperStyle={LEGEND_STYLE} />
                  <Bar dataKey="netRevenue" name="Omzet" fill="#FFFFFF" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="directRevenue" name="Kasir Booth" fill="#34D399" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="poRevenue" name="Pre-Order (PO)" fill="#F5C6C0" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Monthly Summary Table */}
          <div className="bg-[#1C0505]/65 backdrop-blur-sm rounded-xl border border-white/15 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/10 bg-black/20">
              <h2 className="font-bold text-sm text-[#FBF7F4]">
                Rincian Omzet Bulanan {selectedYear}
              </h2>
              <p className="text-[11px] text-white/55 mt-0.5">
                Nilai Direct, PO, dan Omzet sudah dipotong diskon.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[720px]">
                <thead className="bg-black/20 text-white/65 font-semibold border-b border-white/10">
                  <tr>
                    <th className="py-3 px-4 whitespace-nowrap">Bulan</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Order</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Direct</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">PO</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Diskon</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Omzet</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Avg Ticket</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">MoM</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 tabular-nums">
                  {monthlyRevenue.map((m: any) => {
                    const isPositive = m.momGrowth > 0;
                    const isNegative = m.momGrowth < 0;

                    return (
                      <tr key={m.monthIndex} className="hover:bg-white/[0.03] transition">
                        <td className="py-3 px-4 font-bold text-[#FBF7F4] whitespace-nowrap">{m.monthName}</td>
                        <td className="py-3 px-3 text-right text-white/70 whitespace-nowrap">{m.ordersCount}</td>
                        <td className="py-3 px-3 text-right text-emerald-300/90 whitespace-nowrap">
                          {formatRupiah(m.directRevenue)}
                        </td>
                        <td className="py-3 px-3 text-right text-[#F5C6C0] whitespace-nowrap">
                          {formatRupiah(m.poRevenue)}
                        </td>
                        <td className="py-3 px-3 text-right text-rose-300 whitespace-nowrap">
                          {m.discount > 0 ? `-${formatRupiah(m.discount)}` : "Rp 0"}
                        </td>
                        <td className="py-3 px-3 text-right font-bold text-[#FFFFFF] whitespace-nowrap">
                          {formatRupiah(m.netRevenue)}
                        </td>
                        <td className="py-3 px-3 text-right text-white/70 whitespace-nowrap">
                          {formatRupiah(m.avgTicket)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {m.ordersCount === 0 ? (
                            <span className="text-white/35">-</span>
                          ) : m.monthIndex === 0 ? (
                            <span className="text-white/50 text-[10px]">Awal</span>
                          ) : isPositive ? (
                            <span className="inline-flex items-center gap-0.5 text-emerald-200 bg-emerald-500/20 px-2 py-0.5 rounded-md font-semibold text-[11px]">
                              <ArrowUpRight className="h-3 w-3" />+{m.momGrowth}%
                            </span>
                          ) : isNegative ? (
                            <span className="inline-flex items-center gap-0.5 text-rose-200 bg-rose-500/20 px-2 py-0.5 rounded-md font-semibold text-[11px]">
                              <ArrowDownRight className="h-3 w-3" />
                              {m.momGrowth}%
                            </span>
                          ) : (
                            <span className="text-white/55 text-[11px]">0%</span>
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
