"use client";

import { useEffect, useState } from "react";
import { formatRupiah, formatDate } from "@/lib/format";
import {
  PlusCircle,
  MapPin,
  Clock,
  Boxes,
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

function getOxbloodStatusBadge(status: string) {
  switch (status) {
    case "ongoing":
      return {
        label: "Berlangsung",
        className:
          "bg-emerald-500/20 text-emerald-100 border-emerald-400/35",
      };
    case "selesai":
      return {
        label: "Selesai",
        className: "bg-white/10 text-white/75 border-white/20",
      };
    default:
      return {
        label: "Mendatang",
        className: "bg-amber-400/20 text-amber-100 border-amber-300/35",
      };
  }
}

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
  const [allocations, setAllocations] = useState<
    { productId: string; qty: number }[]
  >([]);
  const [submittingAlloc, setSubmittingAlloc] = useState(false);

  useEffect(() => {
    loadEvents();
    loadProducts();
  }, []);

  const loadEvents = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/events", { cache: "no-store" });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        console.error(err?.error || "Gagal memuat data event");
        return;
      }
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
      const res = await fetch("/api/products?activeOnly=true", {
        cache: "no-store",
      });
      if (!res.ok) return;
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
    const today = getLocalDateString(Date.now());
    setStartDate(today);
    setEndDate(today);
    setNotes("");
    setStatus("upcoming");
    setIsEventModalOpen(true);
  };

  const handleOpenEditEvent = (ev: any) => {
    setEditingEvent(ev);
    setName(ev.name);
    setLocation(ev.location);
    setStartDate(getLocalDateString(ev.startDate));
    setEndDate(getLocalDateString(ev.endDate));
    setNotes(ev.notes || "");
    setStatus(ev.status);
    setIsEventModalOpen(true);
  };

  const handleSubmitEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (startDate && endDate && endDate < startDate) {
      alert("Tanggal selesai tidak boleh sebelum tanggal mulai.");
      return;
    }

    setSubmitting(true);
    try {
      const method = editingEvent ? "PUT" : "POST";
      const payload = {
        ...(editingEvent && { id: editingEvent.id }),
        name,
        location,
        startDate,
        endDate,
        notes,
        status,
      };

      const res = await fetch("/api/events", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error || "Gagal menyimpan event");
      }

      setIsEventModalOpen(false);
      loadEvents();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("event-updated"));
      }
    } catch (err: any) {
      alert(err?.message || "Gagal menyimpan event");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEvent = async (id: string) => {
    if (!confirm("Apakah Anda yakin ingin menghapus event bazaar ini?")) return;

    try {
      const res = await fetch(`/api/events?id=${id}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        alert(err?.error || "Gagal menghapus event");
        return;
      }
      loadEvents();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("event-updated"));
      }
    } catch (err) {
      console.error(err);
      alert("Gagal terhubung ke server saat menghapus event");
    }
  };

  const handleOpenAllocation = (ev: any) => {
    setSelectedEventForStock(ev);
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
        item.productId === productId
          ? { ...item, qty: Math.max(0, qty) }
          : item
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
        const err = await res.json().catch(() => null);
        throw new Error(err?.error || "Gagal mencatat alokasi stok");
      }

      alert("Alokasi stok berhasil dicatat ke dalam log!");
      setIsAllocateModalOpen(false);
      loadProducts();
    } catch (err: any) {
      alert(err?.message || "Gagal mencatat alokasi stok");
    } finally {
      setSubmittingAlloc(false);
    }
  };

  const ongoingCount = events.filter((e) => e.status === "ongoing").length;
  const upcomingCount = events.filter((e) => e.status === "upcoming").length;

  return (
    <div
      className="-mx-4 -mt-6 -mb-20 px-4 pt-5 pb-28 sm:-mx-6 sm:px-6 md:-mx-8 md:-mt-7 md:-mb-8 md:px-7 md:pt-6 md:pb-10 min-h-[calc(100vh-56px)] text-[#FBF7F4] space-y-5"
      style={OXBLOOD_BG}
    >
      {/* Slim 1-row Toolbar */}
      <div className="flex items-center justify-between gap-3 border-b border-white/15 pb-3.5">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#FBF7F4] truncate">
            Event &amp; Bazaar
          </h1>
          <p className="text-[11px] sm:text-xs text-white/65 truncate mt-0.5">
            Jadwal booth, evaluasi omzet, dan alokasi stok barang
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenNewEvent}
          className="shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] font-bold text-xs transition cursor-pointer"
        >
          <PlusCircle className="h-3.5 w-3.5" />
          <span>Tambah Event</span>
        </button>
      </div>

      {/* Hairline Stat Strip */}
      <div className="grid grid-cols-3 divide-x divide-white/15 border-b border-white/15 pb-4">
        <div className="pr-3">
          <div className="text-[10px] sm:text-xs text-white/60 font-semibold uppercase tracking-wide">
            Total Event
          </div>
          <div className="text-lg sm:text-2xl font-black text-[#FBF7F4] tabular-nums mt-0.5">
            {events.length}
          </div>
        </div>
        <div className="px-3">
          <div className="text-[10px] sm:text-xs text-white/60 font-semibold uppercase tracking-wide">
            Berlangsung
          </div>
          <div className="text-lg sm:text-2xl font-black text-emerald-300 tabular-nums mt-0.5">
            {ongoingCount}
          </div>
        </div>
        <div className="pl-3">
          <div className="text-[10px] sm:text-xs text-white/60 font-semibold uppercase tracking-wide">
            Mendatang
          </div>
          <div className="text-lg sm:text-2xl font-black text-amber-200 tabular-nums mt-0.5">
            {upcomingCount}
          </div>
        </div>
      </div>

      {/* Events Grid */}
      {loading ? (
        <div className="p-12 text-center text-xs text-white/55">
          Memuat data event...
        </div>
      ) : events.length === 0 ? (
        <div className="p-12 text-center text-xs text-white/60 bg-[#1C0505]/45 rounded-xl border border-dashed border-white/20">
          Belum ada data event bazaar. Klik Tambah Event untuk memulai.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {events.map((ev) => {
            const statusBadge = getOxbloodStatusBadge(ev.status);
            const isOngoing = ev.status === "ongoing";

            return (
              <div
                key={ev.id}
                className={`p-5 rounded-xl bg-[#1C0505]/65 backdrop-blur-sm border flex flex-col justify-between transition ${
                  isOngoing ? "border-emerald-400/50" : "border-white/15"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-md border ${statusBadge.className}`}
                    >
                      {statusBadge.label}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleOpenEditEvent(ev)}
                        className="p-1.5 text-white/60 hover:text-white hover:bg-white/10 rounded-lg transition cursor-pointer"
                        title="Edit Event"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteEvent(ev.id)}
                        className="p-1.5 text-white/60 hover:text-rose-200 hover:bg-rose-500/20 rounded-lg transition cursor-pointer"
                        title="Hapus Event"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-bold text-base text-[#FBF7F4]">
                      {ev.name}
                    </h3>
                    <div className="flex items-center gap-1.5 text-xs text-white/65 mt-1">
                      <MapPin className="h-3.5 w-3.5 text-white/45 shrink-0" />
                      <span className="line-clamp-1">{ev.location}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-white/65 mt-1">
                      <Clock className="h-3.5 w-3.5 text-white/45 shrink-0" />
                      <span className="tabular-nums">
                        {formatDate(ev.startDate)} s/d {formatDate(ev.endDate)}
                      </span>
                    </div>
                  </div>

                  {ev.notes && (
                    <div className="p-2.5 rounded-lg bg-white/[0.06] border border-white/10 text-xs text-white/75 italic">
                      {ev.notes}
                    </div>
                  )}

                  {/* Revenue & Stats */}
                  <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-white/10">
                    <div className="p-2.5 rounded-lg bg-white/[0.05] border border-white/10">
                      <div className="text-[10px] text-white/55 font-semibold uppercase tracking-wide">
                        Total Omzet
                      </div>
                      <div className="text-sm font-black text-emerald-300 mt-0.5 tabular-nums">
                        {formatRupiah(ev.totalRevenue || 0)}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-white/[0.05] border border-white/10">
                      <div className="text-[10px] text-white/55 font-semibold uppercase tracking-wide">
                        Transaksi
                      </div>
                      <div className="text-sm font-black text-[#FBF7F4] mt-0.5 tabular-nums">
                        {ev.orderCount || 0} order
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action */}
                <div className="pt-3.5 mt-3.5 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => handleOpenAllocation(ev)}
                    className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] text-[#FBF7F4] border border-white/20 text-xs font-bold transition cursor-pointer"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-[#3f0e0b] text-[#FBF7F4] rounded-xl max-w-md w-full max-h-[90vh] flex flex-col shadow-2xl border border-white/15 overflow-hidden">
            {/* Sticky Header */}
            <div className="px-5 py-4 flex items-center justify-between border-b border-white/15 bg-black/20 shrink-0">
              <h3 className="font-black text-base text-[#FBF7F4]">
                {editingEvent ? "Edit Event Bazaar" : "Tambah Event Baru"}
              </h3>
              <button
                type="button"
                onClick={() => setIsEventModalOpen(false)}
                className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              id="event-form"
              onSubmit={handleSubmitEvent}
              className="p-5 space-y-3.5 overflow-y-auto flex-1"
            >
              <div>
                <label className="text-xs font-bold text-white/80 block mb-1.5">
                  Nama Event / Bazaar *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Bazaar Kuliner GBK Senayan"
                  className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 border border-white/15 focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-white/80 block mb-1.5">
                  Lokasi Booth *
                </label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Contoh: Parkir Timur GBK, Booth A-12"
                  className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 border border-white/15 focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40"
                />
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
                    Tanggal Selesai *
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
                  Status Event
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] border border-white/15 focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40 font-semibold"
                >
                  <option value="upcoming" style={DARK_OPTION_STYLE}>
                    Akan Datang (Upcoming)
                  </option>
                  <option value="ongoing" style={DARK_OPTION_STYLE}>
                    Sedang Berjalan (Ongoing)
                  </option>
                  <option value="selesai" style={DARK_OPTION_STYLE}>
                    Selesai
                  </option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-white/80 block mb-1.5">
                  Catatan Tambahan
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Info tenant, jam operasional, PIC bazaar..."
                  className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 border border-white/15 focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40"
                />
              </div>
            </form>

            {/* Sticky Footer */}
            <div className="px-5 py-3.5 flex justify-end gap-2.5 border-t border-white/15 bg-black/20 shrink-0">
              <button
                type="button"
                onClick={() => setIsEventModalOpen(false)}
                className="px-4 py-2 text-xs font-bold rounded-lg border border-white/20 bg-white/[0.08] hover:bg-white/[0.15] text-[#FBF7F4] transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                form="event-form"
                disabled={submitting}
                className="px-4 py-2 text-xs font-bold rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] transition cursor-pointer disabled:opacity-50"
              >
                {submitting ? "Menyimpan..." : "Simpan Event"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Alokasi Stok ke Event */}
      {isAllocateModalOpen && selectedEventForStock && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-[#3f0e0b] text-[#FBF7F4] rounded-xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl border border-white/15 overflow-hidden">
            {/* Sticky Header */}
            <div className="px-5 py-4 flex items-center justify-between border-b border-white/15 bg-black/20 shrink-0">
              <div className="min-w-0 pr-3">
                <h3 className="font-black text-base text-[#FBF7F4]">
                  Alokasi Stok Barang ke Event
                </h3>
                <p className="text-xs text-white/65 truncate mt-0.5">
                  Event:{" "}
                  <span className="font-bold text-[#FBF7F4]">
                    {selectedEventForStock.name}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAllocateModalOpen(false)}
                className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition cursor-pointer shrink-0"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              id="alloc-form"
              onSubmit={handleSubmitAllocation}
              className="p-5 overflow-y-auto flex-1 space-y-2"
            >
              {products.length === 0 ? (
                <div className="py-8 text-center text-xs text-white/55">
                  Belum ada produk aktif untuk dialokasikan.
                </div>
              ) : (
                products.map((p) => {
                  const allocItem = allocations.find(
                    (a) => a.productId === p.id
                  );
                  const maxStock = Math.max(0, Number(p.stock) || 0);

                  return (
                    <div
                      key={p.id}
                      className="p-3 rounded-lg bg-white/[0.06] border border-white/10 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[#FBF7F4] truncate">
                          {p.name}
                        </div>
                        <div className="text-[11px] text-white/55 tabular-nums">
                          Sisa Stok: {p.stock} {p.unit}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[11px] text-white/55">Bawa:</span>
                        <input
                          type="number"
                          min="0"
                          max={maxStock}
                          value={allocItem?.qty || 0}
                          onChange={(e) =>
                            handleUpdateAllocationQty(
                              p.id,
                              Number(e.target.value)
                            )
                          }
                          className="w-16 p-1.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] border border-white/20 text-center font-bold text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40"
                        />
                        <span className="text-[11px] text-white/70">
                          {p.unit}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </form>

            {/* Sticky Footer */}
            <div className="px-5 py-3.5 flex justify-end gap-2.5 border-t border-white/15 bg-black/20 shrink-0">
              <button
                type="button"
                onClick={() => setIsAllocateModalOpen(false)}
                className="px-4 py-2 text-xs font-bold rounded-lg border border-white/20 bg-white/[0.08] hover:bg-white/[0.15] text-[#FBF7F4] transition cursor-pointer"
              >
                Tutup
              </button>
              <button
                type="submit"
                form="alloc-form"
                disabled={submittingAlloc}
                className="px-4 py-2 text-xs font-bold rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] transition cursor-pointer disabled:opacity-50"
              >
                {submittingAlloc ? "Menyimpan..." : "Simpan Alokasi Stok"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
