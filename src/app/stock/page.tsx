"use client";

import { useEffect, useRef, useState } from "react";
import { formatDateTime, formatDate, formatRupiah } from "@/lib/format";
import {
  AlertTriangle,
  Plus,
  Calendar,
  X,
  RefreshCw,
  Edit2,
  Trash2,
  CheckCircle2,
  PackagePlus,
  Package,
  Sparkles,
  Search,
  ClipboardCheck,
  Calculator,
  History,
  TrendingUp,
  TrendingDown,
  Building2,
  MessageSquare,
  ChevronDown,
} from "lucide-react";
import LowStockWhatsAppModal from "@/components/LowStockWhatsAppModal";

const DARK_OPTION_STYLE = { backgroundColor: "#2B0707", color: "#FBF7F4" };

const RAW_CATEGORIES = [
  "Kopi",
  "Sweetener / Gula / Pemanis",
  "Dairy/Susu",
  "Sirup & Flavour",
  "Kemasan & Packaging",
  "Topping & Tambahan",
  "Bahan Minuman",
  "Lainnya",
];

function getLocalDateString(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function StockManagementPage() {
  const [activeTab, setActiveTab] = useState<"raw_materials" | "stock_opname" | "products">("raw_materials");
  const [isLowStockWaOpen, setIsLowStockWaOpen] = useState(false);
  const [isAddRawOpen, setIsAddRawOpen] = useState(false);
  const [expandedRawId, setExpandedRawId] = useState<string | null>(null);
  const [expandedProdId, setExpandedProdId] = useState<string | null>(null);
  const isFirstFilterRender = useRef(true);

  // ==========================================
  // 1. STATE INVENTORY BAHAN BAKU & VENDOR PRICING
  // ==========================================
  const [rawMaterialsData, setRawMaterialsData] = useState<{
    materials: any[];
    allMaterials?: any[];
    lowStockMaterials?: any[];
    totalCount: number;
    lowStockCount: number;
    totalInventoryValue: number;
  }>({
    materials: [],
    allMaterials: [],
    lowStockMaterials: [],
    totalCount: 0,
    lowStockCount: 0,
    totalInventoryValue: 0,
  });
  const [loadingRaw, setLoadingRaw] = useState(false);
  const [rawSearchQuery, setRawSearchQuery] = useState("");
  const [rawCategoryFilter, setRawCategoryFilter] = useState("all");

  // Suppliers & Price Fluctuation state
  const [suppliersList, setSuppliersList] = useState<any[]>([]);
  const [restockSupplier, setRestockSupplier] = useState("");
  const [restockPurchasePrice, setRestockPurchasePrice] = useState("");
  const [restockCostMethod, setRestockCostMethod] = useState<"average" | "latest">("average");
  const [restockRecordCash, setRestockRecordCash] = useState(false);
  const [restockExpiryDate, setRestockExpiryDate] = useState("");

  // Pack Purchasing & Conversion state
  const [restockInputMode, setRestockInputMode] = useState<"pack" | "base">("pack");
  const [restockPackQty, setRestockPackQty] = useState("1");
  const [restockPackPrice, setRestockPackPrice] = useState("");
  const [restockPackSize, setRestockPackSize] = useState("1000");
  const [restockBuyUnit, setRestockBuyUnit] = useState("pack");

  // Price History Modal state
  const [isPriceHistoryOpen, setIsPriceHistoryOpen] = useState(false);
  const [selectedRawForPriceHistory, setSelectedRawForPriceHistory] = useState<any | null>(null);
  const [priceHistories, setPriceHistories] = useState<any[]>([]);
  const [loadingPriceHistory, setLoadingPriceHistory] = useState(false);

  // Form Inline "Input Bahan Baru" (default collapsed)
  const [newRawName, setNewRawName] = useState("");
  const [newRawCategory, setNewRawCategory] = useState("Kopi");
  const [newRawStock, setNewRawStock] = useState("0");
  const [newRawUnit, setNewRawUnit] = useState("gram");
  const [newRawNotes, setNewRawNotes] = useState("");
  const [newRawBuyUnit, setNewRawBuyUnit] = useState("pack");
  const [newRawPackSize, setNewRawPackSize] = useState("1000");
  const [newRawPackPrice, setNewRawPackPrice] = useState("");
  const [submittingNewRaw, setSubmittingNewRaw] = useState(false);

  // Modal "Restok Bahan"
  const [isRestockRawOpen, setIsRestockRawOpen] = useState(false);
  const [selectedRawForRestock, setSelectedRawForRestock] = useState<any | null>(null);
  const [restockRawQty, setRestockRawQty] = useState("10");
  const [restockRawDate, setRestockRawDate] = useState(() => getLocalDateString());
  const [restockRawNotes, setRestockRawNotes] = useState("");
  const [submittingRestockRaw, setSubmittingRestockRaw] = useState(false);
  const [rawRestockHistory, setRawRestockHistory] = useState<any[]>([]);
  const [loadingRestockHistory, setLoadingRestockHistory] = useState(false);

  // Modal Edit Detail Bahan Baku
  const [isEditRawModalOpen, setIsEditRawModalOpen] = useState(false);
  const [editingRaw, setEditingRaw] = useState<any | null>(null);
  const [editRawName, setEditRawName] = useState("");
  const [editRawCategory, setEditRawCategory] = useState("Bahan Minuman");
  const [editRawUnit, setEditRawUnit] = useState("gram");
  const [editRawMinStock, setEditRawMinStock] = useState("10");
  const [editRawCostPerUnit, setEditRawCostPerUnit] = useState("0");
  const [editRawSupplier, setEditRawSupplier] = useState("");
  const [editRawBuyUnit, setEditRawBuyUnit] = useState("pack");
  const [editRawPackSize, setEditRawPackSize] = useState("1000");
  const [editRawPackPrice, setEditRawPackPrice] = useState("");
  const [submittingEditRaw, setSubmittingEditRaw] = useState(false);

  // ==========================================
  // 2. STATE STOCK OPNAME
  // ==========================================
  const [opnameRawId, setOpnameRawId] = useState("");
  const [opnamePhysicalStock, setOpnamePhysicalStock] = useState("");
  const [opnameDate, setOpnameDate] = useState(() => getLocalDateString());
  const [opnameNotes, setOpnameNotes] = useState("");
  const [submittingOpname, setSubmittingOpname] = useState(false);
  const [opnameLogs, setOpnameLogs] = useState<any[]>([]);
  const [loadingOpname, setLoadingOpname] = useState(false);

  // ==========================================
  // 3. STATE PRODUK JADI & ALOKASI EVENT
  // ==========================================
  const [stockData, setStockData] = useState<any>({
    products: [],
    lowStockProducts: [],
    lowStockCount: 0,
    logs: [],
    eventAllocations: [],
  });
  const [events, setEvents] = useState<any[]>([]);
  const [loadingStock, setLoadingStock] = useState(false);
  const [filterReason, setFilterReason] = useState("all");

  // Restock Product Modal
  const [isRestockOpen, setIsRestockOpen] = useState(false);
  const [restockProductId, setRestockProductId] = useState("");
  const [restockVariantId, setRestockVariantId] = useState("");
  const [restockQty, setRestockQty] = useState<number>(10);
  const [restockReason, setRestockReason] = useState("restock");
  const [restockEventId, setRestockEventId] = useState("");
  const [submittingRestock, setSubmittingRestock] = useState(false);

  // Allocate Modal
  const [isAllocateOpen, setIsAllocateOpen] = useState(false);
  const [allocEventId, setAllocEventId] = useState("");
  const [allocItems, setAllocItems] = useState<{ productId: string; qty: number }[]>([]);
  const [submittingAlloc, setSubmittingAlloc] = useState(false);

  // Initial load (single deduplicated call per resource + preload product count)
  useEffect(() => {
    loadRawMaterials();
    loadEvents();
    loadSuppliers();
    loadStock("all");
  }, []);

  // Load tab-specific history lazily when switching tabs
  useEffect(() => {
    if (activeTab === "stock_opname") {
      loadOpnameLogs();
    } else if (activeTab === "products") {
      loadStock(filterReason);
    }
  }, [activeTab]);

  // Auto-refresh product mutation logs when filterReason changes
  useEffect(() => {
    if (activeTab === "products") {
      loadStock(filterReason);
    }
  }, [filterReason]);

  // Debounced search & category filter for raw materials (skip initial mount)
  useEffect(() => {
    if (isFirstFilterRender.current) {
      isFirstFilterRender.current = false;
      return;
    }
    const timer = setTimeout(() => {
      loadRawMaterials();
    }, 250);
    return () => clearTimeout(timer);
  }, [rawSearchQuery, rawCategoryFilter]);

  // Auto-open WhatsApp modal if ?openWa=true
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("openWa") === "true") {
        setActiveTab("raw_materials");
        setIsLowStockWaOpen(true);
      }
    } catch {}
  }, []);

  const loadSuppliers = async () => {
    try {
      const res = await fetch("/api/suppliers");
      const data = await res.json();
      if (data && Array.isArray(data.suppliers)) setSuppliersList(data.suppliers);
    } catch (err) {
      console.error("Gagal memuat suppliers:", err);
    }
  };

  const loadRawMaterials = async () => {
    setLoadingRaw(true);
    try {
      const params = new URLSearchParams();
      if (rawSearchQuery.trim()) params.append("search", rawSearchQuery.trim());
      if (rawCategoryFilter && rawCategoryFilter !== "all") params.append("category", rawCategoryFilter);

      const res = await fetch(`/api/raw-materials?${params.toString()}`, { cache: "no-store" });
      const data = await res.json();
      if (data && Array.isArray(data.materials)) {
        setRawMaterialsData(data);
        if (data.materials.length > 0 && !opnameRawId) {
          setOpnameRawId(data.materials[0].id);
        }
      }
    } catch (err) {
      console.error("Gagal memuat bahan baku:", err);
    } finally {
      setLoadingRaw(false);
    }
  };

  const loadOpnameLogs = async () => {
    setLoadingOpname(true);
    try {
      const res = await fetch("/api/raw-materials/opname?limit=50", { cache: "no-store" });
      const data = await res.json();
      if (Array.isArray(data)) setOpnameLogs(data);
    } catch (err) {
      console.error("Gagal memuat log stock opname:", err);
    } finally {
      setLoadingOpname(false);
    }
  };

  const loadStock = async (reasonParam: string = filterReason) => {
    setLoadingStock(true);
    try {
      let url = "/api/stock";
      if (reasonParam && reasonParam !== "all") {
        url += `?reason=${encodeURIComponent(reasonParam)}`;
      }
      const res = await fetch(url, { cache: "no-store" });
      const data = await res.json();
      if (data && Array.isArray(data.products)) {
        setStockData(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingStock(false);
    }
  };

  const loadEvents = async () => {
    try {
      const res = await fetch("/api/events");
      const data = await res.json();
      if (Array.isArray(data)) {
        setEvents(data);
        const ongoing = data.find((e: any) => e.status === "ongoing");
        if (ongoing) {
          setAllocEventId(ongoing.id);
          setRestockEventId(ongoing.id);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  // ==========================================
  // HANDLERS: INPUT BAHAN BARU
  // ==========================================
  const handleCreateNewRaw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRawName.trim()) {
      alert("Nama bahan baku wajib diisi");
      return;
    }

    setSubmittingNewRaw(true);
    try {
      const pSize =
        parseFloat(newRawPackSize) || (newRawUnit === "gram" || newRawUnit === "ml" ? 1000 : 1);
      const pPrice = newRawPackPrice ? parseFloat(newRawPackPrice) : undefined;
      const initialStockPacks = Math.max(0, parseFloat(newRawStock) || 0);
      const totalInitialStock = initialStockPacks * pSize;

      const res = await fetch("/api/raw-materials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newRawName.trim(),
          stock: totalInitialStock,
          unit: newRawUnit.trim(),
          supplier: newRawNotes.trim() || undefined,
          category: newRawCategory,
          buyUnit: newRawBuyUnit.trim() || "pack",
          packSize: pSize,
          lastPackPrice: pPrice,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        alert(err.error || "Gagal menambahkan bahan baku");
        return;
      }

      setNewRawName("");
      setNewRawStock("0");
      setNewRawNotes("");
      setNewRawPackPrice("");
      setIsAddRawOpen(false);
      loadRawMaterials();
      alert("Bahan baku baru berhasil ditambahkan!");
    } catch {
      alert("Terjadi kesalahan jaringan");
    } finally {
      setSubmittingNewRaw(false);
    }
  };

  // ==========================================
  // HANDLERS: MODAL RESTOK BAHAN & HARGA VENDOR
  // ==========================================
  const openRestockModal = async (material: any) => {
    setSelectedRawForRestock(material);
    setRestockInputMode("pack");
    setRestockPackQty("1");
    setRestockBuyUnit(material.buyUnit || "pack");
    const defaultSize =
      material.packSize || (material.unit === "gram" || material.unit === "ml" ? 1000 : 1);
    setRestockPackSize(String(defaultSize));
    setRestockPackPrice(material.lastPackPrice ? String(material.lastPackPrice) : "");

    setRestockRawQty(String(defaultSize));
    const initialPrice = material.lastPurchasePrice
      ? String(material.lastPurchasePrice)
      : material.costPerUnit > 0
      ? String(material.costPerUnit)
      : "";
    setRestockPurchasePrice(initialPrice);
    setRestockRawDate(getLocalDateString());
    setRestockRawNotes("");
    setRestockSupplier(material.supplier || "");
    setRestockCostMethod("average");
    setRestockRecordCash(false);
    setRestockExpiryDate("");
    setIsRestockRawOpen(true);
    setLoadingRestockHistory(true);

    try {
      const res = await fetch(
        `/api/raw-materials/mutate?rawMaterialId=${material.id}&type=restock&limit=15`,
        { cache: "no-store" }
      );
      const data = await res.json();
      setRawRestockHistory(Array.isArray(data) ? data : []);
    } catch {
      setRawRestockHistory([]);
    } finally {
      setLoadingRestockHistory(false);
    }
  };

  const handleSaveRestock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRawForRestock) return;

    setSubmittingRestockRaw(true);
    try {
      const body: any = {
        rawMaterialId: selectedRawForRestock.id,
        type: "restock",
        date: restockRawDate,
        supplierName: restockSupplier.trim() || undefined,
        costMethod: restockCostMethod,
        recordCashExpense: restockRecordCash,
        expiryDate: restockExpiryDate || undefined,
      };

      if (restockInputMode === "pack") {
        const pQty = parseFloat(restockPackQty);
        const pPrice = parseFloat(restockPackPrice);
        const pSize =
          parseFloat(restockPackSize) ||
          (selectedRawForRestock.unit === "gram" || selectedRawForRestock.unit === "ml"
            ? 1000
            : 1);

        if (isNaN(pQty) || pQty <= 0) {
          alert("Jumlah pack/kemasan harus berupa angka positif lebih dari 0");
          return;
        }
        if (isNaN(pPrice) || pPrice <= 0) {
          alert("Harga beli per pack/kemasan wajib diisi");
          return;
        }

        body.packQty = pQty;
        body.packPrice = pPrice;
        body.packSize = pSize;
        body.buyUnit = restockBuyUnit.trim() || "pack";
        body.notes =
          restockRawNotes.trim() ||
          `Restok ${pQty} ${restockBuyUnit} @ ${pSize} ${selectedRawForRestock.unit}`;
      } else {
        const qty = parseFloat(restockRawQty);
        if (isNaN(qty) || qty <= 0) {
          alert("Jumlah restok harus berupa angka positif lebih dari 0");
          return;
        }
        body.changeQty = qty;
        body.purchasePrice = restockPurchasePrice
          ? parseFloat(restockPurchasePrice)
          : undefined;
        body.notes = restockRawNotes.trim() || `Restok ${selectedRawForRestock.name}`;
      }

      const res = await fetch("/api/raw-materials/mutate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.json();
        alert(err.error || "Gagal menyimpan restok");
        return;
      }

      loadRawMaterials();
      alert(`Restok ${selectedRawForRestock.name} berhasil disimpan!`);
      setIsRestockRawOpen(false);
    } catch {
      alert("Gagal menghubungi server");
    } finally {
      setSubmittingRestockRaw(false);
    }
  };

  const openPriceHistoryModal = async (material: any) => {
    setSelectedRawForPriceHistory(material);
    setIsPriceHistoryOpen(true);
    setLoadingPriceHistory(true);
    try {
      const res = await fetch(
        `/api/raw-materials/mutate?rawMaterialId=${material.id}&type=restock&limit=50`,
        { cache: "no-store" }
      );
      const data = await res.json();
      setPriceHistories(Array.isArray(data) ? data : []);
    } catch {
      setPriceHistories([]);
    } finally {
      setLoadingPriceHistory(false);
    }
  };

  // ==========================================
  // HANDLERS: EDIT & HAPUS BAHAN BAKU
  // ==========================================
  const openEditModal = (material: any) => {
    setEditingRaw(material);
    setEditRawName(material.name);
    setEditRawCategory(
      material.category === "Dairy / Susu" ? "Dairy/Susu" : material.category || "Bahan Minuman"
    );
    setEditRawUnit(material.unit);
    setEditRawMinStock(String(material.minStock));
    setEditRawCostPerUnit(String(material.costPerUnit || 0));
    setEditRawSupplier(material.supplier || "");
    setEditRawBuyUnit(material.buyUnit || "pack");
    setEditRawPackSize(
      String(
        material.packSize || (material.unit === "gram" || material.unit === "ml" ? 1000 : 1)
      )
    );
    setEditRawPackPrice(material.lastPackPrice ? String(material.lastPackPrice) : "");
    setIsEditRawModalOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRaw) return;

    setSubmittingEditRaw(true);
    try {
      const res = await fetch("/api/raw-materials", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingRaw.id,
          name: editRawName,
          category: editRawCategory,
          unit: editRawUnit,
          minStock: Math.max(0, parseFloat(editRawMinStock) || 0),
          costPerUnit: Math.max(0, parseFloat(String(editRawCostPerUnit).replace(",", ".")) || 0),
          supplier: editRawSupplier,
          buyUnit: editRawBuyUnit,
          packSize: Math.max(0.01, parseFloat(editRawPackSize) || 1000),
          lastPackPrice: editRawPackPrice ? Math.max(0, parseFloat(editRawPackPrice)) : null,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        alert(err.error || "Gagal memperbarui bahan");
        return;
      }

      setIsEditRawModalOpen(false);
      loadRawMaterials();
      alert("Data bahan baku berhasil diperbarui!");
    } catch {
      alert("Gagal menghubungi server");
    } finally {
      setSubmittingEditRaw(false);
    }
  };

  const handleDeleteRaw = async (id: string, name: string) => {
    if (
      !confirm(
        `Yakin ingin menghapus bahan baku "${name}"? Semua histori mutasi dan resep terkait bahan ini akan dihapus.`
      )
    )
      return;

    try {
      const res = await fetch(`/api/raw-materials?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        loadRawMaterials();
        alert(`Bahan baku "${name}" berhasil dihapus.`);
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.error || "Gagal menghapus bahan baku");
      }
    } catch {
      alert("Terjadi kesalahan jaringan");
    }
  };

  // ==========================================
  // HANDLERS: STOCK OPNAME FISIK (uses unfiltered allMaterials!)
  // ==========================================
  const allMaterialsList =
    rawMaterialsData.allMaterials && rawMaterialsData.allMaterials.length > 0
      ? rawMaterialsData.allMaterials
      : rawMaterialsData.materials;
  const selectedOpnameMaterial = allMaterialsList.find((m) => m.id === opnameRawId);
  const systemStockVal = selectedOpnameMaterial ? selectedOpnameMaterial.stock : 0;
  const physicalStockVal = opnamePhysicalStock !== "" ? parseFloat(opnamePhysicalStock) : null;
  const opnameDifference =
    physicalStockVal !== null && !isNaN(physicalStockVal)
      ? physicalStockVal - systemStockVal
      : null;

  const handleSaveOpname = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!opnameRawId) {
      alert("Pilih bahan baku terlebih dahulu");
      return;
    }
    if (opnamePhysicalStock === "" || isNaN(parseFloat(opnamePhysicalStock))) {
      alert("Masukkan hasil hitung fisik yang valid");
      return;
    }

    setSubmittingOpname(true);
    try {
      const res = await fetch("/api/raw-materials/opname", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawMaterialId: opnameRawId,
          physicalStock: parseFloat(opnamePhysicalStock),
          notes: opnameNotes,
          opnameDate,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        alert(err.error || "Gagal menyimpan stock opname");
        return;
      }

      alert("Hasil Stock Opname berhasil disimpan! Stok sistem otomatis dikoreksi.");
      setOpnamePhysicalStock("");
      setOpnameNotes("");
      loadRawMaterials();
      loadOpnameLogs();
    } catch {
      alert("Gagal menghubungi server");
    } finally {
      setSubmittingOpname(false);
    }
  };

  // ==========================================
  // HANDLERS: PRODUK JADI & ALOKASI EVENT
  // ==========================================
  const openRestockProductModal = (prodId?: string, variantId?: string) => {
    const nextProdId = prodId || stockData.products?.[0]?.id || "";
    const ongoing = events.find((e: any) => e.status === "ongoing");
    setRestockProductId(nextProdId);
    setRestockVariantId(variantId || "");
    setRestockQty(10);
    setRestockReason("restock");
    setRestockEventId(ongoing?.id || "");
    setIsRestockOpen(true);
  };

  const handleRestockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restockProductId || restockQty === 0) return;

    setSubmittingRestock(true);
    try {
      const res = await fetch("/api/stock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: restockProductId,
          variantId: restockVariantId || null,
          changeQty: Number(restockQty),
          reason: restockReason,
          eventId: restockReason === "dibawa ke event" ? restockEventId || null : null,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Gagal memperbarui stok");
      }

      setIsRestockOpen(false);
      loadStock(filterReason);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmittingRestock(false);
    }
  };

  const handleOpenAllocate = () => {
    if (stockData.products) {
      setAllocItems(
        stockData.products.map((p: any) => ({
          productId: p.id,
          qty: 0,
        }))
      );
    }
    setIsAllocateOpen(true);
  };

  const handleAllocateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allocEventId) {
      alert("Pilih event bazaar tujuan");
      return;
    }

    const filtered = allocItems.filter((i) => i.qty > 0);
    if (filtered.length === 0) {
      alert("Tentukan jumlah bawa minimal 1 produk");
      return;
    }

    setSubmittingAlloc(true);
    try {
      const res = await fetch("/api/stock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "allocate_event",
          eventId: allocEventId,
          allocations: filtered,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Gagal mengalokasikan stok");
      }

      alert("Alokasi stok ke event berhasil dicatat!");
      setIsAllocateOpen(false);
      loadStock(filterReason);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmittingAlloc(false);
    }
  };

  const waMaterialsSource =
    rawMaterialsData.lowStockMaterials && rawMaterialsData.lowStockMaterials.length > 0
      ? rawMaterialsData.lowStockMaterials
      : rawMaterialsData.materials;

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
        <div className="flex items-center justify-between sm:justify-start gap-3">
          <h1 className="font-bold text-lg sm:text-xl text-[#FBF7F4] tracking-tight whitespace-nowrap">
            Stok &amp; Inventory
          </h1>
          <button
            type="button"
            onClick={() => {
              loadRawMaterials();
              if (activeTab === "stock_opname") loadOpnameLogs();
              if (activeTab === "products") loadStock(filterReason);
            }}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-white/65 hover:text-white transition cursor-pointer whitespace-nowrap"
            title="Segarkan Data"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingRaw || loadingStock ? "animate-spin" : ""}`} />
            <span>Segarkan</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {activeTab === "raw_materials" && (
            <button
              type="button"
              onClick={() => setIsAddRawOpen((v) => !v)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-[#F5EDE8] active:scale-95 text-[#4C0908] font-bold text-xs transition cursor-pointer whitespace-nowrap w-full sm:w-auto"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{isAddRawOpen ? "Tutup Form" : "Bahan Baru"}</span>
            </button>
          )}
          {activeTab === "products" && (
            <>
              <button
                type="button"
                onClick={handleOpenAllocate}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-[#FBF7F4] font-semibold text-xs transition cursor-pointer whitespace-nowrap"
              >
                <Calendar className="h-3.5 w-3.5 text-[#F5C6C0]" />
                <span>Alokasi Event</span>
              </button>
              <button
                type="button"
                onClick={() => openRestockProductModal()}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] font-bold text-xs transition cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Restock Produk</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Unified Hairline Stat Strip (Global KPIs) */}
      <div className="grid grid-cols-3 py-3 border-b border-white/15 divide-x divide-white/10">
        <div className="pr-3 min-w-0">
          <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider">
            Total Bahan
          </div>
          <div className="text-sm sm:text-base font-bold text-[#FBF7F4] mt-0.5 tabular-nums truncate">
            {rawMaterialsData.totalCount}
          </div>
        </div>

        <div className="px-3 sm:px-4 min-w-0">
          <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider">
            Stok Menipis
          </div>
          <div
            className={`text-sm sm:text-base font-bold mt-0.5 tabular-nums truncate ${
              rawMaterialsData.lowStockCount > 0 ? "text-amber-300" : "text-emerald-300"
            }`}
          >
            {rawMaterialsData.lowStockCount}
          </div>
        </div>

        <div className="pl-3 sm:pl-4 min-w-0">
          <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider">
            Nilai Inventory
          </div>
          <div className="text-sm sm:text-base font-bold text-[#FFFFFF] mt-0.5 tabular-nums truncate">
            {formatRupiah(rawMaterialsData.totalInventoryValue || 0)}
          </div>
        </div>
      </div>

      {/* Editorial Underline Tabs */}
      <div className="grid grid-cols-3 sm:flex sm:w-fit items-center gap-4 sm:gap-6 border-b border-white/15">
        <button
          type="button"
          onClick={() => setActiveTab("raw_materials")}
          className={`pb-2.5 text-xs border-b-2 transition flex items-center justify-center whitespace-nowrap cursor-pointer ${
            activeTab === "raw_materials"
              ? "border-white text-white font-bold"
              : "border-transparent text-white/60 hover:text-white font-medium"
          }`}
        >
          Bahan ({rawMaterialsData.totalCount})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("stock_opname")}
          className={`pb-2.5 text-xs border-b-2 transition flex items-center justify-center whitespace-nowrap cursor-pointer ${
            activeTab === "stock_opname"
              ? "border-white text-white font-bold"
              : "border-transparent text-white/60 hover:text-white font-medium"
          }`}
        >
          Opname
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("products")}
          className={`pb-2.5 text-xs border-b-2 transition flex items-center justify-center whitespace-nowrap cursor-pointer ${
            activeTab === "products"
              ? "border-white text-white font-bold"
              : "border-transparent text-white/60 hover:text-white font-medium"
          }`}
        >
          Produk ({stockData.products?.length || 0})
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: INVENTORY BAHAN BAKU */}
      {/* ========================================================================= */}
      {activeTab === "raw_materials" && (
        <div className="space-y-4">
          {/* Collapsible Inline Form: Input Bahan Baru (default collapsed) */}
          {isAddRawOpen && (
            <form
              onSubmit={handleCreateNewRaw}
              className="bg-[#1C0505]/70 backdrop-blur-sm rounded-xl border border-white/15 p-4 sm:p-5 space-y-3.5"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                <h2 className="text-sm font-bold text-[#FBF7F4]">Input Bahan Baku Baru</h2>
                <button
                  type="button"
                  onClick={() => setIsAddRawOpen(false)}
                  className="p-1 rounded-lg text-white/60 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-4">
                  <label className="text-[11px] font-semibold text-white/75 block mb-1">
                    Nama Bahan *
                  </label>
                  <input
                    type="text"
                    required
                    value={newRawName}
                    onChange={(e) => setNewRawName(e.target.value)}
                    placeholder="Contoh: Susu UHT / Sirup Aren"
                    className="w-full text-xs p-2.5 rounded-lg border border-white/15 bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-white/25"
                  />
                </div>

                <div className="sm:col-span-4">
                  <label className="text-[11px] font-semibold text-white/75 block mb-1">
                    Kategori *
                  </label>
                  <select
                    value={newRawCategory}
                    onChange={(e) => setNewRawCategory(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-white/15 bg-white/[0.08] text-[#FBF7F4] focus:outline-none focus:ring-2 focus:ring-white/25"
                  >
                    {RAW_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat} style={DARK_OPTION_STYLE}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-4">
                  <label className="text-[11px] font-semibold text-white/75 block mb-1">
                    Satuan Resep *
                  </label>
                  <select
                    value={newRawUnit}
                    onChange={(e) => setNewRawUnit(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-white/15 bg-white/[0.08] text-[#FBF7F4] focus:outline-none focus:ring-2 focus:ring-white/25"
                  >
                    <option value="ml" style={DARK_OPTION_STYLE}>mililiter (ml)</option>
                    <option value="gram" style={DARK_OPTION_STYLE}>gram (g)</option>
                    <option value="pcs" style={DARK_OPTION_STYLE}>pieces (pcs)</option>
                    <option value="kg" style={DARK_OPTION_STYLE}>kilogram (kg)</option>
                    <option value="liter" style={DARK_OPTION_STYLE}>liter (L)</option>
                    <option value="cup" style={DARK_OPTION_STYLE}>cup</option>
                    <option value="botol" style={DARK_OPTION_STYLE}>botol</option>
                    <option value="pack" style={DARK_OPTION_STYLE}>pack / dus</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="text-[11px] font-semibold text-white/75 block mb-1">
                    Kemasan Beli
                  </label>
                  <input
                    type="text"
                    value={newRawBuyUnit}
                    onChange={(e) => setNewRawBuyUnit(e.target.value)}
                    placeholder="pack / botol"
                    className="w-full text-xs p-2.5 rounded-lg border border-white/15 bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-white/25"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-[11px] font-semibold text-white/75 block mb-1">
                    Isi ({newRawUnit})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={newRawPackSize}
                    onChange={(e) => setNewRawPackSize(e.target.value)}
                    placeholder="1000"
                    className="w-full text-xs p-2.5 rounded-lg border border-white/15 bg-white/[0.08] text-[#FBF7F4] font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-white/25"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="text-[11px] font-semibold text-white/75 block mb-1">
                    Harga / {newRawBuyUnit || "pack"} (Rp)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={newRawPackPrice}
                    onChange={(e) => setNewRawPackPrice(e.target.value)}
                    placeholder="19500"
                    className="w-full text-xs p-2.5 rounded-lg border border-white/15 bg-white/[0.08] text-[#FBF7F4] font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-white/25"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-[11px] font-semibold text-white/75 block mb-1">
                    Stok Awal ({newRawBuyUnit || "pack"})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={newRawStock}
                    onChange={(e) => setNewRawStock(e.target.value)}
                    placeholder="0"
                    className="w-full text-xs p-2.5 rounded-lg border border-white/15 bg-white/[0.08] text-[#FBF7F4] font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-white/25"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="text-[11px] font-semibold text-white/75 block mb-1">
                    Supplier (Opsional)
                  </label>
                  <input
                    type="text"
                    value={newRawNotes}
                    onChange={(e) => setNewRawNotes(e.target.value)}
                    placeholder="Nama vendor"
                    className="w-full text-xs p-2.5 rounded-lg border border-white/15 bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-white/25"
                  />
                </div>
              </div>

              {parseFloat(newRawPackPrice) > 0 && parseFloat(newRawPackSize) > 0 && (
                <div className="p-2.5 rounded-lg bg-black/25 border border-white/10 text-xs text-white/85 flex flex-wrap items-center justify-between gap-2 tabular-nums">
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-[#F5C6C0] shrink-0" />
                    HPP Resep:{" "}
                    <strong className="text-emerald-300">
                      {formatRupiah(parseFloat(newRawPackPrice) / parseFloat(newRawPackSize))} / {newRawUnit}
                    </strong>
                  </span>
                  {parseFloat(newRawStock) > 0 && (
                    <span className="text-[11px] text-white/60">
                      Stok awal: {parseFloat(newRawStock) * parseFloat(newRawPackSize)} {newRawUnit}
                    </span>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsAddRawOpen(false)}
                  className="px-3.5 py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-xs font-semibold text-[#FBF7F4] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingNewRaw}
                  className="px-4 py-2 rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] font-bold text-xs transition cursor-pointer disabled:opacity-50"
                >
                  {submittingNewRaw ? "Menyimpan..." : "Simpan Bahan"}
                </button>
              </div>
            </form>
          )}

          {/* Slim Filter & WA Action Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              {rawMaterialsData.lowStockCount > 0 && (
                <button
                  type="button"
                  onClick={() => setIsLowStockWaOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition cursor-pointer whitespace-nowrap"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span>WA Menipis ({rawMaterialsData.lowStockCount})</span>
                </button>
              )}

              <select
                value={rawCategoryFilter}
                onChange={(e) => setRawCategoryFilter(e.target.value)}
                className="text-xs font-semibold bg-white/[0.08] text-[#FBF7F4] border border-white/20 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-white/25 cursor-pointer"
              >
                <option value="all" style={DARK_OPTION_STYLE}>
                  Semua Kategori
                </option>
                {RAW_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} style={DARK_OPTION_STYLE}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-white/45" />
              <input
                type="text"
                value={rawSearchQuery}
                onChange={(e) => setRawSearchQuery(e.target.value)}
                placeholder="Cari bahan atau vendor..."
                className="w-full text-xs pl-9 pr-3 py-1.5 rounded-lg bg-white/[0.06] text-[#FBF7F4] placeholder:text-white/45 border border-white/15 focus:outline-none focus:ring-2 focus:ring-white/25"
              />
            </div>
          </div>

          {/* Compact Per-Row Raw Materials List */}
          {loadingRaw ? (
            <div className="py-12 text-center text-xs text-white/65">
              Memuat data inventory bahan baku...
            </div>
          ) : rawMaterialsData.materials.length === 0 ? (
            <div className="py-12 px-4 text-center text-xs text-white/65 bg-[#1C0505]/50 rounded-xl border border-dashed border-white/20">
              Belum ada bahan baku yang sesuai.
            </div>
          ) : (
            <div className="bg-[#1C0505]/65 backdrop-blur-sm border border-white/15 rounded-xl divide-y divide-white/10 overflow-hidden">
              {rawMaterialsData.materials.map((m) => {
                const isLow = m.stock <= m.minStock;
                const isExpanded = expandedRawId === m.id;
                const hasLastPrice =
                  m.lastPurchasePrice !== null &&
                  m.lastPurchasePrice !== undefined &&
                  m.lastPurchasePrice > 0;

                return (
                  <div key={m.id} className="hover:bg-white/[0.02] transition">
                    {/* Row Header */}
                    <div className="px-4 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-2 md:gap-4">
                      {/* Top/Left */}
                      <div className="flex items-start justify-between gap-2 min-w-0 flex-1">
                        <div className="min-w-0">
                          <div className="font-bold text-xs md:text-sm text-[#FBF7F4] truncate">
                            {m.name}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[11px] text-white/55">
                            <span className="truncate">
                              {m.category || "Bahan Minuman"}
                              {m.supplier ? ` • ${m.supplier}` : ""}
                            </span>
                            <span
                              className={`inline-flex px-1.5 py-0.5 rounded text-[9px] font-bold border leading-none ${
                                (m as any).batchMethod === "FEFO"
                                  ? "bg-emerald-500/15 text-emerald-200 border-emerald-400/30"
                                  : "bg-white/10 text-white/70 border-white/20"
                              }`}
                            >
                              {(m as any).batchMethod || "FIFO"}
                            </span>
                            {(m as any).nearestExpiryDate && (() => {
                              const expMs = new Date((m as any).nearestExpiryDate).getTime();
                              const daysLeft = Math.ceil((expMs - Date.now()) / (24 * 60 * 60 * 1000));
                              const cls =
                                daysLeft <= 7
                                  ? "bg-rose-500/20 text-rose-200 border-rose-400/35"
                                  : daysLeft <= 14
                                  ? "bg-amber-500/20 text-amber-200 border-amber-400/35"
                                  : "bg-white/10 text-white/75 border-white/20";
                              const label =
                                daysLeft < 0
                                  ? `Expired ${Math.abs(daysLeft)}h lalu`
                                  : daysLeft === 0
                                  ? "Exp Hari Ini"
                                  : `Exp ${formatDate((m as any).nearestExpiryDate)}`;
                              return (
                                <span className={`inline-flex px-1.5 py-0.5 rounded text-[9px] font-bold border leading-none ${cls}`}>
                                  {label}
                                </span>
                              );
                            })()}
                          </div>
                        </div>

                        {/* Mobile stock badge */}
                        <div className="md:hidden shrink-0 text-right">
                          <div
                            className={`text-xs font-bold tabular-nums whitespace-nowrap ${
                              isLow ? "text-amber-300" : "text-[#FFFFFF]"
                            }`}
                          >
                            {m.stock} {m.unit}
                          </div>
                          {isLow && (
                            <span className="text-[10px] font-semibold text-amber-200">
                              Menipis
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Desktop Middle (fixed column widths for vertical alignment) */}
                      <div className="hidden md:flex items-center gap-4 shrink-0 text-xs tabular-nums">
                        <div className="w-28 text-right">
                          <span className={isLow ? "font-bold text-amber-300" : "font-bold text-[#FFFFFF]"}>
                            {m.stock} {m.unit}
                          </span>
                          {m.packSize && m.packSize > 1 && (
                            <span className="block text-[10px] text-white/50">
                              ≈ {(m.stock / m.packSize).toFixed(1)} {m.buyUnit || "pack"}
                            </span>
                          )}
                        </div>
                        {isLow ? (
                          <span className="inline-flex items-center justify-center gap-1 w-[78px] py-0.5 rounded-md text-[10px] font-semibold bg-amber-500/20 text-amber-200 border border-amber-400/30 whitespace-nowrap">
                            <AlertTriangle className="h-3 w-3 shrink-0" />
                            Menipis
                          </span>
                        ) : (
                          <span className="inline-flex items-center justify-center gap-1 w-[78px] py-0.5 rounded-md text-[10px] font-semibold bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 whitespace-nowrap">
                            Aman
                          </span>
                        )}
                      </div>

                      {/* Bottom (mobile) / Right (desktop) */}
                      <div className="flex items-center justify-between md:justify-end gap-2 shrink-0">
                        <div className="md:hidden text-[11px] text-white/65 tabular-nums truncate">
                          {m.costPerUnit > 0
                            ? `HPP: ${formatRupiah(m.costPerUnit)}/${m.unit}`
                            : "HPP belum dihitung"}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setExpandedRawId(isExpanded ? null : m.id)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer whitespace-nowrap ${
                              isExpanded
                                ? "bg-white/20 text-white"
                                : "bg-white/[0.08] hover:bg-white/[0.15] text-white/85"
                            }`}
                            aria-expanded={isExpanded}
                          >
                            <span>Detail</span>
                            <ChevronDown
                              className={`h-3.5 w-3.5 transition-transform ${
                                isExpanded ? "rotate-180" : ""
                              }`}
                            />
                          </button>

                          <button
                            type="button"
                            onClick={() => openRestockModal(m)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] font-bold text-xs transition cursor-pointer whitespace-nowrap"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Restok</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Expanded Detail Panel */}
                    {isExpanded && (
                      <div className="bg-black/25 border-t border-white/10 px-4 py-3 space-y-3">
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular-nums">
                          <div>
                            <div className="text-[10px] text-white/50 uppercase">HPP Satuan</div>
                            <div className="font-bold text-emerald-300 mt-0.5">
                              {m.costPerUnit > 0
                                ? `${formatRupiah(m.costPerUnit)} /${m.unit}`
                                : "-"}
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] text-white/50 uppercase">Harga Beli Terakhir</div>
                            <div className="font-bold text-[#F5C6C0] mt-0.5">
                              {m.lastPackPrice
                                ? `${formatRupiah(m.lastPackPrice)} /${m.buyUnit || "pack"}`
                                : hasLastPrice
                                ? `${formatRupiah(m.lastPurchasePrice)} /${m.unit}`
                                : "-"}
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] text-white/50 uppercase">Kemasan</div>
                            <div className="font-medium text-white/85 mt-0.5">
                              {m.packSize && m.packSize > 1
                                ? `1 ${m.buyUnit || "pack"} = ${m.packSize} ${m.unit}`
                                : `Satuan (${m.unit})`}
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] text-white/50 uppercase">Batas Min / Vendor</div>
                            <div className="font-medium text-white/85 mt-0.5 truncate">
                              {m.minStock} {m.unit} • {m.supplier || "-"}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
                          <button
                            type="button"
                            onClick={() => openPriceHistoryModal(m)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] text-white/85 text-xs font-semibold transition cursor-pointer whitespace-nowrap"
                          >
                            <TrendingUp className="h-3.5 w-3.5" />
                            <span>Riwayat Harga</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => openEditModal(m)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] text-white/85 text-xs font-semibold transition cursor-pointer whitespace-nowrap"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteRaw(m.id, m.name)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.08] hover:bg-rose-500/20 text-white/75 hover:text-rose-200 text-xs font-semibold transition cursor-pointer whitespace-nowrap"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Hapus</span>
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
      )}

      {/* ========================================================================= */}
      {/* TAB 2: STOCK OPNAME FISIK */}
      {/* ========================================================================= */}
      {activeTab === "stock_opname" && (
        <div className="space-y-5">
          <form
            onSubmit={handleSaveOpname}
            className="bg-[#1C0505]/65 backdrop-blur-sm rounded-xl border border-white/15 p-5 space-y-4"
          >
            <div className="flex items-center gap-2">
              <Calculator className="h-4 w-4 text-[#F5C6C0]" />
              <h2 className="text-sm font-bold text-[#FBF7F4]">Pemeriksaan Stock Opname Fisik</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="text-[11px] font-semibold text-white/75 block mb-1">
                  Pilih Bahan Baku
                </label>
                <select
                  value={opnameRawId}
                  onChange={(e) => setOpnameRawId(e.target.value)}
                  className="w-full text-xs font-semibold p-2.5 rounded-lg border border-white/15 bg-white/[0.08] text-[#FBF7F4] focus:outline-none focus:ring-2 focus:ring-white/25"
                >
                  {allMaterialsList.map((m) => (
                    <option key={m.id} value={m.id} style={DARK_OPTION_STYLE}>
                      {m.name} ({m.unit})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-white/60 block mb-1">
                  Stok Sistem Saat Ini
                </label>
                <div className="p-2.5 rounded-lg bg-black/25 border border-white/10 text-xs font-mono font-bold text-[#FBF7F4] tabular-nums">
                  {systemStockVal} {selectedOpnameMaterial?.unit || ""}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-white/75 block mb-1">
                  Hasil Hitung Fisik *
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  required
                  value={opnamePhysicalStock}
                  onChange={(e) => setOpnamePhysicalStock(e.target.value)}
                  placeholder="Angka fisik aktual..."
                  className="w-full text-xs font-bold p-2.5 rounded-lg border border-white/15 bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 tabular-nums focus:outline-none focus:ring-2 focus:ring-white/25"
                />
              </div>
            </div>

            {opnameDifference !== null && (
              <div
                className={`p-3 rounded-lg border text-xs font-semibold flex flex-wrap items-center justify-between gap-2 tabular-nums ${
                  opnameDifference === 0
                    ? "bg-emerald-500/15 border-emerald-400/30 text-emerald-200"
                    : opnameDifference > 0
                    ? "bg-sky-500/15 border-sky-400/30 text-sky-200"
                    : "bg-rose-500/15 border-rose-400/30 text-rose-200"
                }`}
              >
                <span>
                  Selisih: {physicalStockVal} − {systemStockVal} ={" "}
                  <strong className="text-sm">
                    {opnameDifference > 0 ? `+${opnameDifference}` : opnameDifference}{" "}
                    {selectedOpnameMaterial?.unit}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase">
                  {opnameDifference === 0 ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" /> Sesuai
                    </>
                  ) : opnameDifference > 0 ? (
                    <>
                      <TrendingUp className="h-3.5 w-3.5" /> Surplus
                    </>
                  ) : (
                    <>
                      <TrendingDown className="h-3.5 w-3.5" /> Susut
                    </>
                  )}
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="text-[11px] font-semibold text-white/75 block mb-1">
                  Tanggal Opname
                </label>
                <input
                  type="date"
                  value={opnameDate}
                  onChange={(e) => setOpnameDate(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg border border-white/15 bg-white/[0.08] text-[#FBF7F4] [color-scheme:dark] focus:outline-none focus:ring-2 focus:ring-white/25"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-white/75 block mb-1">
                  Catatan / Alasan Selisih
                </label>
                <input
                  type="text"
                  value={opnameNotes}
                  onChange={(e) => setOpnameNotes(e.target.value)}
                  placeholder="Contoh: Audit akhir shift bazaar"
                  className="w-full text-xs p-2.5 rounded-lg border border-white/15 bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-white/25"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submittingOpname}
                className="px-4 py-2 rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] font-bold text-xs transition inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <ClipboardCheck className="h-3.5 w-3.5" />
                <span>{submittingOpname ? "Menyimpan..." : "Simpan & Koreksi Stok"}</span>
              </button>
            </div>
          </form>

          {/* Compact Per-Row Opname History */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <h3 className="font-bold text-[#FBF7F4]">Riwayat Stock Opname</h3>
              <span className="text-white/55 font-mono tabular-nums">{opnameLogs.length} rekaman</span>
            </div>

            {loadingOpname ? (
              <div className="py-10 text-center text-xs text-white/60">Memuat riwayat...</div>
            ) : opnameLogs.length === 0 ? (
              <div className="py-10 text-center text-xs text-white/60 bg-[#1C0505]/50 rounded-xl border border-dashed border-white/20">
                Belum ada riwayat stock opname.
              </div>
            ) : (
              <div className="bg-[#1C0505]/65 backdrop-blur-sm border border-white/15 rounded-xl divide-y divide-white/10 overflow-hidden">
                {opnameLogs.map((log) => {
                  const diff = log.difference;
                  return (
                    <div
                      key={log.id}
                      className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[#FBF7F4] truncate">
                          {log.rawMaterial?.name}
                          <span className="ml-2 text-[11px] font-normal text-white/55 font-mono tabular-nums">
                            {formatDate(log.opnameDate)}
                          </span>
                        </div>
                        {log.notes && (
                          <div className="text-[11px] text-white/55 italic truncate mt-0.5">
                            {log.notes}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-3 shrink-0 tabular-nums text-[11px]">
                        <span className="text-white/65 md:w-36 md:text-right">
                          {log.systemStock} → <strong className="text-white">{log.physicalStock}</strong>{" "}
                          {log.rawMaterial?.unit}
                        </span>
                        <span
                          className={`inline-block md:w-[92px] text-center px-2 py-0.5 rounded-md font-bold border whitespace-nowrap ${
                            diff === 0
                              ? "bg-white/10 text-white/75 border-white/15"
                              : diff > 0
                              ? "bg-sky-500/20 text-sky-200 border-sky-400/30"
                              : "bg-rose-500/20 text-rose-200 border-rose-400/30"
                          }`}
                        >
                          {diff > 0 ? `+${diff}` : diff} {log.rawMaterial?.unit}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: STOK PRODUK JADI */}
      {/* ========================================================================= */}
      {activeTab === "products" && (
        <div className="space-y-5">
          {stockData.lowStockCount > 0 && (
            <div className="px-4 py-3 rounded-xl bg-amber-500/15 border border-amber-400/30 text-xs text-amber-100 flex items-center gap-2.5">
              <AlertTriangle className="h-4 w-4 text-amber-300 shrink-0" />
              <span className="tabular-nums">
                <strong>{stockData.lowStockCount} produk</strong> memiliki varian menipis atau habis (≤ 3 porsi dari bahan baku).
              </span>
            </div>
          )}

          {/* Compact Per-Row Products Readiness List */}
          {loadingStock && (!stockData.products || stockData.products.length === 0) ? (
            <div className="py-12 text-center text-xs text-white/65">Memuat kesiapan produk...</div>
          ) : (
            <div className="bg-[#1C0505]/65 backdrop-blur-sm border border-white/15 rounded-xl divide-y divide-white/10 overflow-hidden">
              {(stockData.products || []).map((prod: any) => {
                const variants: any[] = Array.isArray(prod.variants) ? prod.variants : [];
                const isExpanded = expandedProdId === prod.id;
                const isCritical = prod.isLowStock || !prod.isAvailableByIngredients;

                return (
                  <div key={prod.id} className="hover:bg-white/[0.02] transition">
                    <div className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-start justify-between gap-2 min-w-0 flex-1">
                        <div className="min-w-0">
                          <div className="font-bold text-xs sm:text-sm text-[#FBF7F4] truncate">
                            {prod.name}
                          </div>
                          <div className="text-[11px] text-white/55 truncate">
                            {prod.category?.name} • Manual: {prod.stock} {prod.unit}
                          </div>
                        </div>

                        <span
                          className={`sm:hidden text-[10px] font-semibold px-2 py-0.5 rounded-md border shrink-0 whitespace-nowrap ${
                            !prod.isAvailableByIngredients
                              ? "bg-rose-500/20 text-rose-200 border-rose-400/30"
                              : isCritical
                              ? "bg-amber-500/20 text-amber-200 border-amber-400/30"
                              : "bg-emerald-500/20 text-emerald-200 border-emerald-400/30"
                          }`}
                        >
                          {!prod.isAvailableByIngredients ? "Habis" : isCritical ? "Menipis" : "Siap"}
                        </span>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                        <span
                          className={`hidden sm:inline-flex items-center justify-center md:w-[120px] text-center text-[10px] font-semibold px-2 py-0.5 rounded-md border whitespace-nowrap ${
                            !prod.isAvailableByIngredients
                              ? "bg-rose-500/20 text-rose-200 border-rose-400/30"
                              : isCritical
                              ? "bg-amber-500/20 text-amber-200 border-amber-400/30"
                              : "bg-emerald-500/20 text-emerald-200 border-emerald-400/30"
                          }`}
                        >
                          {!prod.isAvailableByIngredients
                            ? "Habis"
                            : isCritical
                            ? "Menipis"
                            : `Siap (maks ${prod.maxProducible})`}
                        </span>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setExpandedProdId(isExpanded ? null : prod.id)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer whitespace-nowrap ${
                              isExpanded
                                ? "bg-white/20 text-white"
                                : "bg-white/[0.08] hover:bg-white/[0.15] text-white/85"
                            }`}
                            aria-expanded={isExpanded}
                          >
                            <span>Detail</span>
                            <ChevronDown
                              className={`h-3.5 w-3.5 transition-transform ${
                                isExpanded ? "rotate-180" : ""
                              }`}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              openRestockProductModal(prod.id, variants[0]?.id || "")
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] text-white/90 text-xs font-semibold transition cursor-pointer whitespace-nowrap"
                          >
                            Sesuaikan
                          </button>
                        </div>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="bg-black/25 border-t border-white/10 px-4 py-3 space-y-2">
                        {variants.length === 0 ? (
                          <div className="text-xs text-white/65 tabular-nums">
                            Stok produk induk: {prod.stock} {prod.unit}
                          </div>
                        ) : (
                          <div className="divide-y divide-white/10">
                            {variants.map((v: any) => (
                              <div
                                key={v.id}
                                className="py-2 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
                              >
                                <div className="font-semibold text-[#FBF7F4]">
                                  {v.packaging} {v.size}
                                  {v.limitingIngredient && (
                                    <span className="ml-2 text-[11px] font-normal text-white/55">
                                      (Batas: {v.limitingIngredient.name} {v.limitingIngredient.stock}{" "}
                                      {v.limitingIngredient.unit})
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-3 tabular-nums text-[11px]">
                                  <span className="text-white/60">Manual: {v.stock}</span>
                                  <span
                                    className={`font-bold px-2 py-0.5 rounded-md border ${
                                      !v.isAvailableByIngredients || v.maxProducible <= 0
                                        ? "bg-rose-500/20 text-rose-200 border-rose-400/30"
                                        : v.maxProducible <= 3
                                        ? "bg-amber-500/20 text-amber-200 border-amber-400/30"
                                        : "bg-emerald-500/20 text-emerald-200 border-emerald-400/30"
                                    }`}
                                  >
                                    {v.hasRecipe
                                      ? `Otomatis: ${v.maxProducible} porsi`
                                      : `${v.stock} porsi`}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Product Mutation Logs */}
          <div className="space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-[#FBF7F4]">Riwayat Mutasi Stok Produk</h3>
              <select
                value={filterReason}
                onChange={(e) => setFilterReason(e.target.value)}
                className="text-xs font-semibold bg-white/[0.08] text-[#FBF7F4] border border-white/20 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-white/25 cursor-pointer w-full sm:w-auto"
              >
                <option value="all" style={DARK_OPTION_STYLE}>Semua Jenis Mutasi</option>
                <option value="restock" style={DARK_OPTION_STYLE}>Restock / Masuk</option>
                <option value="terjual" style={DARK_OPTION_STYLE}>Terjual</option>
                <option value="dibawa ke event" style={DARK_OPTION_STYLE}>Dibawa ke Event</option>
                <option value="koreksi" style={DARK_OPTION_STYLE}>Koreksi Manual</option>
              </select>
            </div>

            {stockData.logs?.length === 0 ? (
              <div className="py-10 text-center text-xs text-white/60 bg-[#1C0505]/50 rounded-xl border border-dashed border-white/20">
                Belum ada riwayat mutasi produk.
              </div>
            ) : (
              <div className="bg-[#1C0505]/65 backdrop-blur-sm border border-white/15 rounded-xl divide-y divide-white/10 overflow-hidden">
                {(stockData.logs || []).map((log: any) => {
                  const isPositive = log.changeQty > 0;
                  return (
                    <div
                      key={log.id}
                      className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-bold text-[#FBF7F4]">{log.product?.name}</span>
                        <span className="ml-2 text-[11px] text-white/55 tabular-nums">
                          {formatDateTime(log.createdAt)}
                        </span>
                        {log.event?.name && (
                          <span className="ml-2 text-[11px] text-emerald-300">
                            • {log.event.name}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                        <span className="capitalize text-[10px] font-semibold px-2 py-0.5 rounded-md bg-white/10 text-white/80 md:w-[88px] text-center whitespace-nowrap">
                          {log.reason}
                        </span>
                        <span
                          className={`font-bold md:w-24 md:text-right whitespace-nowrap ${
                            isPositive ? "text-emerald-300" : "text-rose-300"
                          }`}
                        >
                          {isPositive ? `+${log.changeQty}` : log.changeQty} {log.product?.unit}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: RESTOK BAHAN (Oxblood #3f0e0b sticky header & footer) */}
      {/* ========================================================================= */}
      {isRestockRawOpen &&
        selectedRawForRestock &&
        (() => {
          const baseUnit = selectedRawForRestock.unit;
          const buyUnit = restockBuyUnit || selectedRawForRestock.buyUnit || "pack";
          const packSize =
            parseFloat(restockPackSize) ||
            selectedRawForRestock.packSize ||
            (baseUnit === "gram" || baseUnit === "ml" ? 1000 : 1);

          const isPackMode = restockInputMode === "pack";
          const pQty = parseFloat(restockPackQty) || 0;
          const pPrice = parseFloat(restockPackPrice) || 0;
          const bQty = parseFloat(restockRawQty) || 0;
          const bPrice = parseFloat(restockPurchasePrice) || 0;

          const effectiveQty = isPackMode ? pQty * packSize : bQty;
          const effectiveUnitPrice = isPackMode
            ? packSize > 0
              ? pPrice / packSize
              : 0
            : bPrice;
          const totalRestockCost = isPackMode
            ? Math.round(pQty * pPrice)
            : Math.round(bQty * bPrice);

          const prevUnitPrice =
            selectedRawForRestock.lastPurchasePrice ||
            (selectedRawForRestock.costPerUnit > 0 ? selectedRawForRestock.costPerUnit : 0);
          const prevPackPrice =
            selectedRawForRestock.lastPackPrice ||
            (prevUnitPrice > 0 ? Math.round(prevUnitPrice * packSize) : 0);

          const priceDiff = isPackMode
            ? pPrice > 0 && prevPackPrice > 0
              ? pPrice - prevPackPrice
              : 0
            : bPrice > 0 && prevUnitPrice > 0
            ? bPrice - prevUnitPrice
            : 0;
          const priceDiffPercent = isPackMode
            ? prevPackPrice > 0
              ? (priceDiff / prevPackPrice) * 100
              : 0
            : prevUnitPrice > 0
            ? (priceDiff / prevUnitPrice) * 100
            : 0;

          const currentStock = Math.max(0, selectedRawForRestock.stock);
          const totalStockAfter = currentStock + effectiveQty;
          const currentVal =
            currentStock *
            (selectedRawForRestock.costPerUnit > 0
              ? selectedRawForRestock.costPerUnit
              : prevUnitPrice);
          const simulatedWAC =
            totalStockAfter > 0
              ? (currentVal + effectiveQty * effectiveUnitPrice) / totalStockAfter
              : effectiveUnitPrice;

          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-4">
              <div className="bg-[#3f0e0b] text-[#FBF7F4] rounded-xl border border-white/15 shadow-[0_30px_80px_rgba(0,0,0,0.6)] max-w-xl w-full overflow-hidden flex flex-col max-h-[90vh]">
                {/* Sticky Header */}
                <div className="px-5 py-3.5 border-b border-white/15 bg-black/20 flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <PackagePlus className="h-5 w-5 text-[#F5C6C0] shrink-0" />
                    <div className="min-w-0">
                      <h3 className="text-sm sm:text-base font-bold text-[#FBF7F4] truncate">
                        Restok: {selectedRawForRestock.name}
                      </h3>
                      <p className="text-[11px] text-white/60 tabular-nums">
                        Stok saat ini: {selectedRawForRestock.stock} {baseUnit}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsRestockRawOpen(false)}
                    className="p-1.5 rounded-lg text-white/65 hover:text-white hover:bg-white/10 transition cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <form onSubmit={handleSaveRestock} className="flex flex-col flex-1 min-h-0">
                  {/* Scrollable Body */}
                  <div className="p-5 overflow-y-auto flex-1 space-y-4">
                    {/* Concise 1-line Mode Toggle */}
                    <div className="grid grid-cols-2 rounded-lg bg-black/25 p-1 border border-white/15 gap-1">
                      <button
                        type="button"
                        onClick={() => setRestockInputMode("pack")}
                        className={`py-2 px-3 rounded-lg text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                          isPackMode
                            ? "bg-white text-[#4C0908]"
                            : "text-white/70 hover:text-white"
                        }`}
                      >
                        Per Kemasan
                      </button>
                      <button
                        type="button"
                        onClick={() => setRestockInputMode("base")}
                        className={`py-2 px-3 rounded-lg text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                          !isPackMode
                            ? "bg-white text-[#4C0908]"
                            : "text-white/70 hover:text-white"
                        }`}
                      >
                        Per Satuan
                      </button>
                    </div>

                    {/* Vendor */}
                    <div>
                      <label className="text-[11px] font-semibold text-white/75 flex items-center gap-1.5 mb-1">
                        <Building2 className="h-3.5 w-3.5 text-[#F5C6C0]" />
                        <span>Vendor / Supplier</span>
                      </label>
                      <input
                        list="supplier-options"
                        type="text"
                        value={restockSupplier}
                        onChange={(e) => setRestockSupplier(e.target.value)}
                        placeholder="Pilih atau ketik vendor..."
                        className="w-full text-xs p-2.5 rounded-lg border border-white/15 bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-white/25"
                      />
                      <datalist id="supplier-options">
                        {suppliersList.map((s) => (
                          <option key={s.id} value={s.name}>
                            {s.code} - {s.name}
                          </option>
                        ))}
                      </datalist>
                    </div>

                    {isPackMode ? (
                      <div className="space-y-3 p-3.5 rounded-xl bg-black/20 border border-white/15">
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-[11px] font-semibold text-white/75 block mb-1">
                              Kemasan
                            </label>
                            <input
                              type="text"
                              value={restockBuyUnit}
                              onChange={(e) => setRestockBuyUnit(e.target.value)}
                              className="w-full text-xs p-2.5 rounded-lg border border-white/15 bg-white/[0.08] text-[#FBF7F4] focus:outline-none focus:ring-2 focus:ring-white/25"
                            />
                          </div>
                          <div>
                            <label className="text-[11px] font-semibold text-white/75 block mb-1">
                              Isi ({baseUnit})
                            </label>
                            <input
                              type="number"
                              min="0.1"
                              step="any"
                              value={restockPackSize}
                              onChange={(e) => setRestockPackSize(e.target.value)}
                              className="w-full text-xs font-bold p-2.5 rounded-lg border border-white/15 bg-white/[0.08] text-[#FBF7F4] tabular-nums focus:outline-none focus:ring-2 focus:ring-white/25"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-[11px] font-semibold text-white/75 block mb-1">
                              Jumlah {buyUnit} *
                            </label>
                            <input
                              type="number"
                              min="0.01"
                              step="any"
                              required
                              value={restockPackQty}
                              onChange={(e) => setRestockPackQty(e.target.value)}
                              className="w-full text-xs font-bold p-2.5 rounded-lg border border-white/15 bg-white/[0.08] text-[#FBF7F4] tabular-nums focus:outline-none focus:ring-2 focus:ring-white/25"
                            />
                          </div>
                          <div>
                            <label className="text-[11px] font-semibold text-white/75 block mb-1">
                              Harga / {buyUnit} (Rp) *
                            </label>
                            <input
                              type="number"
                              min="0"
                              step="any"
                              required
                              value={restockPackPrice}
                              onChange={(e) => setRestockPackPrice(e.target.value)}
                              placeholder={prevPackPrice > 0 ? String(prevPackPrice) : "19500"}
                              className="w-full text-xs font-bold p-2.5 rounded-lg border border-white/15 bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 tabular-nums focus:outline-none focus:ring-2 focus:ring-white/25"
                            />
                          </div>
                        </div>

                        {pQty > 0 && packSize > 0 && (
                          <div className="p-2.5 rounded-lg bg-white/[0.06] text-xs flex flex-wrap justify-between gap-2 tabular-nums">
                            <span className="text-white/75">
                              Masuk:{" "}
                              <strong className="text-white">
                                +{pQty * packSize} {baseUnit}
                              </strong>
                            </span>
                            <span className="text-white/75">
                              HPP:{" "}
                              <strong className="text-emerald-300">
                                {pPrice > 0 ? formatRupiah(pPrice / packSize) : "-"} /{baseUnit}
                              </strong>
                            </span>
                          </div>
                        )}

                        {pPrice > 0 && prevPackPrice > 0 && (
                          <div
                            className={`p-2 rounded-lg text-[11px] font-semibold tabular-nums border ${
                              priceDiff > 0
                                ? "bg-rose-500/15 border-rose-400/30 text-rose-200"
                                : priceDiff < 0
                                ? "bg-emerald-500/15 border-emerald-400/30 text-emerald-200"
                                : "bg-white/[0.06] border-white/10 text-white/70"
                            }`}
                          >
                            {priceDiff > 0
                              ? `Harga naik +${formatRupiah(priceDiff)} (+${priceDiffPercent.toFixed(1)}%) /${buyUnit}`
                              : priceDiff < 0
                              ? `Harga turun -${formatRupiah(Math.abs(priceDiff))} (${priceDiffPercent.toFixed(1)}%) /${buyUnit}`
                              : `Harga stabil (${formatRupiah(prevPackPrice)} /${buyUnit})`}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-black/20 border border-white/15">
                        <div>
                          <label className="text-[11px] font-semibold text-white/75 block mb-1">
                            Jumlah ({baseUnit}) *
                          </label>
                          <input
                            type="number"
                            min="0.01"
                            step="any"
                            required
                            value={restockRawQty}
                            onChange={(e) => setRestockRawQty(e.target.value)}
                            className="w-full text-xs font-bold p-2.5 rounded-lg border border-white/15 bg-white/[0.08] text-[#FBF7F4] tabular-nums focus:outline-none focus:ring-2 focus:ring-white/25"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold text-white/75 block mb-1">
                            Harga / {baseUnit} (Rp)
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={restockPurchasePrice}
                            onChange={(e) => setRestockPurchasePrice(e.target.value)}
                            className="w-full text-xs font-bold p-2.5 rounded-lg border border-white/15 bg-white/[0.08] text-[#FBF7F4] tabular-nums focus:outline-none focus:ring-2 focus:ring-white/25"
                          />
                        </div>
                      </div>
                    )}

                    {/* Cost Method */}
                    {effectiveUnitPrice > 0 && (
                      <div className="grid grid-cols-2 gap-2">
                        <label
                          className={`p-2.5 rounded-lg border text-xs cursor-pointer transition ${
                            restockCostMethod === "average"
                              ? "bg-white/[0.12] border-white/40 text-white"
                              : "bg-black/20 border-white/10 text-white/65"
                          }`}
                        >
                          <input
                            type="radio"
                            name="costMethod"
                            value="average"
                            checked={restockCostMethod === "average"}
                            onChange={() => setRestockCostMethod("average")}
                            className="mr-1.5 accent-white"
                          />
                          <strong>Weighted Avg</strong>
                          <div className="text-[11px] text-emerald-300 mt-0.5 tabular-nums">
                            {formatRupiah(simulatedWAC)} /{baseUnit}
                          </div>
                        </label>
                        <label
                          className={`p-2.5 rounded-lg border text-xs cursor-pointer transition ${
                            restockCostMethod === "latest"
                              ? "bg-white/[0.12] border-white/40 text-white"
                              : "bg-black/20 border-white/10 text-white/65"
                          }`}
                        >
                          <input
                            type="radio"
                            name="costMethod"
                            value="latest"
                            checked={restockCostMethod === "latest"}
                            onChange={() => setRestockCostMethod("latest")}
                            className="mr-1.5 accent-white"
                          />
                          <strong>Latest Price</strong>
                          <div className="text-[11px] text-[#F5C6C0] mt-0.5 tabular-nums">
                            {formatRupiah(effectiveUnitPrice)} /{baseUnit}
                          </div>
                        </label>
                      </div>
                    )}

                    {/* Date & Notes */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-semibold text-white/75 block mb-1">
                          Tanggal Restok
                        </label>
                        <input
                          type="date"
                          required
                          value={restockRawDate}
                          onChange={(e) => setRestockRawDate(e.target.value)}
                          className="w-full text-xs p-2.5 rounded-lg border border-white/15 bg-white/[0.08] text-[#FBF7F4] [color-scheme:dark] focus:outline-none focus:ring-2 focus:ring-white/25"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-white/75 block mb-1">
                          Catatan / No. Nota
                        </label>
                        <input
                          type="text"
                          value={restockRawNotes}
                          onChange={(e) => setRestockRawNotes(e.target.value)}
                          placeholder="Opsional"
                          className="w-full text-xs p-2.5 rounded-lg border border-white/15 bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-white/25"
                        />
                      </div>
                    </div>

                    {(selectedRawForRestock as any)?.batchMethod === "FEFO" && (
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-white/75">
                          Tanggal Expired (FEFO — Opsional)
                        </label>
                        <input
                          type="date"
                          value={restockExpiryDate}
                          onChange={(e) => setRestockExpiryDate(e.target.value)}
                          className="w-full text-xs p-2.5 rounded-lg border border-white/15 bg-white/[0.08] text-[#FBF7F4] [color-scheme:dark] focus:outline-none focus:ring-2 focus:ring-white/25"
                        />
                        <p className="text-[10px] text-white/50">
                          Jika diisi, otomatis masuk alert kedaluwarsa di Briefing Pagi Telegram (08.00 WIB) &amp; <code>/expired</code>.
                        </p>
                      </div>
                    )}

                    {totalRestockCost > 0 && (
                      <div className="p-3 rounded-xl bg-black/25 border border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="text-[10px] text-white/55 uppercase font-semibold">
                            Total Belanja
                          </div>
                          <div className="text-base font-bold text-[#FFFFFF] tabular-nums">
                            {formatRupiah(totalRestockCost)}
                          </div>
                        </div>
                        <label className="flex items-center gap-2 text-xs text-white/80 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={restockRecordCash}
                            onChange={(e) => setRestockRecordCash(e.target.checked)}
                            className="h-4 w-4 accent-white rounded"
                          />
                          <span>Catat ke Buku Kas</span>
                        </label>
                      </div>
                    )}

                    {/* Mini Restock History */}
                    <div className="pt-2 border-t border-white/10 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-white/85 flex items-center gap-1.5">
                          <History className="h-3.5 w-3.5 text-[#F5C6C0]" />
                          Riwayat Restok Terakhir
                        </span>
                        <span className="text-[11px] text-white/50 tabular-nums">
                          {rawRestockHistory.length}
                        </span>
                      </div>
                      {loadingRestockHistory ? (
                        <div className="text-xs text-white/55 py-2">Memuat...</div>
                      ) : rawRestockHistory.length === 0 ? (
                        <div className="text-xs text-white/50 py-2">Belum ada riwayat.</div>
                      ) : (
                        <div className="divide-y divide-white/10 max-h-36 overflow-y-auto rounded-lg bg-black/20 border border-white/10">
                          {rawRestockHistory.slice(0, 6).map((item) => (
                            <div
                              key={item.id}
                              className="px-3 py-2 flex items-center justify-between gap-2 text-[11px] tabular-nums"
                            >
                              <div className="min-w-0 truncate">
                                <span className="text-white/60">{formatDate(item.createdAt)}</span>
                                <span className="ml-2 font-bold text-emerald-300">
                                  +{item.changeQty} {baseUnit}
                                </span>
                                {item.supplierName && (
                                  <span className="ml-2 text-white/55">{item.supplierName}</span>
                                )}
                              </div>
                              <span className="font-semibold text-white/85 shrink-0">
                                {item.totalCost ? formatRupiah(item.totalCost) : "-"}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Sticky Footer */}
                  <div className="px-5 py-3.5 border-t border-white/15 bg-black/20 shrink-0 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsRestockRawOpen(false)}
                      className="px-4 py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-[#FBF7F4] font-semibold text-xs transition cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={submittingRestockRaw}
                      className="px-5 py-2 rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] font-bold text-xs transition cursor-pointer disabled:opacity-50"
                    >
                      {submittingRestockRaw ? "Menyimpan..." : "Simpan Restok"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          );
        })()}

      {/* ========================================================================= */}
      {/* MODAL 2: RIWAYAT FLUKTUASI HARGA (Oxblood #3f0e0b sticky header & footer) */}
      {/* ========================================================================= */}
      {isPriceHistoryOpen &&
        selectedRawForPriceHistory &&
        (() => {
          const validPrices = priceHistories
            .map((h) => h.purchasePrice)
            .filter((p): p is number => typeof p === "number" && p > 0);
          const minPrice = validPrices.length > 0 ? Math.min(...validPrices) : null;
          const maxPrice = validPrices.length > 0 ? Math.max(...validPrices) : null;

          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-4">
              <div className="bg-[#3f0e0b] text-[#FBF7F4] rounded-xl border border-white/15 shadow-[0_30px_80px_rgba(0,0,0,0.6)] max-w-xl w-full overflow-hidden flex flex-col max-h-[90vh]">
                <div className="px-5 py-3.5 border-b border-white/15 bg-black/20 flex items-center justify-between shrink-0">
                  <h3 className="text-sm sm:text-base font-bold text-[#FBF7F4] truncate">
                    Riwayat Harga: {selectedRawForPriceHistory.name}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setIsPriceHistoryOpen(false)}
                    className="p-1.5 rounded-lg text-white/65 hover:text-white hover:bg-white/10 transition cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="p-5 overflow-y-auto flex-1 space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs tabular-nums">
                    <div className="p-2.5 rounded-lg bg-black/20 border border-white/10">
                      <div className="text-[10px] text-white/50">HPP Saat Ini</div>
                      <div className="font-bold text-emerald-300 mt-0.5">
                        {selectedRawForPriceHistory.costPerUnit > 0
                          ? formatRupiah(selectedRawForPriceHistory.costPerUnit)
                          : "-"}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-black/20 border border-white/10">
                      <div className="text-[10px] text-white/50">Terakhir</div>
                      <div className="font-bold text-[#F5C6C0] mt-0.5">
                        {selectedRawForPriceHistory.lastPurchasePrice
                          ? formatRupiah(selectedRawForPriceHistory.lastPurchasePrice)
                          : "-"}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-black/20 border border-white/10">
                      <div className="text-[10px] text-white/50">Terendah</div>
                      <div className="font-bold text-sky-300 mt-0.5">
                        {minPrice ? formatRupiah(minPrice) : "-"}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-black/20 border border-white/10">
                      <div className="text-[10px] text-white/50">Tertinggi</div>
                      <div className="font-bold text-rose-300 mt-0.5">
                        {maxPrice ? formatRupiah(maxPrice) : "-"}
                      </div>
                    </div>
                  </div>

                  {loadingPriceHistory ? (
                    <div className="text-xs text-white/60 py-8 text-center">Memuat...</div>
                  ) : priceHistories.length === 0 ? (
                    <div className="text-xs text-white/55 py-8 text-center">
                      Belum ada riwayat harga pembelian.
                    </div>
                  ) : (
                    <div className="bg-black/20 rounded-xl border border-white/10 divide-y divide-white/10">
                      {priceHistories.map((h) => (
                        <div
                          key={h.id}
                          className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs tabular-nums"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-[#FBF7F4] truncate">
                              {h.supplierName || "Tanpa Vendor"}
                            </div>
                            <div className="text-[11px] text-white/55">
                              {formatDate(h.createdAt)} • +{h.changeQty}{" "}
                              {selectedRawForPriceHistory.unit}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="font-bold text-white">
                              {h.purchasePrice
                                ? `${formatRupiah(h.purchasePrice)}/${selectedRawForPriceHistory.unit}`
                                : "-"}
                            </div>
                            {h.priceDiffPercent !== null && h.priceDiffPercent !== undefined && (
                              <span
                                className={`text-[10px] font-bold ${
                                  h.priceDiffPercent > 0
                                    ? "text-rose-300"
                                    : h.priceDiffPercent < 0
                                    ? "text-emerald-300"
                                    : "text-white/50"
                                }`}
                              >
                                {h.priceDiffPercent > 0 ? "+" : ""}
                                {h.priceDiffPercent.toFixed(1)}%
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="px-5 py-3.5 border-t border-white/15 bg-black/20 shrink-0 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setIsPriceHistoryOpen(false)}
                    className="px-4 py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-[#FBF7F4] font-semibold text-xs transition cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

      {/* ========================================================================= */}
      {/* MODAL 3: EDIT BAHAN BAKU (Oxblood #3f0e0b sticky header & footer) */}
      {/* ========================================================================= */}
      {isEditRawModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="bg-[#3f0e0b] text-[#FBF7F4] rounded-xl border border-white/15 shadow-[0_30px_80px_rgba(0,0,0,0.6)] max-w-md w-full overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-5 py-3.5 border-b border-white/15 bg-black/20 flex items-center justify-between shrink-0">
              <h3 className="text-base font-bold text-[#FBF7F4]">Edit Bahan Baku</h3>
              <button
                type="button"
                onClick={() => setIsEditRawModalOpen(false)}
                className="p-1.5 rounded-lg text-white/65 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="flex flex-col flex-1 min-h-0">
              <div className="p-5 overflow-y-auto flex-1 space-y-3.5">
                <div>
                  <label className="text-[11px] font-semibold text-white/75 block mb-1">
                    Nama Bahan
                  </label>
                  <input
                    type="text"
                    required
                    value={editRawName}
                    onChange={(e) => setEditRawName(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-white/15 bg-white/[0.08] font-semibold text-[#FBF7F4] focus:outline-none focus:ring-2 focus:ring-white/25"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-white/75 block mb-1">
                      Kategori
                    </label>
                    <select
                      value={editRawCategory}
                      onChange={(e) => setEditRawCategory(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-lg border border-white/15 font-semibold text-[#FBF7F4] bg-white/[0.08] focus:outline-none focus:ring-2 focus:ring-white/25"
                    >
                      {editRawCategory && !RAW_CATEGORIES.includes(editRawCategory) && (
                        <option value={editRawCategory} style={DARK_OPTION_STYLE}>
                          {editRawCategory} (Lama)
                        </option>
                      )}
                      {RAW_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat} style={DARK_OPTION_STYLE}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-white/75 block mb-1">
                      Satuan
                    </label>
                    <select
                      value={editRawUnit}
                      onChange={(e) => setEditRawUnit(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-lg border border-white/15 font-semibold text-[#FBF7F4] bg-white/[0.08] focus:outline-none focus:ring-2 focus:ring-white/25"
                    >
                      <option value="gram" style={DARK_OPTION_STYLE}>gram (g)</option>
                      <option value="ml" style={DARK_OPTION_STYLE}>mililiter (ml)</option>
                      <option value="pcs" style={DARK_OPTION_STYLE}>pieces (pcs)</option>
                      <option value="kg" style={DARK_OPTION_STYLE}>kilogram (kg)</option>
                      <option value="liter" style={DARK_OPTION_STYLE}>liter (L)</option>
                      <option value="botol" style={DARK_OPTION_STYLE}>botol</option>
                      <option value="pack" style={DARK_OPTION_STYLE}>pack / dus</option>
                      <option value="cup" style={DARK_OPTION_STYLE}>cup</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-white/75 block mb-1">
                      Batas Min. ({editRawUnit})
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={editRawMinStock}
                      onChange={(e) => setEditRawMinStock(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-lg border border-white/15 bg-white/[0.08] font-bold text-[#FBF7F4] tabular-nums focus:outline-none focus:ring-2 focus:ring-white/25"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-white/75 block mb-1">
                      HPP / {editRawUnit} (Rp)
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={editRawCostPerUnit}
                      onChange={(e) => setEditRawCostPerUnit(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-lg border border-white/15 bg-white/[0.08] font-bold text-[#FBF7F4] tabular-nums focus:outline-none focus:ring-2 focus:ring-white/25"
                    />
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-black/20 border border-white/15 space-y-2">
                  <div className="text-[11px] font-bold text-white/85 flex items-center gap-1.5">
                    <Package className="h-3.5 w-3.5 text-[#F5C6C0]" />
                    <span>Kemasan Pembelian</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-[10px] text-white/60 block mb-0.5">Kemasan</label>
                      <input
                        type="text"
                        value={editRawBuyUnit}
                        onChange={(e) => setEditRawBuyUnit(e.target.value)}
                        className="w-full text-xs p-2 rounded-lg border border-white/15 bg-white/[0.08] text-[#FBF7F4] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-white/60 block mb-0.5">
                        Isi ({editRawUnit})
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={editRawPackSize}
                        onChange={(e) => {
                          const newSize = e.target.value;
                          setEditRawPackSize(newSize);
                          const p = parseFloat(editRawPackPrice);
                          const s = parseFloat(newSize);
                          if (p > 0 && s > 0) {
                            setEditRawCostPerUnit(String(Math.round((p / s) * 10000) / 10000));
                          }
                        }}
                        className="w-full text-xs p-2 rounded-lg border border-white/15 bg-white/[0.08] font-bold text-[#FBF7F4] tabular-nums focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-white/60 block mb-0.5">
                        Harga / {editRawBuyUnit || "pack"}
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={editRawPackPrice}
                        onChange={(e) => {
                          const newPrice = e.target.value;
                          setEditRawPackPrice(newPrice);
                          const p = parseFloat(newPrice);
                          const s = parseFloat(editRawPackSize);
                          if (p > 0 && s > 0) {
                            setEditRawCostPerUnit(String(Math.round((p / s) * 10000) / 10000));
                          }
                        }}
                        className="w-full text-xs p-2 rounded-lg border border-white/15 bg-white/[0.08] font-bold text-[#FBF7F4] tabular-nums focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-white/75 block mb-1">
                    Supplier / Vendor
                  </label>
                  <input
                    type="text"
                    value={editRawSupplier}
                    onChange={(e) => setEditRawSupplier(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-white/15 bg-white/[0.08] text-[#FBF7F4] focus:outline-none focus:ring-2 focus:ring-white/25"
                  />
                </div>
              </div>

              <div className="px-5 py-3.5 border-t border-white/15 bg-black/20 shrink-0 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditRawModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-white/15 bg-white/[0.08] hover:bg-white/[0.15] text-[#FBF7F4] transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingEditRaw}
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] transition cursor-pointer disabled:opacity-50"
                >
                  {submittingEditRaw ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: RESTOCK PRODUK JADI (Oxblood #3f0e0b) */}
      {/* ========================================================================= */}
      {isRestockOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-[#3f0e0b] text-[#FBF7F4] rounded-xl max-w-md w-full shadow-[0_30px_80px_rgba(0,0,0,0.6)] border border-white/15 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex justify-between items-center px-5 py-3.5 border-b border-white/15 bg-black/20 shrink-0">
              <h3 className="font-bold text-base text-[#FBF7F4]">
                Restock / Koreksi Stok Produk
              </h3>
              <button
                type="button"
                onClick={() => setIsRestockOpen(false)}
                className="p-1.5 rounded-lg text-white/65 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleRestockSubmit} className="flex flex-col flex-1 min-h-0">
              <div className="p-5 overflow-y-auto flex-1 space-y-3.5">
                <div>
                  <label className="text-[11px] font-semibold text-white/75 block mb-1">
                    Produk
                  </label>
                  <select
                    value={restockProductId}
                    onChange={(e) => {
                      setRestockProductId(e.target.value);
                      setRestockVariantId("");
                    }}
                    className="w-full text-xs font-semibold bg-white/[0.08] text-[#FBF7F4] border border-white/15 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-white/25"
                  >
                    {stockData.products?.map((p: any) => (
                      <option key={p.id} value={p.id} style={DARK_OPTION_STYLE}>
                        {p.name} (Manual: {p.stock} {p.unit})
                      </option>
                    ))}
                  </select>
                </div>

                {(() => {
                  const selectedProd = stockData.products?.find(
                    (p: any) => p.id === restockProductId
                  );
                  const prodVariants: any[] = selectedProd?.variants || [];
                  if (prodVariants.length === 0) return null;
                  return (
                    <div>
                      <label className="text-[11px] font-semibold text-white/75 block mb-1">
                        Varian / Ukuran (Opsional)
                      </label>
                      <select
                        value={restockVariantId}
                        onChange={(e) => setRestockVariantId(e.target.value)}
                        className="w-full text-xs font-semibold bg-white/[0.08] text-[#FBF7F4] border border-white/15 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-white/25"
                      >
                        <option value="" style={DARK_OPTION_STYLE}>
                          Semua Ukuran (Produk Induk)
                        </option>
                        {prodVariants.map((v: any) => (
                          <option key={v.id} value={v.id} style={DARK_OPTION_STYLE}>
                            {v.packaging} {v.size} — Otomatis: {v.maxProducible ?? 0} | Manual:{" "}
                            {v.stock}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })()}

                <div>
                  <label className="text-[11px] font-semibold text-white/75 block mb-1">
                    Alasan Penyesuaian
                  </label>
                  <select
                    value={restockReason}
                    onChange={(e) => setRestockReason(e.target.value)}
                    className="w-full text-xs font-semibold bg-white/[0.08] text-[#FBF7F4] border border-white/15 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-white/25"
                  >
                    <option value="restock" style={DARK_OPTION_STYLE}>
                      Restock Masuk (Tambah)
                    </option>
                    <option value="koreksi" style={DARK_OPTION_STYLE}>
                      Koreksi Opname / Rusak
                    </option>
                    <option value="dibawa ke event" style={DARK_OPTION_STYLE}>
                      Dibawa ke Event
                    </option>
                  </select>
                </div>

                {restockReason === "dibawa ke event" && (
                  <div>
                    <label className="text-[11px] font-semibold text-white/75 block mb-1">
                      Event Tujuan
                    </label>
                    <select
                      value={restockEventId}
                      onChange={(e) => setRestockEventId(e.target.value)}
                      className="w-full text-xs font-semibold bg-white/[0.08] text-[#FBF7F4] border border-white/15 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-white/25"
                    >
                      <option value="" style={DARK_OPTION_STYLE}>
                        -- Pilih Event --
                      </option>
                      {events.map((ev) => (
                        <option key={ev.id} value={ev.id} style={DARK_OPTION_STYLE}>
                          {ev.name} ({ev.status})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="text-[11px] font-semibold text-white/75 block mb-1">
                    Jumlah Perubahan
                  </label>
                  <input
                    type="number"
                    min={restockReason === "restock" ? "1" : undefined}
                    value={restockQty}
                    onChange={(e) => setRestockQty(Number(e.target.value))}
                    placeholder="Contoh: 10 atau -5"
                    className="w-full text-xs font-bold p-2.5 rounded-lg border border-white/15 bg-white/[0.08] text-[#FBF7F4] tabular-nums focus:outline-none focus:ring-2 focus:ring-white/25"
                  />
                </div>
              </div>

              <div className="px-5 py-3.5 border-t border-white/15 bg-black/20 shrink-0 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsRestockOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-white/15 bg-white/[0.08] hover:bg-white/[0.15] text-[#FBF7F4] transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingRestock}
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] transition cursor-pointer disabled:opacity-50"
                >
                  {submittingRestock ? "Menyimpan..." : "Simpan Stok"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 5: ALOKASI KE EVENT (Oxblood #3f0e0b) */}
      {/* ========================================================================= */}
      {isAllocateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-[#3f0e0b] text-[#FBF7F4] rounded-xl max-w-lg w-full shadow-[0_30px_80px_rgba(0,0,0,0.6)] border border-white/15 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex justify-between items-center px-5 py-3.5 border-b border-white/15 bg-black/20 shrink-0">
              <h3 className="font-bold text-base text-[#FBF7F4]">
                Alokasi Stok ke Event Bazaar
              </h3>
              <button
                type="button"
                onClick={() => setIsAllocateOpen(false)}
                className="p-1.5 rounded-lg text-white/65 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAllocateSubmit} className="flex flex-col flex-1 min-h-0">
              <div className="p-5 overflow-y-auto flex-1 space-y-4">
                <div>
                  <label className="text-[11px] font-semibold text-white/75 block mb-1">
                    Pilih Event Bazaar
                  </label>
                  <select
                    value={allocEventId}
                    onChange={(e) => setAllocEventId(e.target.value)}
                    className="w-full text-xs font-semibold bg-white/[0.08] text-[#FBF7F4] border border-white/15 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-white/25"
                  >
                    <option value="" style={DARK_OPTION_STYLE}>
                      -- Pilih Event --
                    </option>
                    {events.map((ev) => (
                      <option key={ev.id} value={ev.id} style={DARK_OPTION_STYLE}>
                        {ev.name} ({ev.status})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  {stockData.products?.map((p: any) => {
                    const item = allocItems.find((a) => a.productId === p.id);
                    return (
                      <div
                        key={p.id}
                        className="p-3 rounded-lg bg-black/20 border border-white/10 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-[#FBF7F4] truncate">{p.name}</div>
                          <div className="text-[11px] text-white/55 tabular-nums">
                            Sisa: {p.stock} {p.unit}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <input
                            type="number"
                            min="0"
                            max={Math.max(0, p.stock)}
                            value={item?.qty || 0}
                            onChange={(e) =>
                              setAllocItems((prev) =>
                                prev.map((it) =>
                                  it.productId === p.id
                                    ? { ...it, qty: Math.max(0, Number(e.target.value)) }
                                    : it
                                )
                              )
                            }
                            className="w-16 p-1.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] border border-white/15 text-center font-bold text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-white/25"
                          />
                          <span className="text-[11px] text-white/60">{p.unit}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="px-5 py-3.5 border-t border-white/15 bg-black/20 shrink-0 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAllocateOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-white/15 bg-white/[0.08] hover:bg-white/[0.15] text-[#FBF7F4] transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingAlloc}
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] transition cursor-pointer disabled:opacity-50"
                >
                  {submittingAlloc ? "Menyimpan..." : "Catat Alokasi"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Format WhatsApp Bahan Baku Menipis */}
      <LowStockWhatsAppModal
        isOpen={isLowStockWaOpen}
        onClose={() => setIsLowStockWaOpen(false)}
        rawMaterials={waMaterialsSource}
      />
    </div>
  );
}
