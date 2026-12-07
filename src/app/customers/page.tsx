"use client";

import { useEffect, useState } from "react";
import { formatRupiah, formatDateTime } from "@/lib/format";
import {
  Users,
  PlusCircle,
  Search,
  MessageCircle,
  Pencil,
  Trash2,
  X,
  Phone,
  Clock,
  FileText,
} from "lucide-react";

export default function CustomersPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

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
      const res = await fetch("/api/customers");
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
    setPhoneNumber(c.phoneNumber);
    setNotes(c.notes || "");
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const url = "/api/customers";
      const method = editingCustomer ? "PUT" : "POST";
      const payload = {
        ...(editingCustomer && { id: editingCustomer.id }),
        name,
        phoneNumber,
        notes,
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Gagal menyimpan customer");
      }

      setIsModalOpen(false);
      loadCustomers();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus data pelanggan ini?")) return;
    try {
      const res = await fetch(`/api/customers?id=${id}`, { method: "DELETE" });
      if (res.ok) loadCustomers();
    } catch (err) {
      console.error(err);
    }
  };

  const getWhatsAppLink = (phone: string, custName: string) => {
    let clean = phone.replace(/[^0-9]/g, "");
    if (clean.startsWith("0")) clean = "62" + clean.slice(1);
    const text = encodeURIComponent(`Halo Kak ${custName}, kami dari Dua Carita Coffee 😊 Ada pesanan pre-order yang bisa kami siapkan?`);
    return `https://wa.me/${clean}?text=${text}`;
  };

  const filteredCustomers = customers.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return c.name.toLowerCase().includes(q) || c.phoneNumber.includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#181413] dark:text-[#F5F2EE] tracking-tight">Pelanggan Pre-Order (PO)</h1>
          <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
            Database kontak pelanggan yang memesan via WhatsApp atau personal
          </p>
        </div>

        <button
          onClick={handleOpenNew}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5C110F] hover:bg-[#751714] text-white font-bold text-xs shadow-sm transition cursor-pointer"
        >
          <PlusCircle className="h-4 w-4" />
          Tambah Pelanggan Baru
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-[#F7F5F2] dark:bg-[#221B1A] rounded-[20px] border border-black/[0.06] dark:border-white/[0.08] p-3.5 flex justify-between items-center gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-stone-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama / nomor WhatsApp..."
            className="w-full text-xs pl-9 pr-4 py-2 rounded-full bg-white dark:bg-[#191414] text-[#181413] dark:text-[#F5F2EE] placeholder:text-stone-400 border border-black/[0.08] dark:border-white/[0.1] focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
          />
        </div>
        <div className="text-xs text-stone-500 dark:text-stone-400 font-semibold hidden sm:block tabular-nums px-2">
          Total: {filteredCustomers.length} pelanggan
        </div>
      </div>

      {/* Customers Grid */}
      {loading ? (
        <div className="p-12 text-center text-xs text-stone-500 dark:text-stone-400">Memuat data pelanggan...</div>
      ) : filteredCustomers.length === 0 ? (
        <div className="p-12 text-center text-xs text-stone-500 dark:text-stone-400 bg-[#F7F5F2] dark:bg-[#221B1A] rounded-[20px] border border-dashed border-black/[0.1] dark:border-white/[0.1]">
          Tidak ada pelanggan yang cocok dengan pencarian.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCustomers.map((c) => (
            <div
              key={c.id}
              className="p-5 rounded-[20px] bg-white dark:bg-[#191414] border border-black/[0.07] dark:border-white/[0.08] flex flex-col justify-between hover:shadow-md transition"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold text-base text-[#181413] dark:text-[#F5F2EE]">{c.name}</h3>
                    <div className="flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400 font-semibold mt-0.5 tabular-nums">
                      <Phone className="h-3 w-3" />
                      <span>{c.phoneNumber}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEdit(c)}
                      className="p-1.5 text-stone-400 hover:text-[#181413] dark:hover:text-white hover:bg-[#F7F5F2] dark:hover:bg-white/[0.06] rounded-lg transition cursor-pointer"
                      title="Edit Pelanggan"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(c.id)}
                      className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-500/10 rounded-lg transition cursor-pointer"
                      title="Hapus Pelanggan"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {c.notes && (
                  <div className="p-2.5 rounded-xl bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.05] dark:border-white/[0.06] text-xs text-stone-600 dark:text-stone-300 italic">
                    {c.notes}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5 pt-2.5 border-t border-black/[0.06] dark:border-white/[0.08] text-xs">
                  <div className="p-2.5 rounded-xl bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.04] dark:border-white/[0.05]">
                    <span className="text-[10px] text-stone-500 dark:text-stone-400 font-semibold uppercase tracking-wide block">Total PO</span>
                    <span className="font-black text-[#181413] dark:text-[#F5F2EE] tabular-nums">{c.totalOrders || 0} order</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.04] dark:border-white/[0.05]">
                    <span className="text-[10px] text-stone-500 dark:text-stone-400 font-semibold uppercase tracking-wide block">Terakhir PO</span>
                    <span className="font-bold text-[#181413] dark:text-[#F5F2EE] truncate block tabular-nums">
                      {c.lastOrder ? formatDateTime(c.lastOrder.createdAt).slice(0, 10) : "-"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-4 mt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
                <a
                  href={getWhatsAppLink(c.phoneNumber, c.name)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 text-xs font-bold transition"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Chat di WhatsApp
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal: Tambah / Edit Customer */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-[#191414] rounded-[24px] max-w-sm w-full p-6 shadow-2xl border border-black/[0.08] dark:border-white/[0.1] space-y-4">
            <div className="flex items-center justify-between border-b border-black/[0.07] dark:border-white/[0.08] pb-3">
              <h3 className="font-bold text-base text-[#181413] dark:text-[#F5F2EE]">
                {editingCustomer ? "Edit Pelanggan" : "Tambah Pelanggan Baru"}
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
                <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">Nama Lengkap *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Budi Santoso"
                  className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-[#221B1A] text-[#181413] dark:text-[#F5F2EE] placeholder:text-stone-400 border border-black/[0.12] dark:border-white/[0.12] focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">Nomor WhatsApp *</label>
                <input
                  type="text"
                  required
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="Contoh: 081234567890"
                  className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-[#221B1A] text-[#181413] dark:text-[#F5F2EE] placeholder:text-stone-400 border border-black/[0.12] dark:border-white/[0.12] font-mono focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">Catatan / Preferensi</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: Suka less sugar, kantor dekat booth..."
                  className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-[#221B1A] text-[#181413] dark:text-[#F5F2EE] placeholder:text-stone-400 border border-black/[0.12] dark:border-white/[0.12] focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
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
                  {submitting ? "Menyimpan..." : "Simpan Kontak"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
