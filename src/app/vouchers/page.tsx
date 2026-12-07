"use client";

import { useEffect, useState } from "react";
import { formatRupiah, formatDate } from "@/lib/format";
import {
  TicketPercent,
  PlusCircle,
  Pencil,
  Trash2,
  Calendar,
  X,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  Percent,
} from "lucide-react";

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
      const res = await fetch("/api/vouchers");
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
    const today = new Date().toISOString().slice(0, 10);
    const nextMonth = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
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
    setStartDate(new Date(v.startDate).toISOString().slice(0, 10));
    setEndDate(new Date(v.endDate).toISOString().slice(0, 10));
    setUsageLimit(v.usageLimit ?? "");
    setIsActive(v.isActive);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const url = "/api/vouchers";
      const method = editingVoucher ? "PUT" : "POST";
      const payload = {
        ...(editingVoucher && { id: editingVoucher.id }),
        code: code.trim().toUpperCase(),
        type,
        value: Number(value),
        minPurchase: minPurchase ? Number(minPurchase) : null,
        maxDiscount: maxDiscount ? Number(maxDiscount) : null,
        startDate: new Date(startDate).toISOString(),
        endDate: new Date(endDate).toISOString(),
        usageLimit: usageLimit ? Number(usageLimit) : null,
        isActive,
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Gagal menyimpan voucher");
      }

      setIsModalOpen(false);
      loadVouchers();
    } catch (err: any) {
      alert(err.message);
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
      if (res.ok) loadVouchers();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus kode voucher ini?")) return;
    try {
      const res = await fetch(`/api/vouchers?id=${id}`, { method: "DELETE" });
      if (res.ok) loadVouchers();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#181413] dark:text-[#F5F2EE] tracking-tight">Voucher & Diskon Promo</h1>
          <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
            Atur kupon promo untuk transaksi kasir booth atau pre-order WhatsApp
          </p>
        </div>

        <button
          onClick={handleOpenNew}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5C110F] hover:bg-[#751714] text-white font-bold text-xs shadow-sm transition cursor-pointer"
        >
          <PlusCircle className="h-4 w-4" />
          Buat Voucher Baru
        </button>
      </div>

      {/* Vouchers Grid */}
      {loading ? (
        <div className="p-12 text-center text-xs text-stone-500 dark:text-stone-400">Memuat data voucher...</div>
      ) : vouchers.length === 0 ? (
        <div className="p-12 text-center text-xs text-stone-500 dark:text-stone-400 bg-[#F7F5F2] dark:bg-[#221B1A] rounded-[20px] border border-dashed border-black/[0.1] dark:border-white/[0.1]">
          Belum ada voucher aktif. Buat voucher diskon untuk memikat pelanggan booth!
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {vouchers.map((v) => {
            const isExpired = new Date() > new Date(v.endDate);
            const isLimitReached = v.usageLimit && v.usedCount >= v.usageLimit;

            return (
              <div
                key={v.id}
                className={`p-5 rounded-[20px] bg-white dark:bg-[#191414] border flex flex-col justify-between hover:shadow-md transition ${
                  !v.isActive || isExpired
                    ? "border-black/[0.06] dark:border-white/[0.06] opacity-60 bg-[#F7F5F2]/60 dark:bg-[#221B1A]/60"
                    : "border-black/[0.07] dark:border-white/[0.08]"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="h-9 w-9 rounded-xl bg-[#5C110F]/10 dark:bg-[#5C110F]/25 text-[#5C110F] dark:text-[#F09A97] flex items-center justify-center font-bold">
                        <TicketPercent className="h-5 w-5" />
                      </div>
                      <div>
                        <span className="font-mono font-black text-base text-[#181413] dark:text-[#F5F2EE] tracking-wider">
                          {v.code}
                        </span>
                        <div className="text-[10px] text-stone-500 dark:text-stone-400 font-semibold uppercase tracking-wide">
                          {v.type === "percentage" ? "Potongan Persen" : "Potongan Nominal"}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenEdit(v)}
                        className="p-1.5 text-stone-400 hover:text-[#181413] dark:hover:text-white hover:bg-[#F7F5F2] dark:hover:bg-white/[0.06] rounded-lg transition cursor-pointer"
                        title="Edit Voucher"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(v.id)}
                        className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-500/10 rounded-lg transition cursor-pointer"
                        title="Hapus Voucher"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Value display */}
                  <div className="p-3 bg-[#F7F5F2] dark:bg-[#221B1A] rounded-xl border border-black/[0.05] dark:border-white/[0.06] flex items-baseline justify-between">
                    <span className="text-xs text-stone-600 dark:text-stone-400 font-medium">Diskon:</span>
                    <span className="text-lg font-black text-[#5C110F] dark:text-[#F09A97] tabular-nums">
                      {v.type === "percentage" ? `${v.value}% OFF` : formatRupiah(v.value)}
                    </span>
                  </div>

                  {/* Rules summary */}
                  <div className="space-y-1.5 text-xs text-stone-600 dark:text-stone-300">
                    {v.minPurchase && (
                      <div className="flex justify-between">
                        <span className="text-stone-500 dark:text-stone-400">Min. Belanja:</span>
                        <span className="font-semibold tabular-nums">{formatRupiah(v.minPurchase)}</span>
                      </div>
                    )}
                    {v.maxDiscount && v.type === "percentage" && (
                      <div className="flex justify-between">
                        <span className="text-stone-500 dark:text-stone-400">Maks. Potongan:</span>
                        <span className="font-semibold tabular-nums">{formatRupiah(v.maxDiscount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-stone-500 dark:text-stone-400">Periode:</span>
                      <span className="font-semibold tabular-nums">
                        {formatDate(v.startDate)} s/d {formatDate(v.endDate)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-stone-500 dark:text-stone-400">Kuota Terpakai:</span>
                      <span className="font-bold text-[#181413] dark:text-[#F5F2EE] tabular-nums">
                        {v.usedCount} {v.usageLimit ? `/ ${v.usageLimit} kali` : "kali (tanpa batas)"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Toggle Active Button */}
                <div className="pt-4 mt-3 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between">
                  <div className="text-[11px] font-semibold">
                    {isExpired ? (
                      <span className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                        Kedaluwarsa
                      </span>
                    ) : isLimitReached ? (
                      <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                        Kuota Habis
                      </span>
                    ) : v.isActive ? (
                      <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        Aktif Digunakan
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-stone-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-stone-400" />
                        Dinonaktifkan
                      </span>
                    )}
                  </div>

                  <button
                    onClick={() => handleToggleActive(v)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      v.isActive
                        ? "bg-rose-500/10 text-rose-700 dark:text-rose-400 hover:bg-rose-500/15"
                        : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/15"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-[#191414] rounded-[24px] max-w-md w-full p-6 shadow-2xl border border-black/[0.08] dark:border-white/[0.1] space-y-4">
            <div className="flex items-center justify-between border-b border-black/[0.07] dark:border-white/[0.08] pb-3">
              <h3 className="font-bold text-base text-[#181413] dark:text-[#F5F2EE]">
                {editingVoucher ? "Edit Voucher Promo" : "Buat Kode Voucher Baru"}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-white hover:bg-[#F7F5F2] dark:hover:bg-white/[0.06] transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">Kode Voucher *</label>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="Contoh: BAZAAR10"
                  className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-[#221B1A] text-[#181413] dark:text-[#F5F2EE] placeholder:text-stone-400 border border-black/[0.12] dark:border-white/[0.12] font-mono font-bold uppercase focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">Tipe Diskon *</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as any)}
                    className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-[#221B1A] text-[#181413] dark:text-[#F5F2EE] border border-black/[0.12] dark:border-white/[0.12] focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                  >
                    <option value="percentage">Persentase (%)</option>
                    <option value="nominal">Nominal (Rp)</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">
                    Nilai Diskon ({type === "percentage" ? "%" : "Rp"}) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={value || ""}
                    onChange={(e) => setValue(Number(e.target.value))}
                    className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-[#221B1A] text-[#181413] dark:text-[#F5F2EE] border border-black/[0.12] dark:border-white/[0.12] font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">Minimal Pembelian (Rp)</label>
                  <input
                    type="number"
                    min="0"
                    value={minPurchase}
                    onChange={(e) => setMinPurchase(e.target.value === "" ? "" : Number(e.target.value))}
                    placeholder="Opsional (0 = tanpa min)"
                    className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-[#221B1A] text-[#181413] dark:text-[#F5F2EE] placeholder:text-stone-400 border border-black/[0.12] dark:border-white/[0.12] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">Maks. Cap Diskon (Rp)</label>
                  <input
                    type="number"
                    min="0"
                    disabled={type !== "percentage"}
                    value={maxDiscount}
                    onChange={(e) => setMaxDiscount(e.target.value === "" ? "" : Number(e.target.value))}
                    placeholder="Khusus tipe persen"
                    className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-[#221B1A] text-[#181413] dark:text-[#F5F2EE] placeholder:text-stone-400 border border-black/[0.12] dark:border-white/[0.12] disabled:opacity-50 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">Tanggal Mulai *</label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-[#221B1A] text-[#181413] dark:text-[#F5F2EE] border border-black/[0.12] dark:border-white/[0.12] focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">Tanggal Berakhir *</label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-[#221B1A] text-[#181413] dark:text-[#F5F2EE] border border-black/[0.12] dark:border-white/[0.12] focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">Batas Kuota Pemakaian</label>
                <input
                  type="number"
                  min="1"
                  value={usageLimit}
                  onChange={(e) => setUsageLimit(e.target.value === "" ? "" : Number(e.target.value))}
                  placeholder="Kosongkan jika kuota tidak terbatas"
                  className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-[#221B1A] text-[#181413] dark:text-[#F5F2EE] placeholder:text-stone-400 border border-black/[0.12] dark:border-white/[0.12] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-[#F7F5F2] dark:bg-[#221B1A] hover:bg-stone-200 dark:hover:bg-white/[0.08] text-stone-700 dark:text-stone-200 transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-[#5C110F] hover:bg-[#751714] text-white transition shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {submitting ? "Menyimpan..." : "Simpan Voucher"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
