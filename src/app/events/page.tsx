"use client";

import { useEffect, useState } from "react";
import { formatRupiah, formatDate, getStatusBadge } from "@/lib/format";
import {
  CalendarDays,
  PlusCircle,
  MapPin,
  Clock,
  Boxes,
  DollarSign,
  ShoppingCart,
  Pencil,
  Trash2,
  X,
  AlertCircle,
} from "lucide-react";

export default function EventsPage() {
  const [events, setEvents] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<any>(null);
  const [isAllocateModalOpen, setIsAllocateModalOpen] = useState(false);
  const [selectedEventForStock, setSelectedEventForStock] = useState<any>(null);

  // Event Form State
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState("upcoming");
  const [submitting, setSubmitting] = useState(false);

  // Stock Allocation State
  const [allocations, setAllocations] = useState<{ productId: string; qty: number }[]>([]);
  const [submittingAlloc, setSubmittingAlloc] = useState(false);

  useEffect(() => {
    loadEvents();
    loadProducts();
  }, []);

  const loadEvents = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/events");
      const data = await res.json();
      if (Array.isArray(data)) setEvents(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadProducts = async () => {
    try {
      const res = await fetch("/api/products?activeOnly=true");
      const data = await res.json();
      if (Array.isArray(data)) setProducts(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenNewEvent = () => {
    setEditingEvent(null);
    setName("");
    setLocation("");
    setStartDate("");
    setEndDate("");
    setNotes("");
    setStatus("upcoming");
    setIsEventModalOpen(true);
  };

  const handleOpenEditEvent = (ev: any) => {
    setEditingEvent(ev);
    setName(ev.name);
    setLocation(ev.location);
    setStartDate(new Date(ev.startDate).toISOString().slice(0, 10));
    setEndDate(new Date(ev.endDate).toISOString().slice(0, 10));
    setNotes(ev.notes || "");
    setStatus(ev.status);
    setIsEventModalOpen(true);
  };

  const handleSubmitEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const url = "/api/events";
      const method = editingEvent ? "PUT" : "POST";
      const payload = {
        ...(editingEvent && { id: editingEvent.id }),
        name,
        location,
        startDate: new Date(startDate).toISOString(),
        endDate: new Date(endDate).toISOString(),
        notes,
        status,
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Gagal menyimpan event");
      }

      setIsEventModalOpen(false);
      loadEvents();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("event-updated"));
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEvent = async (id: string) => {
    if (!confirm("Apakah Anda yakin ingin menghapus event bazaar ini?")) return;

    try {
      const res = await fetch(`/api/events?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        loadEvents();
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("event-updated"));
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Stock Allocation to Event
  const handleOpenAllocation = (ev: any) => {
    setSelectedEventForStock(ev);
    // Inisialisasi daftar item alokasi dari produk yang ada
    const initialItems = products.map((p) => ({
      productId: p.id,
      qty: 0,
    }));
    setAllocations(initialItems);
    setIsAllocateModalOpen(true);
  };

  const handleUpdateAllocationQty = (productId: string, qty: number) => {
    setAllocations((prev) =>
      prev.map((item) =>
        item.productId === productId ? { ...item, qty: Math.max(0, qty) } : item
      )
    );
  };

  const handleSubmitAllocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEventForStock) return;

    const filtered = allocations.filter((a) => a.qty > 0);
    if (filtered.length === 0) {
      alert("Masukkan minimal 1 produk dengan jumlah lebih dari 0");
      return;
    }

    setSubmittingAlloc(true);
    try {
      const res = await fetch("/api/stock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "allocate_event",
          eventId: selectedEventForStock.id,
          allocations: filtered,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Gagal mencatat alokasi stok");
      }

      alert("Alokasi stok berhasil dicatat ke dalam log!");
      setIsAllocateModalOpen(false);
      loadProducts();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmittingAlloc(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#181413] dark:text-[#F5F2EE] tracking-tight">Manajemen Event & Bazaar</h1>
          <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
            Daftar event bazaar yang diikuti booth, evaluasi omzet, dan alokasi stok barang
          </p>
        </div>

        <button
          onClick={handleOpenNewEvent}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5C110F] hover:bg-[#751714] text-white font-bold text-xs shadow-sm transition cursor-pointer"
        >
          <PlusCircle className="h-4 w-4" />
          Tambah Event Baru
        </button>
      </div>

      {/* Events Grid */}
      {loading ? (
        <div className="p-12 text-center text-xs text-stone-500 dark:text-stone-400">Memuat data event...</div>
      ) : events.length === 0 ? (
        <div className="p-12 text-center text-xs text-stone-500 dark:text-stone-400 bg-[#F7F5F2] dark:bg-[#221B1A] rounded-[20px] border border-dashed border-black/[0.1] dark:border-white/[0.1]">
          Belum ada data event bazaar. Klik Tambah Event Baru untuk memulai.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {events.map((ev) => {
            const statusBadge = getStatusBadge(ev.status);
            const isOngoing = ev.status === "ongoing";

            return (
              <div
                key={ev.id}
                className={`p-5 rounded-[20px] bg-white dark:bg-[#191414] border flex flex-col justify-between transition hover:shadow-md ${
                  isOngoing
                    ? "border-emerald-500/60 ring-2 ring-emerald-500/10"
                    : "border-black/[0.07] dark:border-white/[0.08]"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${statusBadge.bg}`}>
                      {statusBadge.label}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenEditEvent(ev)}
                        className="p-1.5 text-stone-400 hover:text-[#181413] dark:hover:text-white hover:bg-[#F7F5F2] dark:hover:bg-white/[0.06] rounded-lg transition cursor-pointer"
                        title="Edit Event"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteEvent(ev.id)}
                        className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-500/10 rounded-lg transition cursor-pointer"
                        title="Hapus Event"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-bold text-base text-[#181413] dark:text-[#F5F2EE]">{ev.name}</h3>
                    <div className="flex items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400 mt-1">
                      <MapPin className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                      <span className="line-clamp-1">{ev.location}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400 mt-1">
                      <Clock className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                      <span className="tabular-nums">
                        {formatDate(ev.startDate)} s/d {formatDate(ev.endDate)}
                      </span>
                    </div>
                  </div>

                  {ev.notes && (
                    <div className="p-2.5 rounded-xl bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.05] dark:border-white/[0.06] text-xs text-stone-600 dark:text-stone-300 italic">
                      {ev.notes}
                    </div>
                  )}

                  {/* Revenue & Stats per Event */}
                  <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
                    <div className="p-2.5 rounded-xl bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.04] dark:border-white/[0.05]">
                      <div className="text-[10px] text-stone-500 dark:text-stone-400 font-semibold uppercase tracking-wide">Total Omzet</div>
                      <div className="text-sm font-black text-emerald-700 dark:text-emerald-400 mt-0.5 tabular-nums">
                        {formatRupiah(ev.totalRevenue || 0)}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.04] dark:border-white/[0.05]">
                      <div className="text-[10px] text-stone-500 dark:text-stone-400 font-semibold uppercase tracking-wide">Transaksi</div>
                      <div className="text-sm font-black text-[#181413] dark:text-[#F5F2EE] mt-0.5 tabular-nums">
                        {ev.orderCount || 0} order
                      </div>
                    </div>
                  </div>
                </div>

                {/* Event Actions */}
                <div className="pt-4 mt-3 border-t border-black/[0.06] dark:border-white/[0.08] flex gap-2">
                  <button
                    onClick={() => handleOpenAllocation(ev)}
                    className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#5C110F]/[0.06] hover:bg-[#5C110F]/[0.12] dark:bg-[#5C110F]/20 dark:hover:bg-[#5C110F]/30 text-[#5C110F] dark:text-[#F5D0CE] border border-[#5C110F]/15 dark:border-[#5C110F]/30 text-xs font-bold transition cursor-pointer"
                  >
                    <Boxes className="h-3.5 w-3.5" />
                    Alokasi Stok
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Tambah / Edit Event */}
      {isEventModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-[#191414] rounded-[24px] max-w-md w-full p-6 shadow-2xl border border-black/[0.08] dark:border-white/[0.1] space-y-4">
            <div className="flex items-center justify-between border-b border-black/[0.07] dark:border-white/[0.08] pb-3">
              <h3 className="font-bold text-base text-[#181413] dark:text-[#F5F2EE]">
                {editingEvent ? "Edit Event Bazaar" : "Tambah Event Baru"}
              </h3>
              <button
                onClick={() => setIsEventModalOpen(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-white hover:bg-[#F7F5F2] dark:hover:bg-white/[0.06] transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitEvent} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">Nama Event / Bazaar *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Bazaar Kuliner GBK Senayan"
                  className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-[#221B1A] text-[#181413] dark:text-[#F5F2EE] placeholder:text-stone-400 border border-black/[0.12] dark:border-white/[0.12] focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">Lokasi Booth *</label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Contoh: Parkir Timur GBK, Booth A-12"
                  className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-[#221B1A] text-[#181413] dark:text-[#F5F2EE] placeholder:text-stone-400 border border-black/[0.12] dark:border-white/[0.12] focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                />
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
                  <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">Tanggal Selesai *</label>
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
                <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">Status Event</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-[#221B1A] text-[#181413] dark:text-[#F5F2EE] border border-black/[0.12] dark:border-white/[0.12] focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                >
                  <option value="upcoming">Akan Datang (Upcoming)</option>
                  <option value="ongoing">Sedang Berjalan (Ongoing)</option>
                  <option value="selesai">Selesai</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">Catatan Tambahan</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Info tenant, jam operasional, PIC bazaar..."
                  className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-[#221B1A] text-[#181413] dark:text-[#F5F2EE] placeholder:text-stone-400 border border-black/[0.12] dark:border-white/[0.12] focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEventModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-[#F7F5F2] dark:bg-[#221B1A] hover:bg-stone-200 dark:hover:bg-white/[0.08] text-stone-700 dark:text-stone-200 transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-[#5C110F] hover:bg-[#751714] text-white transition shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {submitting ? "Menyimpan..." : "Simpan Event"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Alokasi Stok ke Event */}
      {isAllocateModalOpen && selectedEventForStock && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-[#191414] rounded-[24px] max-w-lg w-full p-6 shadow-2xl border border-black/[0.08] dark:border-white/[0.1] space-y-4">
            <div className="flex items-center justify-between border-b border-black/[0.07] dark:border-white/[0.08] pb-3">
              <div>
                <h3 className="font-bold text-base text-[#181413] dark:text-[#F5F2EE]">Alokasi Stok Barang ke Event</h3>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                  Event: <span className="font-bold text-[#5C110F] dark:text-[#F09A97]">{selectedEventForStock.name}</span>
                </p>
              </div>
              <button
                onClick={() => setIsAllocateModalOpen(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-white hover:bg-[#F7F5F2] dark:hover:bg-white/[0.06] transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitAllocation} className="space-y-4">
              <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                {products.map((p) => {
                  const allocItem = allocations.find((a) => a.productId === p.id);

                  return (
                    <div
                      key={p.id}
                      className="p-3 rounded-xl bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <div className="font-bold text-[#181413] dark:text-[#F5F2EE]">{p.name}</div>
                        <div className="text-[11px] text-stone-500 dark:text-stone-400 tabular-nums">
                          Sisa Stok: {p.stock} {p.unit}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-stone-500 dark:text-stone-400">Bawa:</span>
                        <input
                          type="number"
                          min="0"
                          max={p.stock}
                          value={allocItem?.qty || 0}
                          onChange={(e) => handleUpdateAllocationQty(p.id, Number(e.target.value))}
                          className="w-16 p-1.5 rounded-lg bg-white dark:bg-[#191414] text-[#181413] dark:text-[#F5F2EE] border border-black/[0.12] dark:border-white/[0.12] text-center font-bold text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                        />
                        <span className="text-[11px] text-stone-600 dark:text-stone-300">{p.unit}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-black/[0.07] dark:border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setIsAllocateModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-[#F7F5F2] dark:bg-[#221B1A] hover:bg-stone-200 dark:hover:bg-white/[0.08] text-stone-700 dark:text-stone-200 transition cursor-pointer"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={submittingAlloc}
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-[#5C110F] hover:bg-[#751714] text-white transition shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {submittingAlloc ? "Menyimpan..." : "Simpan Alokasi Stok"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
