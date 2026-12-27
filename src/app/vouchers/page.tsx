"use client";

import { useEffect, useState } from "react";
import { formatRupiah, formatDate } from "@/lib/format";
import {
  TicketPercent,
  PlusCircle,
  Pencil,
  Trash2,
  X,
} from "lucide-react";

const DARK_OPTION_STYLE = { backgroundColor: "#2B0707", color: "#FBF7F4" };
const OXBLOOD_BG = {
  background:
    "radial-gradient(ellipse 90% 70% at 22% 12%, #5E1210 0%, #340908 48%, #210505 100%)",
};

function getLocalDateString(dateInput: Date | string | number): string {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

export default function VouchersPage() {
  const [vouchers, setVouchers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingVoucher, setEditingVoucher] = useState<any>(null);
  const [code, setCode] = useState("");
  const [type, setType] = useState<"percentage" | "nominal">("percentage");
  const [value, setValue] = useState<number>(10);
  const [minPurchase, setMinPurchase] = useState<number | "">("");
  const [maxDiscount, setMaxDiscount] = useState<number | "">("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [usageLimit, setUsageLimit] = useState<number | "">("");
  const [isActive, setIsActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadVouchers();
  }, []);

  const loadVouchers = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/vouchers", { cache: "no-store" });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        console.error(err?.error || "Gagal memuat data voucher");
        return;
      }
      const data = await res.json();
      if (Array.isArray(data)) setVouchers(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenNew = () => {
    setEditingVoucher(null);
    setCode("");
    setType("percentage");
    setValue(10);
    setMinPurchase("");
    setMaxDiscount("");
    const today = getLocalDateString(Date.now());
    const nextMonth = getLocalDateString(Date.now() + 30 * 86400000);
    setStartDate(today);
    setEndDate(nextMonth);
    setUsageLimit(50);
    setIsActive(true);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (v: any) => {
    setEditingVoucher(v);
    setCode(v.code);
    setType(v.type);
    setValue(v.value);
    setMinPurchase(v.minPurchase ?? "");
    setMaxDiscount(v.maxDiscount ?? "");
    setStartDate(getLocalDateString(v.startDate));
    setEndDate(getLocalDateString(v.endDate));
    setUsageLimit(v.usageLimit ?? "");
    setIsActive(v.isActive);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (startDate && endDate && endDate < startDate) {
      alert("Tanggal berakhir tidak boleh sebelum tanggal mulai.");
      return;
    }
    if (type === "percentage" && Number(value) > 100) {
      alert("Persentase diskon tidak boleh lebih dari 100%.");
      return;
    }

    setSubmitting(true);
    try {
      const method = editingVoucher ? "PUT" : "POST";
      const payload = {
        ...(editingVoucher && { id: editingVoucher.id }),
        code: code.trim().toUpperCase(),
        type,
        value: Number(value),
        minPurchase: minPurchase === "" ? null : Number(minPurchase),
        maxDiscount: maxDiscount === "" ? null : Number(maxDiscount),
        startDate,
        endDate,
        usageLimit: usageLimit === "" ? null : Number(usageLimit),
        isActive,
      };

      const res = await fetch("/api/vouchers", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error || "Gagal menyimpan voucher");
      }

      setIsModalOpen(false);
      loadVouchers();
    } catch (err: any) {
      alert(err?.message || "Gagal menyimpan voucher");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (v: any) => {
    try {
      const res = await fetch("/api/vouchers", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: v.id, isActive: !v.isActive }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        alert(err?.error || "Gagal mengubah status voucher");
        return;
      }
      loadVouchers();
    } catch (err) {
      console.error(err);
      alert("Gagal terhubung ke server saat mengubah status voucher");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus kode voucher ini?")) return;
    try {
      const res = await fetch(`/api/vouchers?id=${id}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        alert(err?.error || "Gagal menghapus voucher");
        return;
      }
      loadVouchers();
    } catch (err) {
      console.error(err);
      alert("Gagal terhubung ke server saat menghapus voucher");
    }
  };

  const now = new Date();
  const activeCount = vouchers.filter(
    (v) => v.isActive && now <= new Date(v.endDate)
  ).length;
  const totalUsed = vouchers.reduce(
    (sum, v) => sum + (Number(v.usedCount) || 0),
    0
  );

  return (
    <div
      className="-mx-4 -mt-6 -mb-20 px-4 pt-5 pb-28 sm:-mx-6 sm:px-6 md:-mx-8 md:-mt-7 md:-mb-8 md:px-7 md:pt-6 md:pb-10 min-h-[calc(100vh-56px)] text-[#FBF7F4] space-y-5"
      style={OXBLOOD_BG}
    >
      {/* Slim 1-row Toolbar */}
      <div className="flex items-center justify-between gap-3 border-b border-white/15 pb-3.5">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#FBF7F4] truncate">
            Kode Voucher
          </h1>
          <p className="text-[11px] sm:text-xs text-white/65 truncate mt-0.5">
            Kupon diskon untuk kasir booth dan pre-order WhatsApp
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenNew}
          className="shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] font-bold text-xs transition cursor-pointer"
        >
          <PlusCircle className="h-3.5 w-3.5" />
          <span>Voucher Baru</span>
        </button>
      </div>

      {/* Hairline Stat Strip */}
      <div className="grid grid-cols-3 divide-x divide-white/15 border-b border-white/15 pb-4">
        <div className="pr-3">
          <div className="text-[10px] sm:text-xs text-white/60 font-semibold uppercase tracking-wide">
            Total Voucher
          </div>
          <div className="text-lg sm:text-2xl font-black text-[#FBF7F4] tabular-nums mt-0.5">
            {vouchers.length}
          </div>
        </div>
        <div className="px-3">
          <div className="text-[10px] sm:text-xs text-white/60 font-semibold uppercase tracking-wide">
            Aktif
          </div>
          <div className="text-lg sm:text-2xl font-black text-emerald-300 tabular-nums mt-0.5">
            {activeCount}
          </div>
        </div>
        <div className="pl-3">
          <div className="text-[10px] sm:text-xs text-white/60 font-semibold uppercase tracking-wide">
            Total Dipakai
          </div>
          <div className="text-lg sm:text-2xl font-black text-amber-200 tabular-nums mt-0.5">
            {totalUsed}
          </div>
        </div>
      </div>

      {/* Vouchers Grid */}
      {loading ? (
        <div className="p-12 text-center text-xs text-white/55">
          Memuat data voucher...
        </div>
      ) : vouchers.length === 0 ? (
        <div className="p-12 text-center text-xs text-white/60 bg-[#1C0505]/45 rounded-xl border border-dashed border-white/20">
          Belum ada voucher aktif. Buat voucher diskon untuk memikat pelanggan
          booth!
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {vouchers.map((v) => {
            const isExpired = new Date() > new Date(v.endDate);
            const isLimitReached =
              v.usageLimit !== null && v.usedCount >= v.usageLimit;
            const isDimmed = !v.isActive || isExpired;

            return (
              <div
                key={v.id}
                className={`p-5 rounded-xl backdrop-blur-sm border flex flex-col justify-between transition ${
                  isDimmed
                    ? "bg-[#1C0505]/45 border-white/10"
                    : "bg-[#1C0505]/65 border-white/15"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 border ${
                          isDimmed
                            ? "bg-white/[0.06] text-white/55 border-white/10"
                            : "bg-amber-400/15 text-amber-200 border-amber-300/30"
                        }`}
                      >
                        <TicketPercent className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <span
                          className={`font-mono font-black text-base tracking-wider block truncate ${
                            isDimmed ? "text-white/75" : "text-[#FBF7F4]"
                          }`}
                        >
                          {v.code}
                        </span>
                        <div className="text-[10px] text-white/55 font-semibold uppercase tracking-wide">
                          {v.type === "percentage"
                            ? "Potongan Persen"
                            : "Potongan Nominal"}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(v)}
                        className="p-1.5 text-white/60 hover:text-white hover:bg-white/10 rounded-lg transition cursor-pointer"
                        title="Edit Voucher"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(v.id)}
                        className="p-1.5 text-white/60 hover:text-rose-200 hover:bg-rose-500/20 rounded-lg transition cursor-pointer"
                        title="Hapus Voucher"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Value display - crisp high-contrast even when expired/inactive */}
                  <div className="p-3 bg-white/[0.06] rounded-lg border border-white/10 flex items-baseline justify-between">
                    <span className="text-xs text-white/65 font-medium">
                      Diskon:
                    </span>
                    <span
                      className={`text-lg font-black tabular-nums ${
                        isExpired
                          ? "text-rose-200"
                          : !v.isActive
                          ? "text-white/75"
                          : "text-amber-200"
                      }`}
                    >
                      {v.type === "percentage"
                        ? `${v.value}% OFF`
                        : formatRupiah(v.value)}
                    </span>
                  </div>

                  {/* Rules summary */}
                  <div className="space-y-1.5 text-xs text-white/80">
                    {v.minPurchase !== null && v.minPurchase !== undefined && (
                      <div className="flex justify-between gap-2">
                        <span className="text-white/55">Min. Belanja:</span>
                        <span className="font-semibold tabular-nums">
                          {formatRupiah(v.minPurchase)}
                        </span>
                      </div>
                    )}
                    {v.maxDiscount !== null &&
                      v.maxDiscount !== undefined &&
                      v.type === "percentage" && (
                        <div className="flex justify-between gap-2">
                          <span className="text-white/55">Maks. Potongan:</span>
                          <span className="font-semibold tabular-nums">
                            {formatRupiah(v.maxDiscount)}
                          </span>
                        </div>
                      )}
                    <div className="flex justify-between gap-2">
                      <span className="text-white/55">Periode:</span>
                      <span className="font-semibold tabular-nums text-right">
                        {formatDate(v.startDate)} s/d {formatDate(v.endDate)}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-white/55">Kuota Terpakai:</span>
                      <span className="font-bold text-[#FBF7F4] tabular-nums">
                        {v.usedCount}{" "}
                        {v.usageLimit !== null && v.usageLimit !== undefined
                          ? `/ ${v.usageLimit} kali`
                          : "kali (tanpa batas)"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Toggle Active */}
                <div className="pt-3.5 mt-3.5 border-t border-white/10 flex items-center justify-between gap-2">
                  <div className="text-[11px] font-semibold">
                    {isExpired ? (
                      <span className="inline-flex items-center gap-1.5 text-rose-200">
                        <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
                        Kedaluwarsa
                      </span>
                    ) : isLimitReached ? (
                      <span className="inline-flex items-center gap-1.5 text-amber-200">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                        Kuota Habis
                      </span>
                    ) : v.isActive ? (
                      <span className="inline-flex items-center gap-1.5 text-emerald-200">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        Aktif Digunakan
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-white/60">
                        <span className="h-1.5 w-1.5 rounded-full bg-white/45" />
                        Dinonaktifkan
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleActive(v)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer border ${
                      v.isActive
                        ? "bg-rose-500/15 text-rose-100 border-rose-400/30 hover:bg-rose-500/25"
                        : "bg-emerald-500/15 text-emerald-100 border-emerald-400/30 hover:bg-emerald-500/25"
                    }`}
                  >
                    {v.isActive ? "Nonaktifkan" : "Aktifkan"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Tambah / Edit Voucher */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-[#3f0e0b] text-[#FBF7F4] rounded-xl max-w-md w-full max-h-[90vh] flex flex-col shadow-2xl border border-white/15 overflow-hidden">
            {/* Sticky Header */}
            <div className="px-5 py-4 flex items-center justify-between border-b border-white/15 bg-black/20 shrink-0">
              <h3 className="font-black text-base text-[#FBF7F4]">
                {editingVoucher
                  ? "Edit Voucher Promo"
                  : "Buat Kode Voucher Baru"}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              id="voucher-form"
              onSubmit={handleSubmit}
              className="p-5 space-y-3.5 overflow-y-auto flex-1"
            >
              <div>
                <label className="text-xs font-bold text-white/80 block mb-1.5">
                  Kode Voucher *
                </label>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="Contoh: BAZAAR10"
                  className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 border border-white/15 font-mono font-bold uppercase focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-bold text-white/80 block mb-1.5">
                    Tipe Diskon *
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as any)}
                    className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] border border-white/15 focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40 font-semibold"
                  >
                    <option value="percentage" style={DARK_OPTION_STYLE}>
                      Persentase (%)
                    </option>
                    <option value="nominal" style={DARK_OPTION_STYLE}>
                      Nominal (Rp)
                    </option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-white/80 block mb-1.5">
                    Nilai Diskon ({type === "percentage" ? "%" : "Rp"}) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    max={type === "percentage" ? 100 : undefined}
                    value={value}
                    onChange={(e) => setValue(Number(e.target.value))}
                    className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] border border-white/15 font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-bold text-white/80 block mb-1.5">
                    Minimal Pembelian (Rp)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={minPurchase}
                    onChange={(e) =>
                      setMinPurchase(
                        e.target.value === "" ? "" : Number(e.target.value)
                      )
                    }
                    placeholder="Opsional (0 = tanpa min)"
                    className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 border border-white/15 tabular-nums focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-white/80 block mb-1.5">
                    Maks. Cap Diskon (Rp)
                  </label>
                  <input
                    type="number"
                    min="0"
                    disabled={type !== "percentage"}
                    value={maxDiscount}
                    onChange={(e) =>
                      setMaxDiscount(
                        e.target.value === "" ? "" : Number(e.target.value)
                      )
                    }
                    placeholder="Khusus tipe persen"
                    className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 border border-white/15 disabled:opacity-45 tabular-nums focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-bold text-white/80 block mb-1.5">
                    Tanggal Mulai *
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] border border-white/15 [color-scheme:dark] focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-white/80 block mb-1.5">
                    Tanggal Berakhir *
                  </label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] border border-white/15 [color-scheme:dark] focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-white/80 block mb-1.5">
                  Batas Kuota Pemakaian
                </label>
                <input
                  type="number"
                  min="0"
                  value={usageLimit}
                  onChange={(e) =>
                    setUsageLimit(
                      e.target.value === "" ? "" : Number(e.target.value)
                    )
                  }
                  placeholder="Kosongkan jika kuota tidak terbatas"
                  className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 border border-white/15 tabular-nums focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40"
                />
              </div>
            </form>

            {/* Sticky Footer */}
            <div className="px-5 py-3.5 flex justify-end gap-2.5 border-t border-white/15 bg-black/20 shrink-0">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 text-xs font-bold rounded-lg border border-white/20 bg-white/[0.08] hover:bg-white/[0.15] text-[#FBF7F4] transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                form="voucher-form"
                disabled={submitting}
                className="px-4 py-2 text-xs font-bold rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] transition cursor-pointer disabled:opacity-50"
              >
                {submitting ? "Menyimpan..." : "Simpan Voucher"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
