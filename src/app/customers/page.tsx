"use client";

import { useEffect, useState } from "react";
import { formatDate } from "@/lib/format";
import {
  PlusCircle,
  Search,
  MessageCircle,
  Pencil,
  Trash2,
  X,
  Phone,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

const OXBLOOD_BG = {
  background:
    "radial-gradient(ellipse 90% 70% at 22% 12%, #5E1210 0%, #340908 48%, #210505 100%)",
};

function getWhatsAppLink(phone: string, custName: string) {
  let clean = (phone || "").replace(/[^0-9]/g, "");
  if (clean.startsWith("0")) {
    clean = "62" + clean.slice(1);
  } else if (clean.startsWith("8")) {
    clean = "62" + clean;
  }
  const text = encodeURIComponent(
    `Halo Kak ${custName}, kami dari Dua Carita Coffee 😊 Ada pesanan pre-order yang bisa kami siapkan?`
  );
  return `https://wa.me/${clean}?text=${text}`;
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<any>(null);
  const [name, setName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/customers", { cache: "no-store" });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        console.error(err?.error || "Gagal memuat data pelanggan");
        return;
      }
      const data = await res.json();
      if (Array.isArray(data)) setCustomers(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenNew = () => {
    setEditingCustomer(null);
    setName("");
    setPhoneNumber("");
    setNotes("");
    setIsModalOpen(true);
  };

  const handleOpenEdit = (c: any) => {
    setEditingCustomer(c);
    setName(c.name);
    setPhoneNumber(c.phoneNumber || "");
    setNotes(c.notes || "");
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const method = editingCustomer ? "PUT" : "POST";
      const payload = {
        ...(editingCustomer && { id: editingCustomer.id }),
        name,
        phoneNumber,
        notes,
      };

      const res = await fetch("/api/customers", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error || "Gagal menyimpan pelanggan");
      }

      setIsModalOpen(false);
      loadCustomers();
    } catch (err: any) {
      alert(err?.message || "Gagal menyimpan pelanggan");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus data pelanggan ini?")) return;
    try {
      const res = await fetch(`/api/customers?id=${id}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        alert(err?.error || "Gagal menghapus data pelanggan");
        return;
      }
      if (expandedId === id) setExpandedId(null);
      loadCustomers();
    } catch (err) {
      console.error(err);
      alert("Gagal terhubung ke server saat menghapus pelanggan");
    }
  };

  const filteredCustomers = customers.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (c.name || "").toLowerCase().includes(q) ||
      (c.phoneNumber || "").toLowerCase().includes(q)
    );
  });

  const withPhoneCount = customers.filter(
    (c) => (c.phoneNumber || "").replace(/[^0-9]/g, "").length > 0
  ).length;
  const totalOrdersCount = customers.reduce(
    (sum, c) => sum + (Number(c.totalOrders) || 0),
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
            Pelanggan
          </h1>
          <p className="text-[11px] sm:text-xs text-white/65 truncate mt-0.5">
            Kontak pelanggan pre-order WhatsApp dan riwayat order
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenNew}
          className="shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] font-bold text-xs transition cursor-pointer"
        >
          <PlusCircle className="h-3.5 w-3.5" />
          <span>Pelanggan Baru</span>
        </button>
      </div>

      {/* Hairline Stat Strip */}
      <div className="grid grid-cols-3 divide-x divide-white/15 border-b border-white/15 pb-4">
        <div className="pr-3">
          <div className="text-[10px] sm:text-xs text-white/60 font-semibold uppercase tracking-wide">
            Total Pelanggan
          </div>
          <div className="text-lg sm:text-2xl font-black text-[#FBF7F4] tabular-nums mt-0.5">
            {customers.length}
          </div>
        </div>
        <div className="px-3">
          <div className="text-[10px] sm:text-xs text-white/60 font-semibold uppercase tracking-wide">
            Punya WA
          </div>
          <div className="text-lg sm:text-2xl font-black text-emerald-300 tabular-nums mt-0.5">
            {withPhoneCount}
          </div>
        </div>
        <div className="pl-3">
          <div className="text-[10px] sm:text-xs text-white/60 font-semibold uppercase tracking-wide">
            Total Order
          </div>
          <div className="text-lg sm:text-2xl font-black text-amber-200 tabular-nums mt-0.5">
            {totalOrdersCount}
          </div>
        </div>
      </div>

      {/* Slim Search Input */}
      <div className="flex items-center justify-between gap-3">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white/45" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama atau nomor WhatsApp..."
            className="w-full text-xs pl-9 pr-4 py-2 rounded-lg bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 border border-white/15 focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40"
          />
        </div>
        <div className="text-xs text-white/55 font-semibold hidden sm:block tabular-nums">
          {filteredCustomers.length} ditampilkan
        </div>
      </div>

      {/* Compact Per-Row List + Expandable Detail Toggle */}
      <div className="bg-[#1C0505]/65 backdrop-blur-sm rounded-xl border border-white/15 overflow-hidden">
        {loading ? (
          <div className="py-12 text-center text-xs text-white/55">
            Memuat data pelanggan...
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div className="py-12 text-center text-xs text-white/55">
            Tidak ada pelanggan yang cocok dengan pencarian.
          </div>
        ) : (
          <div className="divide-y divide-white/10">
            {filteredCustomers.map((c) => {
              const hasPhone =
                (c.phoneNumber || "").replace(/[^0-9]/g, "").length > 0;
              const isExpanded = expandedId === c.id;

              return (
                <div key={c.id} className="transition hover:bg-white/[0.04]">
                  {/* Compact main row */}
                  <div className="px-3.5 py-2.5 flex items-center gap-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-[#FBF7F4] truncate">
                        {c.name}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-white/60 tabular-nums mt-0.5">
                        {hasPhone ? (
                          <span className="font-mono text-emerald-300/90 truncate">
                            {c.phoneNumber}
                          </span>
                        ) : (
                          <span className="text-white/40">Tanpa nomor</span>
                        )}
                        <span className="text-white/25">•</span>
                        <span className="whitespace-nowrap">
                          {c.totalOrders || 0} order
                        </span>
                      </div>
                    </div>

                    {/* Desktop summary column */}
                    <div className="hidden md:block text-right shrink-0 w-32 text-[11px] text-white/60 tabular-nums">
                      {c.lastOrder ? formatDate(c.lastOrder.createdAt) : "-"}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1 shrink-0">
                      {hasPhone && (
                        <a
                          href={getWhatsAppLink(c.phoneNumber, c.name)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 border border-emerald-400/25 transition"
                          title="Chat di WhatsApp"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId(isExpanded ? null : c.id)
                        }
                        className="px-2 py-1.5 rounded-lg border border-white/15 bg-white/[0.06] hover:bg-white/[0.12] text-[11px] font-semibold text-white/85 flex items-center gap-1 transition cursor-pointer"
                      >
                        <span>Detail</span>
                        {isExpanded ? (
                          <ChevronUp className="h-3 w-3" />
                        ) : (
                          <ChevronDown className="h-3 w-3" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Expanded detail panel */}
                  {isExpanded && (
                    <div className="px-3.5 pb-3 pt-2 bg-black/20 border-t border-white/10 space-y-2.5 text-xs">
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        <div>
                          <div className="text-[10px] text-white/50 uppercase font-semibold">
                            WhatsApp
                          </div>
                          <div className="text-white/90 font-mono tabular-nums flex items-center gap-1 mt-0.5">
                            <Phone className="h-3 w-3 text-white/45" />
                            <span>{hasPhone ? c.phoneNumber : "-"}</span>
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-white/50 uppercase font-semibold">
                            Total PO
                          </div>
                          <div className="text-white/90 font-bold tabular-nums mt-0.5">
                            {c.totalOrders || 0} order
                          </div>
                        </div>
                        <div className="col-span-2 sm:col-span-1">
                          <div className="text-[10px] text-white/50 uppercase font-semibold">
                            Terakhir PO
                          </div>
                          <div className="text-white/90 font-semibold tabular-nums mt-0.5">
                            {c.lastOrder
                              ? formatDate(c.lastOrder.createdAt)
                              : "-"}
                          </div>
                        </div>
                      </div>

                      {c.notes && (
                        <div className="p-2 rounded-lg bg-white/[0.05] border border-white/10 text-white/75 italic text-[11px]">
                          {c.notes}
                        </div>
                      )}

                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(c)}
                          className="px-3 py-1.5 rounded-lg border border-white/20 bg-white/[0.08] hover:bg-white/[0.15] text-[#FBF7F4] text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
                        >
                          <Pencil className="h-3 w-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(c.id)}
                          className="px-3 py-1.5 rounded-lg border border-rose-400/30 bg-rose-500/15 hover:bg-rose-500/25 text-rose-100 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                          Hapus
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal: Tambah / Edit Customer */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-[#3f0e0b] text-[#FBF7F4] rounded-xl max-w-sm w-full max-h-[90vh] flex flex-col shadow-2xl border border-white/15 overflow-hidden">
            {/* Sticky Header */}
            <div className="px-5 py-4 flex items-center justify-between border-b border-white/15 bg-black/20 shrink-0">
              <h3 className="font-black text-base text-[#FBF7F4]">
                {editingCustomer ? "Edit Pelanggan" : "Tambah Pelanggan Baru"}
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
              id="customer-form"
              onSubmit={handleSubmit}
              className="p-5 space-y-3.5 overflow-y-auto flex-1"
            >
              <div>
                <label className="text-xs font-bold text-white/80 block mb-1.5">
                  Nama Lengkap *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Budi Santoso"
                  className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 border border-white/15 focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-white/80 block mb-1.5">
                  Nomor WhatsApp *
                </label>
                <input
                  type="text"
                  required
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="Contoh: 081234567890"
                  className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 border border-white/15 font-mono focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-white/80 block mb-1.5">
                  Catatan / Preferensi
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: Suka less sugar, kantor dekat booth..."
                  className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 border border-white/15 focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40"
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
                form="customer-form"
                disabled={submitting}
                className="px-4 py-2 text-xs font-bold rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] transition cursor-pointer disabled:opacity-50"
              >
                {submitting ? "Menyimpan..." : "Simpan Kontak"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
