"use client";

import { useEffect, useState } from "react";
import { formatRupiah, formatDate } from "@/lib/format";
import {
  Truck,
  PlusCircle,
  Search,
  Phone,
  MapPin,
  ExternalLink,
  Package,
  History,
  TrendingUp,
  TrendingDown,
  Building2,
  CheckCircle2,
  Calendar,
  Layers,
  Sparkles,
  ArrowRight,
  Filter,
} from "lucide-react";

export default function SuppliersPage() {
  const [activeTab, setActiveTab] = useState<"suppliers" | "items" | "history">("suppliers");
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{
    suppliers: any[];
    items: any[];
    histories: any[];
  }>({
    suppliers: [],
    items: [],
    histories: [],
  });

  // Filter & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedType, setSelectedType] = useState("all");

  // Modal Tambah Supplier
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  const [supCode, setSupCode] = useState("");
  const [supName, setSupName] = useState("");
  const [supPhone, setSupPhone] = useState("");
  const [supCity, setSupCity] = useState("Bandung");
  const [supType, setSupType] = useState("Bahan Baku");
  const [supMaps, setSupMaps] = useState("");
  const [supNotes, setSupNotes] = useState("");
  const [submittingSup, setSubmittingSup] = useState(false);

  // Modal Tambah Item
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [itemSupplierId, setItemSupplierId] = useState("");
  const [itemCategory, setItemCategory] = useState("Bahan Baku");
  const [itemName, setItemName] = useState("");
  const [itemQty, setItemQty] = useState("1");
  const [itemUnit, setItemUnit] = useState("Pcs");
  const [itemPrice, setItemPrice] = useState("");
  const [itemNotes, setItemNotes] = useState("");
  const [submittingItem, setSubmittingItem] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/suppliers");
      const json = await res.json();
      if (res.ok) {
        setData(json);
        if (json.suppliers?.length > 0 && !itemSupplierId) {
          setItemSupplierId(json.suppliers[0].id);
        }
      }
    } catch (err) {
      console.error("Failed to load suppliers:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingSup(true);
    try {
      const res = await fetch("/api/suppliers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_supplier",
          code: supCode,
          name: supName,
          phone: supPhone,
          city: supCity,
          type: supType,
          mapsUrl: supMaps,
          notes: supNotes,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Gagal membuat supplier");
      }

      setIsSupplierModalOpen(false);
      setSupCode("");
      setSupName("");
      setSupPhone("");
      setSupNotes("");
      loadData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmittingSup(false);
    }
  };

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingItem(true);
    try {
      const res = await fetch("/api/suppliers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_item",
          supplierId: itemSupplierId,
          category: itemCategory,
          name: itemName,
          qty: itemQty,
          unit: itemUnit,
          price: itemPrice,
          notes: itemNotes,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Gagal menambah item supplier");
      }

      setIsItemModalOpen(false);
      setItemName("");
      setItemPrice("");
      setItemNotes("");
      loadData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmittingItem(false);
    }
  };

  const formatWaUrl = (phone: string) => {
    const clean = phone.replace(/[^0-9]/g, "");
    const formatted = clean.startsWith("0") ? "62" + clean.slice(1) : clean;
    return `https://api.whatsapp.com/send?phone=${formatted}`;
  };

  // Filtered lists
  const filteredSuppliers = data.suppliers.filter((s) => {
    const matchSearch =
      !searchQuery.trim() ||
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.code.toLowerCase().includes(searchQuery.toLowerCase());
    const matchType = selectedType === "all" || s.type === selectedType;
    return matchSearch && matchType;
  });

  const filteredItems = data.items.filter((item) => {
    const matchSearch =
      !searchQuery.trim() ||
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.supplier?.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchCat =
      selectedCategory === "all" || item.category === selectedCategory;
    return matchSearch && matchCat;
  });

  const filteredHistories = data.histories.filter((h) => {
    return (
      !searchQuery.trim() ||
      h.itemName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      h.supplier?.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-[#5C110F]/10 dark:bg-[#5C110F]/25 border border-[#5C110F]/15 dark:border-[#5C110F]/30 text-[#5C110F] dark:text-[#F09A97] flex items-center justify-center">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-[#181413] dark:text-[#F5F2EE] tracking-tight">
                Master Supplier & Pengadaan
              </h1>
              <p className="text-xs text-stone-600 dark:text-stone-400">
                Kelola data vendor, katalog harga bahan baku, packaging, dan riwayat fluktuasi harga
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === "suppliers" && (
            <button
              onClick={() => setIsSupplierModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#5C110F] hover:bg-[#751714] text-white text-xs font-bold transition shadow-sm cursor-pointer"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Tambah Supplier</span>
            </button>
          )}

          {activeTab === "items" && (
            <button
              onClick={() => setIsItemModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#5C110F] hover:bg-[#751714] text-white text-xs font-bold transition shadow-sm cursor-pointer"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Tambah Item Supplier</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1.5 bg-[#F7F5F2] dark:bg-[#221B1A] p-1.5 rounded-2xl border border-black/[0.06] dark:border-white/[0.08]">
        <button
          onClick={() => {
            setActiveTab("suppliers");
            setSearchQuery("");
          }}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
            activeTab === "suppliers"
              ? "bg-[#181413] text-white dark:bg-[#5C110F] shadow-xs"
              : "text-stone-600 dark:text-stone-300 hover:bg-white/70 dark:hover:bg-white/[0.06]"
          }`}
        >
          <Building2 className="h-3.5 w-3.5" />
          <span>Master Supplier</span>
          <span
            className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
              activeTab === "suppliers"
                ? "bg-white/20 text-white"
                : "bg-black/[0.06] dark:bg-white/[0.08] text-stone-600 dark:text-stone-300"
            }`}
          >
            {data.suppliers.length}
          </span>
        </button>

        <button
          onClick={() => {
            setActiveTab("items");
            setSearchQuery("");
          }}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
            activeTab === "items"
              ? "bg-[#181413] text-white dark:bg-[#5C110F] shadow-xs"
              : "text-stone-600 dark:text-stone-300 hover:bg-white/70 dark:hover:bg-white/[0.06]"
          }`}
        >
          <Package className="h-3.5 w-3.5" />
          <span>Katalog Item Supplier</span>
          <span
            className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
              activeTab === "items"
                ? "bg-white/20 text-white"
                : "bg-black/[0.06] dark:bg-white/[0.08] text-stone-600 dark:text-stone-300"
            }`}
          >
            {data.items.length}
          </span>
        </button>

        <button
          onClick={() => {
            setActiveTab("history");
            setSearchQuery("");
          }}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
            activeTab === "history"
              ? "bg-[#181413] text-white dark:bg-[#5C110F] shadow-xs"
              : "text-stone-600 dark:text-stone-300 hover:bg-white/70 dark:hover:bg-white/[0.06]"
          }`}
        >
          <History className="h-3.5 w-3.5" />
          <span>History Harga</span>
          <span
            className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
              activeTab === "history"
                ? "bg-white/20 text-white"
                : "bg-black/[0.06] dark:bg-white/[0.08] text-stone-600 dark:text-stone-300"
            }`}
          >
            {data.histories.length}
          </span>
        </button>
      </div>

      {/* Toolbar / Filters */}
      <div className="bg-[#F7F5F2] dark:bg-[#221B1A] rounded-[20px] border border-black/[0.06] dark:border-white/[0.08] p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              activeTab === "suppliers"
                ? "Cari nama atau kode supplier..."
                : activeTab === "items"
                ? "Cari nama barang atau supplier..."
                : "Cari riwayat perubahan harga..."
            }
            className="w-full pl-9 pr-4 py-2 bg-white dark:bg-[#191414] border border-black/[0.08] dark:border-white/[0.1] rounded-full text-xs font-medium text-[#181413] dark:text-[#F5F2EE] placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
          />
        </div>

        {activeTab === "suppliers" && (
          <div className="flex items-center gap-2">
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="text-xs font-bold bg-white dark:bg-[#191414] text-[#181413] dark:text-[#F5F2EE] border border-black/[0.08] dark:border-white/[0.1] rounded-full px-3.5 py-2 focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
            >
              <option value="all">Semua Jenis</option>
              <option value="Bahan Baku">Bahan Baku</option>
              <option value="Packaging">Packaging</option>
            </select>
          </div>
        )}

        {activeTab === "items" && (
          <div className="flex items-center gap-2">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="text-xs font-bold bg-white dark:bg-[#191414] text-[#181413] dark:text-[#F5F2EE] border border-black/[0.08] dark:border-white/[0.1] rounded-full px-3.5 py-2 focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
            >
              <option value="all">Semua Kategori</option>
              <option value="Kopi">Kopi</option>
              <option value="Syrup/Flavor">Syrup/Flavor</option>
              <option value="Creamer">Creamer</option>
              <option value="Dairy/Susu">Dairy/Susu</option>
              <option value="Powder">Powder</option>
              <option value="Packaging">Packaging</option>
              <option value="Operasional">Operasional</option>
            </select>
          </div>
        )}
      </div>

      {/* TAB 1: MASTER SUPPLIER */}
      {activeTab === "suppliers" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSuppliers.map((s) => (
            <div
              key={s.id}
              className="bg-white dark:bg-[#191414] rounded-[20px] border border-black/[0.07] dark:border-white/[0.08] p-5 flex flex-col justify-between hover:border-[#5C110F]/30 hover:shadow-md transition"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <span className="px-2 py-0.5 rounded-lg bg-[#5C110F]/10 dark:bg-[#5C110F]/25 border border-[#5C110F]/15 dark:border-[#5C110F]/30 text-[10px] font-black text-[#5C110F] dark:text-[#F09A97] font-mono">
                      {s.code}
                    </span>
                    <h3 className="text-base font-black text-[#181413] dark:text-[#F5F2EE] mt-1.5">{s.name}</h3>
                  </div>

                  <span
                    className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                      s.type === "Bahan Baku"
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                        : "bg-stone-500/10 text-stone-700 dark:text-stone-300 border-stone-500/20"
                    }`}
                  >
                    {s.type}
                  </span>
                </div>

                <p className="text-xs text-stone-500 dark:text-stone-400 mb-4 line-clamp-2">
                  {s.notes || "Supplier resmi terdaftar"}
                </p>

                {/* Detail kontak & kota */}
                <div className="space-y-1.5 text-xs text-stone-600 dark:text-stone-300 mb-4 bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.05] dark:border-white/[0.06] p-3 rounded-xl">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-stone-400" />
                    <span>{s.city || "Bandung"}</span>
                  </div>

                  {s.phone && (
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Phone className="h-3.5 w-3.5 text-stone-400" />
                        <span className="font-mono tabular-nums">{s.phone}</span>
                      </div>
                      <a
                        href={formatWaUrl(s.phone)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
                      >
                        Chat WA
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  )}

                  {s.mapsUrl && (
                    <div className="flex items-center justify-between pt-1.5 border-t border-black/[0.06] dark:border-white/[0.08]">
                      <span className="text-[11px] text-stone-400">Google Maps</span>
                      <a
                        href={s.mapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] font-bold text-[#5C110F] dark:text-[#F09A97] hover:underline inline-flex items-center gap-1"
                      >
                        Buka Peta
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  )}
                </div>
              </div>

              {/* Footer info item yang disediakan */}
              <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between text-xs">
                <span className="text-stone-500 dark:text-stone-400">Item Terdaftar:</span>
                <span className="font-black text-[#181413] dark:text-[#F5F2EE] tabular-nums">
                  {s.items?.length || 0} item barang
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: KATALOG ITEM SUPPLIER */}
      {activeTab === "items" && (
        <div className="bg-white dark:bg-[#191414] rounded-[20px] border border-black/[0.07] dark:border-white/[0.08] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F5F2] dark:bg-[#221B1A] text-stone-600 dark:text-stone-300 font-bold border-b border-black/[0.07] dark:border-white/[0.08]">
                <tr>
                  <th className="py-3.5 px-4">Nama Barang</th>
                  <th className="py-3.5 px-3">Kategori</th>
                  <th className="py-3.5 px-3">Supplier</th>
                  <th className="py-3.5 px-3">Kemasan / Satuan</th>
                  <th className="py-3.5 px-3 text-right">Harga Beli</th>
                  <th className="py-3.5 px-3">Catatan Kemasan</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F7F5F2]/70 dark:hover:bg-white/[0.03] transition">
                    <td className="py-3.5 px-4 font-black text-[#181413] dark:text-[#F5F2EE]">{item.name}</td>
                    <td className="py-3.5 px-3">
                      <span className="px-2 py-0.5 rounded-md bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08] font-semibold text-stone-700 dark:text-stone-300 text-[11px]">
                        {item.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="font-bold text-[#181413] dark:text-[#F5F2EE]">{item.supplier?.name}</div>
                      <div className="text-[10px] text-stone-400 font-mono">
                        {item.supplier?.code}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-stone-600 dark:text-stone-300 font-semibold tabular-nums">
                      {item.qty} {item.unit}
                    </td>
                    <td className="py-3.5 px-3 text-right font-black text-[#181413] dark:text-[#F5F2EE] text-sm tabular-nums">
                      {formatRupiah(item.price)}
                    </td>
                    <td className="py-3.5 px-3 text-stone-500 dark:text-stone-400 text-[11px]">
                      {item.notes ? (
                        <span className="px-2 py-0.5 rounded-md bg-[#5C110F]/[0.06] dark:bg-[#5C110F]/20 text-[#5C110F] dark:text-[#F09A97] font-bold border border-[#5C110F]/15">
                          {item.notes}
                        </span>
                      ) : (
                        "-"
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full">
                        <CheckCircle2 className="h-3 w-3" /> {item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: HISTORY HARGA */}
      {activeTab === "history" && (
        <div className="bg-white dark:bg-[#191414] rounded-[20px] border border-black/[0.07] dark:border-white/[0.08] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F5F2] dark:bg-[#221B1A] text-stone-600 dark:text-stone-300 font-bold border-b border-black/[0.07] dark:border-white/[0.08]">
                <tr>
                  <th className="py-3.5 px-4">Tanggal Catat</th>
                  <th className="py-3.5 px-3">Nama Supplier</th>
                  <th className="py-3.5 px-4">Nama Item</th>
                  <th className="py-3.5 px-3">Satuan</th>
                  <th className="py-3.5 px-3 text-right">Harga</th>
                  <th className="py-3.5 px-3 text-center">Perubahan</th>
                  <th className="py-3.5 px-4">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {filteredHistories.map((h) => (
                  <tr key={h.id} className="hover:bg-[#F7F5F2]/70 dark:hover:bg-white/[0.03] transition">
                    <td className="py-3.5 px-4 text-stone-500 dark:text-stone-400 font-mono tabular-nums">
                      {formatDate(h.date)}
                    </td>
                    <td className="py-3.5 px-3 font-bold text-[#181413] dark:text-[#F5F2EE]">
                      {h.supplier?.name}
                    </td>
                    <td className="py-3.5 px-4 font-black text-[#181413] dark:text-[#F5F2EE]">{h.itemName}</td>
                    <td className="py-3.5 px-3 text-stone-600 dark:text-stone-300 tabular-nums">
                      {h.qty} {h.unit}
                    </td>
                    <td className="py-3.5 px-3 text-right font-black text-[#181413] dark:text-[#F5F2EE] tabular-nums">
                      {formatRupiah(h.price)}
                    </td>
                    <td className="py-3.5 px-3 text-center">
                      {h.priceDiff && h.priceDiff > 0 ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 dark:text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-md tabular-nums">
                          <TrendingUp className="h-3 w-3" /> +{formatRupiah(h.priceDiff)}
                        </span>
                      ) : h.priceDiff && h.priceDiff < 0 ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md tabular-nums">
                          <TrendingDown className="h-3 w-3" /> {formatRupiah(h.priceDiff)}
                        </span>
                      ) : (
                        <span className="text-stone-400 font-mono text-[11px]">-</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-stone-500 dark:text-stone-400 text-[11px]">
                      {h.notes || "Pembaruan rutin"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: TAMBAH SUPPLIER */}
      {isSupplierModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-[#191414] rounded-[24px] max-w-md w-full p-6 shadow-2xl border border-black/[0.08] dark:border-white/[0.1]">
            <h3 className="text-base font-black text-[#181413] dark:text-[#F5F2EE] mb-4 pb-3 border-b border-black/[0.07] dark:border-white/[0.08]">
              Tambah Supplier Baru
            </h3>
            <form onSubmit={handleCreateSupplier} className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">
                    Kode Supplier *
                  </label>
                  <input
                    type="text"
                    required
                    value={supCode}
                    onChange={(e) => setSupCode(e.target.value)}
                    placeholder="Contoh: SPL-008"
                    className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-[#221B1A] text-[#181413] dark:text-[#F5F2EE] placeholder:text-stone-400 border border-black/[0.12] dark:border-white/[0.12] font-mono font-bold uppercase focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">
                    Jenis Supplier *
                  </label>
                  <select
                    value={supType}
                    onChange={(e) => setSupType(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-[#221B1A] text-[#181413] dark:text-[#F5F2EE] border border-black/[0.12] dark:border-white/[0.12] font-semibold focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                  >
                    <option value="Bahan Baku">Bahan Baku</option>
                    <option value="Packaging">Packaging</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">
                  Nama Supplier *
                </label>
                <input
                  type="text"
                  required
                  value={supName}
                  onChange={(e) => setSupName(e.target.value)}
                  placeholder="Contoh: CV Bintang Kopi"
                  className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-[#221B1A] text-[#181413] dark:text-[#F5F2EE] placeholder:text-stone-400 border border-black/[0.12] dark:border-white/[0.12] font-bold focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">
                    WhatsApp (No HP)
                  </label>
                  <input
                    type="text"
                    value={supPhone}
                    onChange={(e) => setSupPhone(e.target.value)}
                    placeholder="0812xxxx"
                    className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-[#221B1A] text-[#181413] dark:text-[#F5F2EE] placeholder:text-stone-400 border border-black/[0.12] dark:border-white/[0.12] font-mono focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">
                    Kota
                  </label>
                  <input
                    type="text"
                    value={supCity}
                    onChange={(e) => setSupCity(e.target.value)}
                    placeholder="Bandung"
                    className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-[#221B1A] text-[#181413] dark:text-[#F5F2EE] placeholder:text-stone-400 border border-black/[0.12] dark:border-white/[0.12] focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">
                  Link Google Maps
                </label>
                <input
                  type="text"
                  value={supMaps}
                  onChange={(e) => setSupMaps(e.target.value)}
                  placeholder="https://maps.google.com/?q=..."
                  className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-[#221B1A] text-[#181413] dark:text-[#F5F2EE] placeholder:text-stone-400 border border-black/[0.12] dark:border-white/[0.12] focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">
                  Catatan
                </label>
                <textarea
                  value={supNotes}
                  onChange={(e) => setSupNotes(e.target.value)}
                  placeholder="Catatan jenis barang atau ketentuan grosir"
                  rows={2}
                  className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-[#221B1A] text-[#181413] dark:text-[#F5F2EE] placeholder:text-stone-400 border border-black/[0.12] dark:border-white/[0.12] focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsSupplierModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-[#F7F5F2] dark:bg-[#221B1A] text-xs font-bold text-stone-700 dark:text-stone-200 hover:bg-stone-200 dark:hover:bg-white/[0.08] transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingSup}
                  className="flex-1 py-2.5 rounded-xl bg-[#5C110F] hover:bg-[#751714] text-white text-xs font-bold transition shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {submittingSup ? "Menyimpan..." : "Simpan Supplier"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: TAMBAH ITEM SUPPLIER */}
      {isItemModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-[#191414] rounded-[24px] max-w-md w-full p-6 shadow-2xl border border-black/[0.08] dark:border-white/[0.1]">
            <h3 className="text-base font-black text-[#181413] dark:text-[#F5F2EE] mb-4 pb-3 border-b border-black/[0.07] dark:border-white/[0.08]">
              Tambah Item Katalog Supplier
            </h3>
            <form onSubmit={handleCreateItem} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">
                  Pilih Supplier *
                </label>
                <select
                  required
                  value={itemSupplierId}
                  onChange={(e) => setItemSupplierId(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-[#221B1A] text-[#181413] dark:text-[#F5F2EE] border border-black/[0.12] dark:border-white/[0.12] font-bold focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                >
                  {data.suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} - {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">
                    Kategori *
                  </label>
                  <select
                    value={itemCategory}
                    onChange={(e) => setItemCategory(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-[#221B1A] text-[#181413] dark:text-[#F5F2EE] border border-black/[0.12] dark:border-white/[0.12] font-semibold focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                  >
                    <option value="Kopi">Kopi</option>
                    <option value="Syrup/Flavor">Syrup/Flavor</option>
                    <option value="Creamer">Creamer</option>
                    <option value="Dairy/Susu">Dairy/Susu</option>
                    <option value="Powder">Powder</option>
                    <option value="Packaging">Packaging</option>
                    <option value="Operasional">Operasional</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">
                    Satuan *
                  </label>
                  <select
                    value={itemUnit}
                    onChange={(e) => setItemUnit(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-[#221B1A] text-[#181413] dark:text-[#F5F2EE] border border-black/[0.12] dark:border-white/[0.12] font-semibold focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                  >
                    <option value="Kg">Kg</option>
                    <option value="L">Liter (L)</option>
                    <option value="Pcs">Pcs</option>
                    <option value="Pack">Pack</option>
                    <option value="Karton">Karton</option>
                    <option value="Bal">Bal</option>
                    <option value="Lembar">Lembar</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">
                  Nama Item / Barang *
                </label>
                <input
                  type="text"
                  required
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder="Contoh: Susu UHT Diamond Plain"
                  className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-[#221B1A] text-[#181413] dark:text-[#F5F2EE] placeholder:text-stone-400 border border-black/[0.12] dark:border-white/[0.12] font-bold focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">
                    Isi / Qty *
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={itemQty}
                    onChange={(e) => setItemQty(e.target.value)}
                    placeholder="1"
                    className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-[#221B1A] text-[#181413] dark:text-[#F5F2EE] placeholder:text-stone-400 border border-black/[0.12] dark:border-white/[0.12] font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">
                    Harga Beli (Rp) *
                  </label>
                  <input
                    type="number"
                    required
                    value={itemPrice}
                    onChange={(e) => setItemPrice(e.target.value)}
                    placeholder="Contoh: 19500"
                    className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-[#221B1A] text-[#181413] dark:text-[#F5F2EE] placeholder:text-stone-400 border border-black/[0.12] dark:border-white/[0.12] font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">
                  Catatan Kemasan / Grosir
                </label>
                <input
                  type="text"
                  value={itemNotes}
                  onChange={(e) => setItemNotes(e.target.value)}
                  placeholder="Contoh: Per 12 Pcs, Per 100 Pcs"
                  className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-[#221B1A] text-[#181413] dark:text-[#F5F2EE] placeholder:text-stone-400 border border-black/[0.12] dark:border-white/[0.12] focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsItemModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-[#F7F5F2] dark:bg-[#221B1A] text-xs font-bold text-stone-700 dark:text-stone-200 hover:bg-stone-200 dark:hover:bg-white/[0.08] transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingItem}
                  className="flex-1 py-2.5 rounded-xl bg-[#5C110F] hover:bg-[#751714] text-white text-xs font-bold transition shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {submittingItem ? "Menyimpan..." : "Simpan Item"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
