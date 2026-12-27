"use client";

import { useEffect, useState } from "react";
import { formatRupiah, formatDate } from "@/lib/format";
import {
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
  X,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

const DARK_OPTION_STYLE = { backgroundColor: "#2B0707", color: "#FBF7F4" };
const OXBLOOD_BG = {
  background:
    "radial-gradient(ellipse 90% 70% at 22% 12%, #5E1210 0%, #340908 48%, #210505 100%)",
};

function formatWaUrl(phone: string) {
  let clean = (phone || "").replace(/[^0-9]/g, "");
  if (clean.startsWith("0")) {
    clean = "62" + clean.slice(1);
  } else if (clean.startsWith("8")) {
    clean = "62" + clean;
  }
  return `https://api.whatsapp.com/send?phone=${clean}`;
}

export default function SuppliersPage() {
  const [activeTab, setActiveTab] = useState<"suppliers" | "items" | "history">(
    "suppliers"
  );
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
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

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
      const res = await fetch("/api/suppliers", { cache: "no-store" });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        alert(json?.error || "Gagal memuat data supplier");
        return;
      }
      if (json) {
        setData(json);
        if (json.suppliers?.length > 0 && !itemSupplierId) {
          setItemSupplierId(json.suppliers[0].id);
        }
      }
    } catch (err) {
      console.error("Failed to load suppliers:", err);
      alert("Gagal terhubung ke server saat memuat data supplier");
    } finally {
      setLoading(false);
    }
  };

  const resetSupplierForm = () => {
    setSupCode("");
    setSupName("");
    setSupPhone("");
    setSupCity("Bandung");
    setSupType("Bahan Baku");
    setSupMaps("");
    setSupNotes("");
  };

  const closeSupplierModal = () => {
    setIsSupplierModalOpen(false);
    resetSupplierForm();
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
        const err = await res.json().catch(() => null);
        throw new Error(err?.error || "Gagal membuat supplier");
      }

      closeSupplierModal();
      loadData();
    } catch (err: any) {
      alert(err?.message || "Gagal membuat supplier");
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
        const err = await res.json().catch(() => null);
        throw new Error(err?.error || "Gagal menambah item supplier");
      }

      setIsItemModalOpen(false);
      setItemName("");
      setItemQty("1");
      setItemPrice("");
      setItemNotes("");
      loadData();
    } catch (err: any) {
      alert(err?.message || "Gagal menambah item supplier");
    } finally {
      setSubmittingItem(false);
    }
  };

  // Filtered lists
  const filteredSuppliers = data.suppliers.filter((s) => {
    const q = searchQuery.toLowerCase();
    const matchSearch =
      !searchQuery.trim() ||
      (s.name || "").toLowerCase().includes(q) ||
      (s.code || "").toLowerCase().includes(q);
    const matchType = selectedType === "all" || s.type === selectedType;
    return matchSearch && matchType;
  });

  const filteredItems = data.items.filter((item) => {
    const q = searchQuery.toLowerCase();
    const matchSearch =
      !searchQuery.trim() ||
      (item.name || "").toLowerCase().includes(q) ||
      (item.supplier?.name || "").toLowerCase().includes(q);
    const matchCat =
      selectedCategory === "all" || item.category === selectedCategory;
    return matchSearch && matchCat;
  });

  const filteredHistories = data.histories.filter((h) => {
    const q = searchQuery.toLowerCase();
    return (
      !searchQuery.trim() ||
      (h.itemName || "").toLowerCase().includes(q) ||
      (h.supplier?.name || "").toLowerCase().includes(q)
    );
  });

  const toggleExpand = (key: string) => {
    setExpandedKey((prev) => (prev === key ? null : key));
  };

  return (
    <div
      className="-mx-4 -mt-6 -mb-20 px-4 pt-5 pb-28 sm:-mx-6 sm:px-6 md:-mx-8 md:-mt-7 md:-mb-8 md:px-7 md:pt-6 md:pb-10 min-h-[calc(100vh-56px)] text-[#FBF7F4] space-y-5"
      style={OXBLOOD_BG}
    >
      {/* Slim 1-row Toolbar */}
      <div className="flex items-center justify-between gap-3 border-b border-white/15 pb-3.5">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#FBF7F4] truncate">
            Supplier &amp; Vendor
          </h1>
          <p className="text-[11px] sm:text-xs text-white/65 truncate mt-0.5">
            Vendor bahan baku, katalog harga, dan riwayat fluktuasi
          </p>
        </div>

        {activeTab === "suppliers" && (
          <button
            type="button"
            onClick={() => setIsSupplierModalOpen(true)}
            className="shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] font-bold text-xs transition cursor-pointer"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>Tambah</span>
          </button>
        )}

        {activeTab === "items" && (
          <button
            type="button"
            onClick={() => setIsItemModalOpen(true)}
            className="shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] font-bold text-xs transition cursor-pointer"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>Tambah Item</span>
          </button>
        )}
      </div>

      {/* Hairline Stat Strip */}
      <div className="grid grid-cols-3 divide-x divide-white/15 border-b border-white/15 pb-4">
        <div className="pr-3">
          <div className="text-[10px] sm:text-xs text-white/60 font-semibold uppercase tracking-wide">
            Supplier
          </div>
          <div className="text-lg sm:text-2xl font-black text-[#FBF7F4] tabular-nums mt-0.5">
            {data.suppliers.length}
          </div>
        </div>
        <div className="px-3">
          <div className="text-[10px] sm:text-xs text-white/60 font-semibold uppercase tracking-wide">
            Item Katalog
          </div>
          <div className="text-lg sm:text-2xl font-black text-emerald-300 tabular-nums mt-0.5">
            {data.items.length}
          </div>
        </div>
        <div className="pl-3">
          <div className="text-[10px] sm:text-xs text-white/60 font-semibold uppercase tracking-wide">
            Riwayat Harga
          </div>
          <div className="text-lg sm:text-2xl font-black text-amber-200 tabular-nums mt-0.5">
            {data.histories.length}
          </div>
        </div>
      </div>

      {/* 1-Line Horizontal Underline Tabs */}
      <div className="grid grid-cols-3 sm:flex sm:w-fit border-b border-white/15">
        <button
          type="button"
          onClick={() => {
            setActiveTab("suppliers");
            setSearchQuery("");
            setExpandedKey(null);
          }}
          className={`flex items-center justify-center sm:justify-start gap-1.5 px-2 sm:px-4 py-2.5 text-xs font-bold whitespace-nowrap transition cursor-pointer border-b-2 -mb-px ${
            activeTab === "suppliers"
              ? "border-white text-[#FBF7F4]"
              : "border-transparent text-white/60 hover:text-white/90"
          }`}
        >
          <Building2 className="h-3.5 w-3.5 shrink-0" />
          <span>Supplier</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("items");
            setSearchQuery("");
            setExpandedKey(null);
          }}
          className={`flex items-center justify-center sm:justify-start gap-1.5 px-2 sm:px-4 py-2.5 text-xs font-bold whitespace-nowrap transition cursor-pointer border-b-2 -mb-px ${
            activeTab === "items"
              ? "border-white text-[#FBF7F4]"
              : "border-transparent text-white/60 hover:text-white/90"
          }`}
        >
          <Package className="h-3.5 w-3.5 shrink-0" />
          <span>Katalog</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("history");
            setSearchQuery("");
            setExpandedKey(null);
          }}
          className={`flex items-center justify-center sm:justify-start gap-1.5 px-2 sm:px-4 py-2.5 text-xs font-bold whitespace-nowrap transition cursor-pointer border-b-2 -mb-px ${
            activeTab === "history"
              ? "border-white text-[#FBF7F4]"
              : "border-transparent text-white/60 hover:text-white/90"
          }`}
        >
          <History className="h-3.5 w-3.5 shrink-0" />
          <span>Riwayat</span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white/45" />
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
            className="w-full pl-9 pr-4 py-2 bg-white/[0.08] border border-white/15 rounded-lg text-xs font-medium text-[#FBF7F4] placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40"
          />
        </div>

        {activeTab === "suppliers" && (
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="text-xs font-bold bg-white/[0.08] text-[#FBF7F4] border border-white/15 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40 sm:w-44"
          >
            <option value="all" style={DARK_OPTION_STYLE}>
              Semua Jenis
            </option>
            <option value="Bahan Baku" style={DARK_OPTION_STYLE}>
              Bahan Baku
            </option>
            <option value="Packaging" style={DARK_OPTION_STYLE}>
              Packaging
            </option>
          </select>
        )}

        {activeTab === "items" && (
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="text-xs font-bold bg-white/[0.08] text-[#FBF7F4] border border-white/15 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40 sm:w-48"
          >
            <option value="all" style={DARK_OPTION_STYLE}>
              Semua Kategori
            </option>
            <option value="Kopi" style={DARK_OPTION_STYLE}>
              Kopi
            </option>
            <option value="Syrup/Flavor" style={DARK_OPTION_STYLE}>
              Syrup/Flavor
            </option>
            <option value="Creamer" style={DARK_OPTION_STYLE}>
              Creamer
            </option>
            <option value="Dairy/Susu" style={DARK_OPTION_STYLE}>
              Dairy/Susu
            </option>
            <option value="Powder" style={DARK_OPTION_STYLE}>
              Powder
            </option>
            <option value="Packaging" style={DARK_OPTION_STYLE}>
              Packaging
            </option>
            <option value="Operasional" style={DARK_OPTION_STYLE}>
              Operasional
            </option>
          </select>
        )}
      </div>

      {/* TAB 1: MASTER SUPPLIER (compact per-row list + Detail toggle) */}
      {activeTab === "suppliers" && (
        <div className="bg-[#1C0505]/65 backdrop-blur-sm rounded-xl border border-white/15 overflow-hidden">
          {loading ? (
            <div className="py-12 text-center text-xs text-white/55">
              Memuat data supplier...
            </div>
          ) : filteredSuppliers.length === 0 ? (
            <div className="py-12 text-center text-xs text-white/55">
              Belum ada supplier yang cocok.
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {filteredSuppliers.map((s) => {
                const key = `sup-${s.id}`;
                const isExpanded = expandedKey === key;
                const hasPhone =
                  (s.phone || "").replace(/[^0-9]/g, "").length > 0;

                return (
                  <div key={s.id} className="transition hover:bg-white/[0.04]">
                    <div className="px-3.5 py-2.5 flex items-center gap-2.5">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[10px] font-mono font-bold text-amber-200 bg-amber-400/15 border border-amber-300/30 px-1.5 py-0.5 rounded-md shrink-0">
                            {s.code}
                          </span>
                          <span className="text-sm font-bold text-[#FBF7F4] truncate">
                            {s.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-white/60 mt-0.5">
                          <span className="truncate">{s.city || "Bandung"}</span>
                          <span className="text-white/25">•</span>
                          <span className="whitespace-nowrap tabular-nums">
                            {s.items?.length || 0} item
                          </span>
                        </div>
                      </div>

                      <span
                        className={`hidden sm:inline-flex text-[10px] font-bold px-2 py-0.5 rounded-md border whitespace-nowrap shrink-0 ${
                          s.type === "Bahan Baku"
                            ? "bg-emerald-500/15 text-emerald-200 border-emerald-400/30"
                            : "bg-white/10 text-white/80 border-white/20"
                        }`}
                      >
                        {s.type}
                      </span>

                      <button
                        type="button"
                        onClick={() => toggleExpand(key)}
                        className="shrink-0 px-2 py-1.5 rounded-lg border border-white/15 bg-white/[0.06] hover:bg-white/[0.12] text-[11px] font-semibold text-white/85 flex items-center gap-1 transition cursor-pointer"
                      >
                        <span>Detail</span>
                        {isExpanded ? (
                          <ChevronUp className="h-3 w-3" />
                        ) : (
                          <ChevronDown className="h-3 w-3" />
                        )}
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="px-3.5 pb-3 pt-2.5 bg-black/20 border-t border-white/10 space-y-2.5 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md border whitespace-nowrap ${
                              s.type === "Bahan Baku"
                                ? "bg-emerald-500/15 text-emerald-200 border-emerald-400/30"
                                : "bg-white/10 text-white/80 border-white/20"
                            }`}
                          >
                            {s.type}
                          </span>
                          <span className="inline-flex items-center gap-1 text-white/70">
                            <MapPin className="h-3 w-3 text-white/45" />
                            {s.city || "Bandung"}
                          </span>
                        </div>

                        {s.notes && (
                          <div className="p-2 rounded-lg bg-white/[0.05] border border-white/10 text-white/75 text-[11px]">
                            {s.notes}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {hasPhone && (
                            <a
                              href={formatWaUrl(s.phone)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-100 border border-emerald-400/30 text-[11px] font-bold transition"
                            >
                              <Phone className="h-3 w-3" />
                              <span className="font-mono">{s.phone}</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}

                          {s.mapsUrl && (
                            <a
                              href={s.mapsUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] text-[#FBF7F4] border border-white/20 text-[11px] font-bold transition"
                            >
                              <MapPin className="h-3 w-3" />
                              Buka Peta
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: KATALOG ITEM SUPPLIER (compact per-row list + Detail toggle) */}
      {activeTab === "items" && (
        <div className="bg-[#1C0505]/65 backdrop-blur-sm rounded-xl border border-white/15 overflow-hidden">
          {loading ? (
            <div className="py-12 text-center text-xs text-white/55">
              Memuat katalog item...
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="py-12 text-center text-xs text-white/55">
              Tidak ada item katalog yang cocok.
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {filteredItems.map((item) => {
                const key = `item-${item.id}`;
                const isExpanded = expandedKey === key;

                return (
                  <div
                    key={item.id}
                    className="transition hover:bg-white/[0.04]"
                  >
                    <div className="px-3.5 py-2.5 flex items-center gap-2.5">
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold text-[#FBF7F4] truncate">
                          {item.name}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-white/60 mt-0.5 min-w-0">
                          <span className="truncate">
                            {item.supplier?.name || "-"}
                          </span>
                          <span className="text-white/25">•</span>
                          <span className="whitespace-nowrap tabular-nums">
                            {item.qty} {item.unit}
                          </span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-sm font-black text-amber-200 tabular-nums whitespace-nowrap">
                          {formatRupiah(item.price)}
                        </div>
                        <div className="hidden sm:block text-[10px] text-white/55 whitespace-nowrap">
                          {item.category}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleExpand(key)}
                        className="shrink-0 px-2 py-1.5 rounded-lg border border-white/15 bg-white/[0.06] hover:bg-white/[0.12] text-[11px] font-semibold text-white/85 flex items-center gap-1 transition cursor-pointer"
                      >
                        <span>Detail</span>
                        {isExpanded ? (
                          <ChevronUp className="h-3 w-3" />
                        ) : (
                          <ChevronDown className="h-3 w-3" />
                        )}
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="px-3.5 pb-3 pt-2.5 bg-black/20 border-t border-white/10 text-xs grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        <div>
                          <div className="text-[10px] text-white/50 uppercase font-semibold">
                            Kategori
                          </div>
                          <span className="inline-block mt-0.5 px-2 py-0.5 rounded-md bg-white/[0.08] border border-white/15 text-[11px] font-semibold whitespace-nowrap">
                            {item.category}
                          </span>
                        </div>
                        <div>
                          <div className="text-[10px] text-white/50 uppercase font-semibold">
                            Supplier
                          </div>
                          <div className="text-white/90 font-semibold mt-0.5">
                            {item.supplier?.name || "-"}
                          </div>
                          <div className="text-[10px] text-white/45 font-mono">
                            {item.supplier?.code || ""}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-white/50 uppercase font-semibold">
                            Status
                          </div>
                          <span className="inline-block mt-0.5 px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/30 text-emerald-200 text-[10px] font-bold whitespace-nowrap">
                            {item.status}
                          </span>
                        </div>
                        <div className="col-span-2 sm:col-span-1">
                          <div className="text-[10px] text-white/50 uppercase font-semibold">
                            Catatan
                          </div>
                          <div className="text-white/75 text-[11px] mt-0.5">
                            {item.notes || "-"}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: HISTORY HARGA (compact per-row list + Detail toggle) */}
      {activeTab === "history" && (
        <div className="bg-[#1C0505]/65 backdrop-blur-sm rounded-xl border border-white/15 overflow-hidden">
          {loading ? (
            <div className="py-12 text-center text-xs text-white/55">
              Memuat riwayat harga...
            </div>
          ) : filteredHistories.length === 0 ? (
            <div className="py-12 text-center text-xs text-white/55">
              Belum ada riwayat perubahan harga.
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {filteredHistories.map((h) => {
                const key = `hist-${h.id}`;
                const isExpanded = expandedKey === key;

                return (
                  <div key={h.id} className="transition hover:bg-white/[0.04]">
                    <div className="px-3.5 py-2.5 flex items-center gap-2.5">
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold text-[#FBF7F4] truncate">
                          {h.itemName}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-white/60 mt-0.5 tabular-nums">
                          <span className="font-mono whitespace-nowrap">
                            {formatDate(h.date)}
                          </span>
                          <span className="text-white/25">•</span>
                          <span className="truncate">
                            {h.supplier?.name || "-"}
                          </span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-sm font-black text-[#FBF7F4] tabular-nums whitespace-nowrap">
                          {formatRupiah(h.price)}
                        </div>
                        {h.priceDiff && h.priceDiff > 0 ? (
                          <div className="inline-flex items-center gap-0.5 text-[10px] font-bold text-rose-200 tabular-nums whitespace-nowrap">
                            <TrendingUp className="h-3 w-3" />+
                            {formatRupiah(h.priceDiff)}
                          </div>
                        ) : h.priceDiff && h.priceDiff < 0 ? (
                          <div className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-200 tabular-nums whitespace-nowrap">
                            <TrendingDown className="h-3 w-3" />
                            {formatRupiah(h.priceDiff)}
                          </div>
                        ) : (
                          <div className="text-[10px] text-white/45 font-mono">
                            Awal
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleExpand(key)}
                        className="shrink-0 px-2 py-1.5 rounded-lg border border-white/15 bg-white/[0.06] hover:bg-white/[0.12] text-[11px] font-semibold text-white/85 flex items-center gap-1 transition cursor-pointer"
                      >
                        <span>Detail</span>
                        {isExpanded ? (
                          <ChevronUp className="h-3 w-3" />
                        ) : (
                          <ChevronDown className="h-3 w-3" />
                        )}
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="px-3.5 pb-3 pt-2.5 bg-black/20 border-t border-white/10 text-xs grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        <div>
                          <div className="text-[10px] text-white/50 uppercase font-semibold">
                            Satuan
                          </div>
                          <div className="text-white/90 font-semibold tabular-nums mt-0.5">
                            {h.qty} {h.unit}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-white/50 uppercase font-semibold">
                            Supplier
                          </div>
                          <div className="text-white/90 font-semibold mt-0.5">
                            {h.supplier?.name || "-"}
                          </div>
                        </div>
                        <div className="col-span-2 sm:col-span-1">
                          <div className="text-[10px] text-white/50 uppercase font-semibold">
                            Keterangan
                          </div>
                          <div className="text-white/75 text-[11px] mt-0.5">
                            {h.notes || "Pembaruan rutin"}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MODAL: TAMBAH SUPPLIER */}
      {isSupplierModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-[#3f0e0b] text-[#FBF7F4] rounded-xl max-w-md w-full max-h-[90vh] flex flex-col shadow-2xl border border-white/15 overflow-hidden">
            {/* Sticky Header */}
            <div className="px-5 py-4 flex items-center justify-between border-b border-white/15 bg-black/20 shrink-0">
              <h3 className="text-base font-black text-[#FBF7F4]">
                Tambah Supplier Baru
              </h3>
              <button
                type="button"
                onClick={closeSupplierModal}
                className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              id="supplier-form"
              onSubmit={handleCreateSupplier}
              className="p-5 space-y-3.5 overflow-y-auto flex-1"
            >
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-bold text-white/80 block mb-1.5">
                    Kode Supplier *
                  </label>
                  <input
                    type="text"
                    required
                    value={supCode}
                    onChange={(e) => setSupCode(e.target.value)}
                    placeholder="SPL-008"
                    className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 border border-white/15 font-mono font-bold uppercase focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-white/80 block mb-1.5">
                    Jenis Supplier *
                  </label>
                  <select
                    value={supType}
                    onChange={(e) => setSupType(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] border border-white/15 font-semibold focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40"
                  >
                    <option value="Bahan Baku" style={DARK_OPTION_STYLE}>
                      Bahan Baku
                    </option>
                    <option value="Packaging" style={DARK_OPTION_STYLE}>
                      Packaging
                    </option>
                    <option value="Lainnya" style={DARK_OPTION_STYLE}>
                      Lainnya
                    </option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-white/80 block mb-1.5">
                  Nama Supplier *
                </label>
                <input
                  type="text"
                  required
                  value={supName}
                  onChange={(e) => setSupName(e.target.value)}
                  placeholder="Contoh: CV Bintang Kopi"
                  className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 border border-white/15 font-bold focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-bold text-white/80 block mb-1.5">
                    WhatsApp (No HP)
                  </label>
                  <input
                    type="text"
                    value={supPhone}
                    onChange={(e) => setSupPhone(e.target.value)}
                    placeholder="0812xxxx"
                    className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 border border-white/15 font-mono focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-white/80 block mb-1.5">
                    Kota
                  </label>
                  <input
                    type="text"
                    value={supCity}
                    onChange={(e) => setSupCity(e.target.value)}
                    placeholder="Bandung"
                    className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 border border-white/15 focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-white/80 block mb-1.5">
                  Link Google Maps
                </label>
                <input
                  type="text"
                  value={supMaps}
                  onChange={(e) => setSupMaps(e.target.value)}
                  placeholder="https://maps.google.com/?q=..."
                  className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 border border-white/15 focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-white/80 block mb-1.5">
                  Catatan
                </label>
                <textarea
                  value={supNotes}
                  onChange={(e) => setSupNotes(e.target.value)}
                  placeholder="Catatan jenis barang atau ketentuan grosir"
                  rows={2}
                  className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 border border-white/15 focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40"
                />
              </div>
            </form>

            {/* Sticky Footer */}
            <div className="px-5 py-3.5 flex gap-2.5 border-t border-white/15 bg-black/20 shrink-0">
              <button
                type="button"
                onClick={closeSupplierModal}
                className="flex-1 py-2.5 rounded-lg border border-white/20 bg-white/[0.08] hover:bg-white/[0.15] text-xs font-bold text-[#FBF7F4] transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                form="supplier-form"
                disabled={submittingSup}
                className="flex-1 py-2.5 rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] text-xs font-bold transition cursor-pointer disabled:opacity-50"
              >
                {submittingSup ? "Menyimpan..." : "Simpan Supplier"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: TAMBAH ITEM SUPPLIER */}
      {isItemModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-[#3f0e0b] text-[#FBF7F4] rounded-xl max-w-md w-full max-h-[90vh] flex flex-col shadow-2xl border border-white/15 overflow-hidden">
            {/* Sticky Header */}
            <div className="px-5 py-4 flex items-center justify-between border-b border-white/15 bg-black/20 shrink-0">
              <h3 className="text-base font-black text-[#FBF7F4]">
                Tambah Item Katalog Supplier
              </h3>
              <button
                type="button"
                onClick={() => setIsItemModalOpen(false)}
                className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              id="supplier-item-form"
              onSubmit={handleCreateItem}
              className="p-5 space-y-3.5 overflow-y-auto flex-1"
            >
              <div>
                <label className="text-xs font-bold text-white/80 block mb-1.5">
                  Pilih Supplier *
                </label>
                <select
                  required
                  value={itemSupplierId}
                  onChange={(e) => setItemSupplierId(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] border border-white/15 font-bold focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40"
                >
                  {data.suppliers.map((s) => (
                    <option key={s.id} value={s.id} style={DARK_OPTION_STYLE}>
                      {s.code} - {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-bold text-white/80 block mb-1.5">
                    Kategori *
                  </label>
                  <select
                    value={itemCategory}
                    onChange={(e) => setItemCategory(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] border border-white/15 font-semibold focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40"
                  >
                    <option value="Bahan Baku" style={DARK_OPTION_STYLE}>
                      Bahan Baku
                    </option>
                    <option value="Kopi" style={DARK_OPTION_STYLE}>
                      Kopi
                    </option>
                    <option value="Syrup/Flavor" style={DARK_OPTION_STYLE}>
                      Syrup/Flavor
                    </option>
                    <option value="Creamer" style={DARK_OPTION_STYLE}>
                      Creamer
                    </option>
                    <option value="Dairy/Susu" style={DARK_OPTION_STYLE}>
                      Dairy/Susu
                    </option>
                    <option value="Powder" style={DARK_OPTION_STYLE}>
                      Powder
                    </option>
                    <option value="Packaging" style={DARK_OPTION_STYLE}>
                      Packaging
                    </option>
                    <option value="Operasional" style={DARK_OPTION_STYLE}>
                      Operasional
                    </option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-white/80 block mb-1.5">
                    Satuan *
                  </label>
                  <select
                    value={itemUnit}
                    onChange={(e) => setItemUnit(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] border border-white/15 font-semibold focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40"
                  >
                    <option value="Kg" style={DARK_OPTION_STYLE}>
                      Kg
                    </option>
                    <option value="L" style={DARK_OPTION_STYLE}>
                      Liter (L)
                    </option>
                    <option value="Pcs" style={DARK_OPTION_STYLE}>
                      Pcs
                    </option>
                    <option value="Pack" style={DARK_OPTION_STYLE}>
                      Pack
                    </option>
                    <option value="Karton" style={DARK_OPTION_STYLE}>
                      Karton
                    </option>
                    <option value="Bal" style={DARK_OPTION_STYLE}>
                      Bal
                    </option>
                    <option value="Lembar" style={DARK_OPTION_STYLE}>
                      Lembar
                    </option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-white/80 block mb-1.5">
                  Nama Item / Barang *
                </label>
                <input
                  type="text"
                  required
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder="Contoh: Susu UHT Diamond Plain"
                  className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 border border-white/15 font-bold focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-bold text-white/80 block mb-1.5">
                    Isi / Qty *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={itemQty}
                    onChange={(e) => setItemQty(e.target.value)}
                    placeholder="1"
                    className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 border border-white/15 font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-white/80 block mb-1.5">
                    Harga Beli (Rp) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={itemPrice}
                    onChange={(e) => setItemPrice(e.target.value)}
                    placeholder="Contoh: 19500"
                    className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 border border-white/15 font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-white/80 block mb-1.5">
                  Catatan Kemasan
                </label>
                <input
                  type="text"
                  value={itemNotes}
                  onChange={(e) => setItemNotes(e.target.value)}
                  placeholder="Contoh: 1 karton isi 12 liter"
                  className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 border border-white/15 focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40"
                />
              </div>
            </form>

            {/* Sticky Footer */}
            <div className="px-5 py-3.5 flex gap-2.5 border-t border-white/15 bg-black/20 shrink-0">
              <button
                type="button"
                onClick={() => setIsItemModalOpen(false)}
                className="flex-1 py-2.5 rounded-lg border border-white/20 bg-white/[0.08] hover:bg-white/[0.15] text-xs font-bold text-[#FBF7F4] transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                form="supplier-item-form"
                disabled={submittingItem}
                className="flex-1 py-2.5 rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] text-xs font-bold transition cursor-pointer disabled:opacity-50"
              >
                {submittingItem ? "Menyimpan..." : "Simpan Item"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
