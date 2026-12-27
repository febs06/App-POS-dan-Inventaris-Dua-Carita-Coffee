"use client";

import { useEffect, useState } from "react";
import { formatRupiah } from "@/lib/format";
import {
  PlusCircle,
  Pencil,
  Trash2,
  Search,
  CheckCircle2,
  XCircle,
  X,
  Upload,
  UploadCloud,
  Loader2,
  AlertTriangle,
  Ruler,
  ChevronDown,
} from "lucide-react";

interface VariantIngredientItem {
  rawMaterialId: string;
  amount: number;
}

interface VariantFormItem {
  id?: string;
  packaging: string; // "Cup" | "Botol"
  size: string; // "Reguler", "Large", "250 ML", "1.000 ML"
  price: number;
  cost: number;
  stock: number;
  isActive: boolean;
  ingredients: VariantIngredientItem[];
}

const DARK_OPTION_STYLE = { backgroundColor: "#2B0707", color: "#FBF7F4" };

const DEFAULT_VARIANTS_TEMPLATE: VariantFormItem[] = [
  { packaging: "Cup", size: "Reguler", price: 13000, cost: 6000, stock: 50, isActive: true, ingredients: [] },
  { packaging: "Cup", size: "Large", price: 16000, cost: 8000, stock: 50, isActive: true, ingredients: [] },
  { packaging: "Botol", size: "250 ML", price: 15000, cost: 7000, stock: 25, isActive: true, ingredients: [] },
  { packaging: "Botol", size: "1.000 ML", price: 55000, cost: 25000, stock: 10, isActive: true, ingredients: [] },
];

export default function ProductsPage() {
  const [activeTab, setActiveTab] = useState<"products" | "categories">("products");
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCatFilter, setSelectedCatFilter] = useState("all");
  const [expandedProductId, setExpandedProductId] = useState<string | null>(null);

  // Raw Materials for Recipe
  const [rawMaterials, setRawMaterials] = useState<any[]>([]);

  // Active Variant Tab Switcher in Recipe Editor
  const [selectedVariantIdx, setSelectedVariantIdx] = useState<number>(0);
  const [copySourceIdx, setCopySourceIdx] = useState<number | null>(null);

  // Product Modal State
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [prodName, setProdName] = useState("");
  const [prodCategoryId, setProdCategoryId] = useState("");
  const [prodPrice, setProdPrice] = useState<number>(0);
  const [prodCost, setProdCost] = useState<number>(0);
  const [prodStock, setProdStock] = useState<number>(0);
  const [prodUnit, setProdUnit] = useState("cup");
  const [prodImageUrl, setProdImageUrl] = useState("");
  const [prodIsActive, setProdIsActive] = useState(true);
  const [prodVariants, setProdVariants] = useState<VariantFormItem[]>(DEFAULT_VARIANTS_TEMPLATE);
  const [submittingProd, setSubmittingProd] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Category Modal State
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<any>(null);
  const [catName, setCatName] = useState("");
  const [catDescription, setCatDescription] = useState("");
  const [submittingCat, setSubmittingCat] = useState(false);

  const compressImageFile = (file: File, maxWidth = 500, quality = 0.8): Promise<File> => {
    return new Promise((resolve) => {
      const img = new Image();
      const reader = new FileReader();
      reader.onload = (e) => {
        img.src = e.target?.result as string;
      };
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          canvas.toBlob(
            (blob) => {
              if (blob) {
                const compressedFile = new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), {
                  type: "image/jpeg",
                  lastModified: Date.now(),
                });
                resolve(compressedFile);
              } else {
                resolve(file);
              }
            },
            "image/jpeg",
            quality
          );
        } else {
          resolve(file);
        }
      };
      img.onerror = () => resolve(file);
      reader.readAsDataURL(file);
    });
  };

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      alert("Ukuran gambar maksimal 10MB");
      return;
    }

    setUploadingImage(true);
    try {
      const fileToUpload = await compressImageFile(file, 500, 0.8);
      const formData = new FormData();
      formData.append("file", fileToUpload);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal mengunggah foto");
      }

      setProdImageUrl(data.url);
    } catch (err: any) {
      console.error(err);
      alert(err.message || "Gagal mengunggah foto");
    } finally {
      setUploadingImage(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [prodRes, catRes, rawRes] = await Promise.all([
        fetch("/api/products", { cache: "no-store" }),
        fetch("/api/categories", { cache: "no-store" }),
        fetch("/api/raw-materials"),
      ]);
      const [prods, cats, rawData] = await Promise.all([
        prodRes.json(),
        catRes.json(),
        rawRes.json(),
      ]);
      if (Array.isArray(prods)) setProducts(prods);
      if (Array.isArray(cats)) setCategories(cats);
      if (rawData && Array.isArray(rawData.materials)) setRawMaterials(rawData.materials);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Per-Variant Recipe Handlers
  const handleAddVariantIngredient = (variantIdx: number) => {
    if (rawMaterials.length === 0) return;
    setProdVariants((prev) =>
      prev.map((v, idx) => {
        if (idx !== variantIdx) return v;
        const currentIngs = v.ingredients || [];
        return {
          ...v,
          ingredients: [...currentIngs, { rawMaterialId: rawMaterials[0].id, amount: 1 }],
        };
      })
    );
  };

  const handleRemoveVariantIngredient = (variantIdx: number, ingIdx: number) => {
    setProdVariants((prev) =>
      prev.map((v, idx) => {
        if (idx !== variantIdx) return v;
        return {
          ...v,
          ingredients: (v.ingredients || []).filter((_, i) => i !== ingIdx),
        };
      })
    );
  };

  const handleVariantIngredientChange = (
    variantIdx: number,
    ingIdx: number,
    field: "rawMaterialId" | "amount",
    value: any
  ) => {
    setProdVariants((prev) =>
      prev.map((v, idx) => {
        if (idx !== variantIdx) return v;
        return {
          ...v,
          ingredients: (v.ingredients || []).map((ing, i) =>
            i === ingIdx ? { ...ing, [field]: value } : ing
          ),
        };
      })
    );
  };

  const handleCopyRecipe = (targetIdx: number, sourceIdx: number) => {
    const source = prodVariants[sourceIdx];
    if (!source || !source.ingredients || source.ingredients.length === 0) {
      alert("Varian sumber belum memiliki resep untuk disalin.");
      return;
    }
    const cloned = JSON.parse(JSON.stringify(source.ingredients));
    setProdVariants((prev) =>
      prev.map((v, idx) => (idx === targetIdx ? { ...v, ingredients: cloned } : v))
    );
    setCopySourceIdx(null);
  };

  const calculateVariantHpp = (variant?: VariantFormItem) => {
    if (!variant || !variant.ingredients) return 0;
    return variant.ingredients.reduce((sum, ing) => {
      const raw = rawMaterials.find((r) => r.id === ing.rawMaterialId);
      if (!raw) return sum;
      return sum + (Number(ing.amount) || 0) * (raw.costPerUnit || 0);
    }, 0);
  };

  const handleApplyHppToVariant = (variantIdx: number) => {
    const v = prodVariants[variantIdx];
    if (!v) return;
    const hpp = calculateVariantHpp(v);
    const rounded = Math.round(hpp * 100) / 100;
    updateVariant(variantIdx, "cost", rounded);
    if (variantIdx === 0) {
      setProdCost(rounded);
    }
  };

  // Product Form Open
  const handleOpenNewProduct = () => {
    setEditingProduct(null);
    setProdName("");
    setProdCategoryId(categories.length > 0 ? categories[0].id : "");
    setProdPrice(0);
    setProdCost(0);
    setProdStock(0);
    setProdUnit("cup");
    setProdImageUrl("");
    setProdIsActive(true);
    setProdVariants(DEFAULT_VARIANTS_TEMPLATE.map((v) => ({ ...v, ingredients: [] })));
    setSelectedVariantIdx(0);
    setCopySourceIdx(null);
    setIsProductModalOpen(true);
  };

  const handleOpenEditProduct = (p: any) => {
    setEditingProduct(p);
    setProdName(p.name);
    setProdCategoryId(p.categoryId);
    setProdPrice(Number.isFinite(Number(p.price)) ? Number(p.price) : 0);
    setProdCost(Number.isFinite(Number(p.cost)) ? Number(p.cost) : 0);
    setProdStock(Number.isFinite(Number(p.stock)) ? Number(p.stock) : 0);
    setProdUnit(p.unit);
    setProdImageUrl(p.imageUrl || "");
    setProdIsActive(p.isActive);
    setSelectedVariantIdx(0);
    setCopySourceIdx(null);

    if (p.variants && Array.isArray(p.variants) && p.variants.length > 0) {
      setProdVariants(
        p.variants.map((v: any) => ({
          id: v.id,
          packaging: v.packaging || "Cup",
          size: v.size,
          price: Number.isFinite(Number(v.price)) ? Number(v.price) : 0,
          cost: Number.isFinite(Number(v.cost)) ? Number(v.cost) : 0,
          stock: Number.isFinite(Number(v.stock)) ? Number(v.stock) : 0,
          isActive: v.isActive,
          ingredients: Array.isArray(v.ingredients)
            ? v.ingredients.map((ing: any) => ({
                rawMaterialId: ing.rawMaterialId,
                amount: Number(ing.amount) || 0,
              }))
            : [],
        }))
      );
    } else {
      setProdVariants(DEFAULT_VARIANTS_TEMPLATE.map((v) => ({ ...v, ingredients: [] })));
    }

    setIsProductModalOpen(true);
  };

  const updateVariant = (index: number, field: keyof VariantFormItem, value: any) => {
    setProdVariants((prev) => {
      const updated = prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item));
      if (index === 0 && field === "price" && prodPrice === prev[0].price) {
        setProdPrice(Number.isFinite(Number(value)) ? Number(value) : 0);
      }
      if (index === 0 && field === "cost" && prodCost === prev[0].cost) {
        setProdCost(Number.isFinite(Number(value)) ? Number(value) : 0);
      }
      return updated;
    });
  };

  const toggleVariantActive = (index: number) => {
    setProdVariants((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, isActive: !item.isActive } : item))
    );
  };

  const handleSubmitProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingProd(true);

    try {
      const primaryVariant = prodVariants.find((v) => v.isActive) || prodVariants[0];
      const effectivePrice = editingProduct
        ? primaryVariant
          ? primaryVariant.price
          : prodPrice
        : prodPrice;
      const effectiveCost = editingProduct
        ? primaryVariant
          ? primaryVariant.cost
          : prodCost
        : prodCost;

      const url = "/api/products";
      const method = editingProduct ? "PUT" : "POST";
      const payload = {
        ...(editingProduct && { id: editingProduct.id }),
        name: prodName,
        categoryId: prodCategoryId,
        price: effectivePrice,
        cost: effectiveCost,
        stock: prodStock,
        unit: prodUnit,
        imageUrl: prodImageUrl,
        isActive: prodIsActive,
        variants: prodVariants.map((v) => ({
          id: v.id,
          packaging: v.packaging,
          size: v.size,
          price: Number.isFinite(Number(v.price)) ? Number(v.price) : 0,
          cost: Number.isFinite(Number(v.cost)) ? Number(v.cost) : 0,
          stock: Number.isFinite(Number(v.stock)) ? Number(v.stock) : 0,
          isActive: v.isActive,
          ingredients: (v.ingredients || []).filter(
            (ing) => ing.rawMaterialId && Number(ing.amount) > 0
          ),
        })),
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Gagal menyimpan produk");
      }

      setIsProductModalOpen(false);
      loadData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmittingProd(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm("Hapus produk menu ini?")) return;
    try {
      const res = await fetch(`/api/products?id=${id}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.error || "Gagal menghapus produk.");
        return;
      }
      loadData();
    } catch (err) {
      console.error(err);
      alert("Terjadi kesalahan jaringan saat menghapus produk.");
    }
  };

  // Category Actions
  const handleOpenNewCategory = () => {
    setEditingCategory(null);
    setCatName("");
    setCatDescription("");
    setIsCategoryModalOpen(true);
  };

  const handleOpenEditCategory = (c: any) => {
    setEditingCategory(c);
    setCatName(c.name);
    setCatDescription(c.description || "");
    setIsCategoryModalOpen(true);
  };

  const handleSubmitCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingCat(true);

    try {
      const url = "/api/categories";
      const method = editingCategory ? "PUT" : "POST";
      const payload = {
        ...(editingCategory && { id: editingCategory.id }),
        name: catName,
        description: catDescription,
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Gagal menyimpan kategori");
      }

      setIsCategoryModalOpen(false);
      loadData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmittingCat(false);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!confirm("Hapus kategori ini?")) return;
    try {
      const res = await fetch(`/api/categories?id=${id}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.error || "Gagal menghapus kategori.");
        return;
      }
      loadData();
    } catch (err) {
      console.error(err);
      alert("Terjadi kesalahan jaringan saat menghapus kategori.");
    }
  };

  // Filtered products
  const filteredProducts = products.filter((p) => {
    const matchCat = selectedCatFilter === "all" || p.categoryId === selectedCatFilter;
    const matchSearch =
      !searchQuery.trim() || p.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  // Stats
  const activeProductsCount = products.filter((p) => p.isActive).length;

  // Helper: live HPP for a variant
  const getVariantLiveHpp = (v: any) =>
    v.calculatedHpp && v.calculatedHpp > 0 ? v.calculatedHpp : v.cost || 0;

  // Calculate margin preview for New Product modal
  const marginNominal = prodPrice - prodCost;
  const marginPercent = prodPrice > 0 ? Math.round((marginNominal / prodPrice) * 100) : 0;

  return (
    <div
      className="-mx-4 -mt-6 -mb-20 px-4 pt-5 pb-28 sm:-mx-6 sm:px-6 md:-mx-8 md:-mt-7 md:-mb-8 md:px-7 md:pt-6 md:pb-10 min-h-[calc(100vh-56px)] text-[#FBF7F4] space-y-5"
      style={{
        background:
          "radial-gradient(ellipse 90% 70% at 22% 12%, #5E1210 0%, #340908 48%, #210505 100%)",
      }}
    >
      {/* Slim 1-Row Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/15 pb-3.5">
        <h1 className="font-bold text-lg sm:text-xl text-[#FBF7F4] tracking-tight">
          Menu &amp; Produk
        </h1>

        {activeTab === "products" ? (
          <button
            type="button"
            onClick={handleOpenNewProduct}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-[#F5EDE8] active:scale-95 text-[#4C0908] font-bold text-xs transition cursor-pointer whitespace-nowrap w-full sm:w-auto"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>Tambah Menu</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleOpenNewCategory}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-[#F5EDE8] active:scale-95 text-[#4C0908] font-bold text-xs transition cursor-pointer whitespace-nowrap w-full sm:w-auto"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>Tambah Kategori</span>
          </button>
        )}
      </div>

      {/* Unified Hairline Stat Strip */}
      <div className="grid grid-cols-3 py-3 border-b border-white/15 divide-x divide-white/10">
        <div className="pr-3 min-w-0">
          <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider">
            Total Menu
          </div>
          <div className="text-sm sm:text-base font-bold text-[#FBF7F4] mt-0.5 tabular-nums truncate">
            {products.length}
          </div>
        </div>

        <div className="px-3 sm:px-4 min-w-0">
          <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider">
            Aktif
          </div>
          <div className="text-sm sm:text-base font-bold text-emerald-300 mt-0.5 tabular-nums truncate">
            {activeProductsCount}
          </div>
        </div>

        <div className="pl-3 sm:pl-4 min-w-0">
          <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider">
            Kategori
          </div>
          <div className="text-sm sm:text-base font-bold text-[#F5C6C0] mt-0.5 tabular-nums truncate">
            {categories.length}
          </div>
        </div>
      </div>

      {/* Underline Tabs + Inline Filter/Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-white/15 pb-3 md:pb-0">
        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={() => setActiveTab("products")}
            className={`pb-2.5 text-xs border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === "products"
                ? "border-white text-white font-bold"
                : "border-transparent text-white/60 hover:text-white font-medium"
            }`}
          >
            Daftar Menu ({products.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("categories")}
            className={`pb-2.5 text-xs border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === "categories"
                ? "border-white text-white font-bold"
                : "border-transparent text-white/60 hover:text-white font-medium"
            }`}
          >
            Kategori Menu ({categories.length})
          </button>
        </div>

        {activeTab === "products" && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 md:pb-2">
            <select
              value={selectedCatFilter}
              onChange={(e) => setSelectedCatFilter(e.target.value)}
              className="text-xs font-semibold bg-white/[0.08] text-[#FBF7F4] border border-white/20 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-white/25 cursor-pointer"
            >
              <option value="all" style={DARK_OPTION_STYLE}>
                Semua Kategori
              </option>
              {categories.map((c) => (
                <option key={c.id} value={c.id} style={DARK_OPTION_STYLE}>
                  {c.name}
                </option>
              ))}
            </select>

            <div className="relative w-full sm:w-56">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-white/45" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama menu..."
                className="w-full text-xs pl-9 pr-3 py-1.5 rounded-lg bg-white/[0.06] text-[#FBF7F4] placeholder:text-white/45 border border-white/15 focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/35"
              />
            </div>
          </div>
        )}
      </div>

      {/* Tab 1: Products Compact Per-Row List */}
      {activeTab === "products" && (
        <>
          {loading ? (
            <div className="py-12 text-center text-xs text-white/65">
              Memuat daftar menu produk...
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="py-12 px-4 text-center text-xs text-white/65 bg-[#1C0505]/50 rounded-xl border border-dashed border-white/20">
              Tidak ada menu produk yang sesuai dengan filter.
            </div>
          ) : (
            <div className="bg-[#1C0505]/65 backdrop-blur-sm border border-white/15 rounded-xl divide-y divide-white/10 overflow-hidden">
              {filteredProducts.map((p) => {
                const variants: any[] = Array.isArray(p.variants) ? p.variants : [];
                const activeVars = variants.filter((v) => v.isActive);
                const isExpanded = expandedProductId === p.id;

                // Price range from active variants
                const prices =
                  activeVars.length > 0 ? activeVars.map((v) => Number(v.price) || 0) : [Number(p.price) || 0];
                const minPrice = Math.min(...prices);
                const maxPrice = Math.max(...prices);
                const priceRangeLabel =
                  minPrice === maxPrice
                    ? formatRupiah(minPrice)
                    : `${formatRupiah(minPrice)} – ${formatRupiah(maxPrice)}`;

                // Readiness badge
                const hasVariantRecipes = activeVars.some(
                  (v) => v.ingredients && v.ingredients.length > 0
                );
                let readinessLabel = "Siap";
                let readinessCls = "bg-emerald-500/20 text-emerald-200 border-emerald-400/30";
                if (hasVariantRecipes) {
                  const readyCount = activeVars.filter(
                    (v) => v.isAvailableByIngredients !== false && (v.maxProducible ?? 0) > 0
                  ).length;
                  if (readyCount === 0) {
                    readinessLabel = "Habis";
                    readinessCls = "bg-rose-500/20 text-rose-200 border-rose-400/30";
                  } else if (readyCount < activeVars.length) {
                    readinessLabel = `Menipis (${readyCount}/${activeVars.length})`;
                    readinessCls = "bg-amber-500/20 text-amber-200 border-amber-400/30";
                  }
                } else if (p.stock <= 0) {
                  readinessLabel = "Habis";
                  readinessCls = "bg-rose-500/20 text-rose-200 border-rose-400/30";
                } else if (p.stock <= 10) {
                  readinessLabel = "Menipis";
                  readinessCls = "bg-amber-500/20 text-amber-200 border-amber-400/30";
                }

                return (
                  <div key={p.id} className="hover:bg-white/[0.02] transition">
                    {/* Compact Row: 1-line md+, 2-line mobile */}
                    <div className="px-4 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-2 md:gap-4">
                      {/* Top/Left: Thumbnail + Name + Category */}
                      <div className="flex items-center justify-between gap-2.5 min-w-0 flex-1">
                        <div className="flex items-center gap-3 min-w-0">
                          {p.imageUrl ? (
                            <img
                              src={p.imageUrl}
                              alt={p.name}
                              className="h-10 w-10 md:h-11 md:w-11 rounded-lg object-cover bg-black/30 border border-white/15 shrink-0"
                            />
                          ) : (
                            <div className="h-10 w-10 md:h-11 md:w-11 rounded-lg bg-white/[0.08] text-[#F5C6C0] font-bold flex items-center justify-center text-xs border border-white/15 shrink-0">
                              {p.name.slice(0, 2).toUpperCase()}
                            </div>
                          )}

                          <div className="min-w-0">
                            <div className="font-bold text-xs md:text-sm text-[#FBF7F4] truncate">
                              {p.name}
                            </div>
                            <div className="text-[11px] text-white/55 truncate">
                              {p.category?.name || "Tanpa Kategori"} &bull;{" "}
                              <span className="tabular-nums">
                                {activeVars.length > 0 ? `${activeVars.length} varian` : p.unit}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Mobile active status badge */}
                        <div className="md:hidden shrink-0">
                          {p.isActive ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 whitespace-nowrap">
                              Aktif
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-white/10 text-white/60 border border-white/15 whitespace-nowrap">
                              Nonaktif
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Desktop Middle */}
                      <div className="hidden md:flex items-center gap-3 shrink-0 text-xs">
                        <span className="font-bold text-[#FFFFFF] tabular-nums whitespace-nowrap">
                          {priceRangeLabel}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md border whitespace-nowrap ${readinessCls}`}
                        >
                          {readinessLabel}
                        </span>
                        {p.isActive ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 whitespace-nowrap">
                            <CheckCircle2 className="h-3 w-3 shrink-0" /> Aktif
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-white/10 text-white/60 border border-white/15 whitespace-nowrap">
                            <XCircle className="h-3 w-3 shrink-0" /> Nonaktif
                          </span>
                        )}
                      </div>

                      {/* Bottom (mobile) / Right (desktop) */}
                      <div className="flex items-center justify-between md:justify-end gap-2 shrink-0">
                        <div className="md:hidden flex items-center gap-2 min-w-0">
                          <span className="text-xs font-bold text-[#FFFFFF] tabular-nums truncate">
                            {priceRangeLabel}
                          </span>
                          <span
                            className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md border whitespace-nowrap shrink-0 ${readinessCls}`}
                          >
                            {readinessLabel}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setExpandedProductId(isExpanded ? null : p.id)}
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
                            onClick={() => handleOpenEditProduct(p)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] text-white/90 text-xs font-semibold transition cursor-pointer whitespace-nowrap"
                            title="Edit Menu"
                          >
                            <Pencil className="h-3.5 w-3.5 text-white/75" />
                            <span className="hidden sm:inline">Edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p.id)}
                            className="p-1.5 rounded-lg bg-white/[0.08] hover:bg-rose-500/20 text-white/75 hover:text-rose-200 transition cursor-pointer"
                            title="Hapus Menu"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Expandable Detail Panel: Variant Breakdown */}
                    {isExpanded && (
                      <div className="bg-black/25 border-t border-white/10 px-4 py-3 space-y-2">
                        {variants.length === 0 ? (
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white/75">
                            <div>
                              Harga: <strong className="text-white tabular-nums">{formatRupiah(p.price)}</strong>{" "}
                              &bull; Modal: <strong className="tabular-nums">{formatRupiah(p.cost)}</strong>{" "}
                              &bull; Margin:{" "}
                              <strong className="text-emerald-300 tabular-nums">
                                {formatRupiah(p.price - p.cost)} (
                                {p.price > 0 ? Math.round(((p.price - p.cost) / p.price) * 100) : 0}%)
                              </strong>
                            </div>
                            <span className="text-[11px] text-white/60 tabular-nums">
                              Stok: {p.stock} {p.unit}
                            </span>
                          </div>
                        ) : (
                          <div className="divide-y divide-white/10">
                            {variants.map((v: any) => {
                              const liveHpp = getVariantLiveHpp(v);
                              const hasLiveDiff =
                                v.calculatedHpp > 0 && Math.abs(v.calculatedHpp - (v.cost || 0)) >= 1;
                              const varProfit = (v.price || 0) - liveHpp;
                              const varMargin =
                                v.price > 0 ? Math.round((varProfit / v.price) * 100) : 0;
                              const isVarReady =
                                v.isAvailableByIngredients !== false && (v.maxProducible ?? 0) > 0;

                              return (
                                <div
                                  key={v.id || `${v.packaging}-${v.size}`}
                                  className={`py-2 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-4 text-xs ${
                                    v.isActive ? "" : "opacity-50"
                                  }`}
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className="font-bold text-[#FBF7F4] whitespace-nowrap">
                                      {v.packaging} {v.size}
                                    </span>
                                    <span
                                      className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md border whitespace-nowrap ${
                                        !v.isActive
                                          ? "bg-white/10 text-white/60 border-white/15"
                                          : isVarReady
                                          ? "bg-emerald-500/20 text-emerald-200 border-emerald-400/30"
                                          : "bg-rose-500/20 text-rose-200 border-rose-400/30"
                                      }`}
                                    >
                                      {!v.isActive
                                        ? "Nonaktif"
                                        : isVarReady
                                        ? `${v.maxProducible ?? 0} porsi`
                                        : "Habis"}
                                    </span>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] tabular-nums">
                                    <span className="text-white/80">
                                      Harga:{" "}
                                      <strong className="text-[#FFFFFF]">
                                        {formatRupiah(v.price || 0)}
                                      </strong>
                                    </span>
                                    <span
                                      className="text-white/70"
                                      title={
                                        hasLiveDiff
                                          ? `HPP Live dari resep: ${formatRupiah(v.calculatedHpp)} (Modal tersimpan: ${formatRupiah(v.cost || 0)})`
                                          : undefined
                                      }
                                    >
                                      HPP:{" "}
                                      <strong className="text-[#F5C6C0]">
                                        {formatRupiah(liveHpp)}
                                      </strong>
                                      {hasLiveDiff && (
                                        <span className="ml-1 text-[10px] text-amber-300">*</span>
                                      )}
                                    </span>
                                    <span
                                      className={
                                        varProfit < 0 ? "text-rose-300 font-semibold" : "text-emerald-300 font-semibold"
                                      }
                                    >
                                      Margin: {formatRupiah(varProfit)} ({varMargin}%)
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Tab 2: Categories */}
      {activeTab === "categories" && (
        <>
          {categories.length === 0 ? (
            <div className="py-12 px-4 text-center text-xs text-white/65 bg-[#1C0505]/50 rounded-xl border border-dashed border-white/20">
              Belum ada kategori terdaftar.
            </div>
          ) : (
            <div className="bg-[#1C0505]/65 backdrop-blur-sm border border-white/15 rounded-xl divide-y divide-white/10 overflow-hidden">
              {categories.map((c) => (
                <div
                  key={c.id}
                  className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-white/[0.02] transition"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-[#FBF7F4] truncate">{c.name}</div>
                    <div className="text-xs text-white/55 truncate mt-0.5">
                      {c.description || "Tidak ada deskripsi"}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-semibold text-[#F5C6C0] tabular-nums whitespace-nowrap">
                      {c._count?.products || 0} menu
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleOpenEditCategory(c)}
                        className="p-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] text-white/85 transition cursor-pointer"
                        title="Edit Kategori"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(c.id)}
                        className="p-1.5 rounded-lg bg-white/[0.08] hover:bg-rose-500/20 text-white/75 hover:text-rose-200 transition cursor-pointer"
                        title="Hapus Kategori"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Modal: Tambah / Edit Produk (Oxblood #3f0e0b with sticky header & footer) */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-[#3f0e0b] text-[#FBF7F4] rounded-xl max-w-xl w-full shadow-[0_30px_80px_rgba(0,0,0,0.6)] border border-white/15 max-h-[90vh] flex flex-col overflow-hidden">
            {/* Sticky Header */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/15 bg-black/20 shrink-0">
              <h3 className="font-bold text-base text-[#FBF7F4]">
                {editingProduct ? "Edit Menu Produk" : "Tambah Menu Produk Baru"}
              </h3>
              <button
                type="button"
                onClick={() => setIsProductModalOpen(false)}
                className="p-1.5 rounded-lg text-white/65 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitProduct} className="flex flex-col flex-1 min-h-0">
              {/* Scrollable Body */}
              <div className="p-5 overflow-y-auto flex-1 space-y-4">
                <div>
                  <label className="text-xs font-semibold text-white/80 block mb-1">
                    Nama Produk / Menu *
                  </label>
                  <input
                    type="text"
                    required
                    value={prodName}
                    onChange={(e) => setProdName(e.target.value)}
                    placeholder="Contoh: Matcha Oat Latte"
                    className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 border border-white/15 focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/35"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-xs font-semibold text-white/80 block mb-1">
                      Kategori *
                    </label>
                    <select
                      required
                      value={prodCategoryId}
                      onChange={(e) => setProdCategoryId(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] border border-white/15 focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/35"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id} style={DARK_OPTION_STYLE}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-white/80 block mb-1">
                      Satuan Takaran *
                    </label>
                    <select
                      value={prodUnit}
                      onChange={(e) => setProdUnit(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] border border-white/15 focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/35"
                    >
                      <option value="cup" style={DARK_OPTION_STYLE}>Cup</option>
                      <option value="pcs" style={DARK_OPTION_STYLE}>Pcs</option>
                      <option value="porsi" style={DARK_OPTION_STYLE}>Porsi</option>
                      <option value="box" style={DARK_OPTION_STYLE}>Box</option>
                      <option value="botol" style={DARK_OPTION_STYLE}>Botol</option>
                    </select>
                  </div>
                </div>

                {!editingProduct && (
                  <>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="text-xs font-semibold text-white/80 block mb-1">
                          Harga Jual (Rp) *
                        </label>
                        <input
                          type="number"
                          required
                          min="0"
                          value={Number.isFinite(prodPrice) ? prodPrice : ""}
                          onChange={(e) =>
                            setProdPrice(e.target.value === "" ? 0 : Number(e.target.value))
                          }
                          className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] border border-white/15 font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/35"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-semibold text-white/80 block mb-1">
                          Modal / HPP (Rp)
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={Number.isFinite(prodCost) ? prodCost : ""}
                          onChange={(e) =>
                            setProdCost(e.target.value === "" ? 0 : parseFloat(e.target.value) || 0)
                          }
                          className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] border border-white/15 tabular-nums focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/35"
                        />
                      </div>
                    </div>

                    <div className="p-3 bg-emerald-500/15 rounded-lg border border-emerald-400/25 flex items-center justify-between gap-2 text-xs">
                      <div className="text-emerald-200 tabular-nums">
                        <span className="font-semibold">Estimasi Margin: </span>
                        {formatRupiah(marginNominal)} / {prodUnit}
                      </div>
                      <div className="font-bold text-emerald-100 bg-black/20 px-2 py-0.5 rounded-md border border-emerald-400/25 tabular-nums whitespace-nowrap">
                        {marginPercent}%
                      </div>
                    </div>
                  </>
                )}

                {/* Varian Ukuran & Kemasan */}
                <div className="p-3.5 rounded-xl bg-black/20 border border-white/15 space-y-2.5">
                  <div>
                    <div className="text-xs font-bold text-[#FBF7F4] flex flex-wrap items-center gap-1.5">
                      <Ruler className="h-3.5 w-3.5 text-[#F5C6C0]" />
                      <span>Pilihan Kemasan &amp; Ukuran</span>
                      <span className="text-[10px] bg-white/15 text-white px-2 py-0.5 rounded-md font-semibold tabular-nums">
                        {prodVariants.filter((v) => v.isActive).length} Aktif
                      </span>
                    </div>
                    <p className="text-[11px] text-white/55 mt-0.5">
                      Pilihan ukuran ini yang muncul di modal saat kasir memilih menu di POS.
                    </p>
                  </div>

                  <div className="space-y-2">
                    {prodVariants.map((v, idx) => (
                      <div
                        key={v.id || `${v.packaging}-${v.size}-${idx}`}
                        className={`p-2.5 rounded-lg border transition ${
                          v.isActive
                            ? "bg-white/[0.06] border-white/25"
                            : "bg-black/20 border-white/10 opacity-60"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                          <label className="flex items-center gap-2 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={v.isActive}
                              onChange={() => toggleVariantActive(idx)}
                              className="rounded accent-white h-4 w-4"
                            />
                            <span className="text-xs font-bold text-[#FBF7F4]">
                              {v.packaging} {v.size}
                            </span>
                          </label>

                          {v.isActive && v.price > 0 && (
                            <div
                              className={`text-[11px] font-semibold tabular-nums ${
                                v.cost > v.price ? "text-rose-300" : "text-emerald-300"
                              }`}
                            >
                              Margin: {formatRupiah(v.price - v.cost)} (
                              {Math.round(((v.price - v.cost) / v.price) * 100)}%)
                            </div>
                          )}
                        </div>

                        {v.isActive && (
                          <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-white/10">
                            <div>
                              <label className="text-[10px] font-semibold text-white/60 block mb-0.5">
                                Harga Jual (Rp)
                              </label>
                              <input
                                type="number"
                                min="0"
                                value={Number.isFinite(v.price) ? v.price : ""}
                                onChange={(e) =>
                                  updateVariant(
                                    idx,
                                    "price",
                                    e.target.value === "" ? 0 : Number(e.target.value)
                                  )
                                }
                                placeholder="15000"
                                className="w-full text-xs font-bold p-1.5 rounded-lg border border-white/15 bg-white/[0.08] text-[#FBF7F4] tabular-nums focus:outline-none focus:ring-2 focus:ring-white/25"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-semibold text-white/60 block mb-0.5">
                                Modal / HPP (Rp)
                              </label>
                              <input
                                type="number"
                                min="0"
                                step="any"
                                value={Number.isFinite(v.cost) ? v.cost : ""}
                                onChange={(e) =>
                                  updateVariant(
                                    idx,
                                    "cost",
                                    e.target.value === "" ? 0 : parseFloat(e.target.value) || 0
                                  )
                                }
                                placeholder="7000"
                                className="w-full text-xs p-1.5 rounded-lg border border-white/15 bg-white/[0.08] text-[#FBF7F4] tabular-nums focus:outline-none focus:ring-2 focus:ring-white/25"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Komposisi & Resep Bahan Baku per Varian (BOM) */}
                <div className="p-3.5 rounded-xl bg-black/20 border border-white/15 space-y-3">
                  <div>
                    <label className="text-xs font-bold text-[#FBF7F4] block">
                      Komposisi &amp; Resep Bahan Baku per Varian (BOM)
                    </label>
                    <p className="text-[11px] text-white/55">
                      Setiap varian ukuran &amp; kemasan memiliki resep dan wadah fisiknya masing-masing.
                    </p>
                  </div>

                  {/* Variant Tab Switcher */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                    {prodVariants.map((v, idx) => {
                      const isSelected = selectedVariantIdx === idx;
                      const ingCount = (v.ingredients || []).length;

                      return (
                        <button
                          key={v.id || `${v.packaging}-${v.size}-tab-${idx}`}
                          type="button"
                          onClick={() => {
                            setSelectedVariantIdx(idx);
                            setCopySourceIdx(null);
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition flex items-center gap-1.5 border cursor-pointer whitespace-nowrap ${
                            isSelected
                              ? "bg-white text-[#4C0908] font-bold border-white"
                              : v.isActive
                              ? "bg-white/[0.06] text-white/80 border-white/15 hover:bg-white/[0.12]"
                              : "bg-black/20 text-white/40 border-white/10 opacity-60"
                          }`}
                        >
                          <span>
                            {v.packaging} {v.size}
                          </span>
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded-md font-bold tabular-nums ${
                              isSelected
                                ? "bg-[#4C0908]/10 text-[#4C0908]"
                                : "bg-white/10 text-white/75"
                            }`}
                          >
                            {ingCount}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Selected Variant Recipe Content */}
                  {(() => {
                    const currentVariant = prodVariants[selectedVariantIdx] || prodVariants[0];
                    if (!currentVariant) return null;
                    const currentHpp = calculateVariantHpp(currentVariant);
                    const isCostSynced =
                      currentVariant.cost === Math.round(currentHpp * 100) / 100;
                    const otherVariantsWithRecipes = prodVariants
                      .map((v, i) => ({ v, i }))
                      .filter(
                        ({ i, v }) =>
                          i !== selectedVariantIdx && (v.ingredients || []).length > 0
                      );

                    return (
                      <div className="p-3 bg-white/[0.04] rounded-lg border border-white/10 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-[#FBF7F4]">
                              Resep: {currentVariant.packaging} {currentVariant.size}
                            </span>
                            {currentVariant.isActive ? (
                              <span className="text-[10px] font-semibold text-emerald-200 bg-emerald-500/20 px-2 py-0.5 rounded-md border border-emerald-400/30">
                                Aktif
                              </span>
                            ) : (
                              <span className="text-[10px] font-semibold text-white/55 bg-white/10 px-2 py-0.5 rounded-md">
                                Nonaktif
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {otherVariantsWithRecipes.length > 0 && (
                              <select
                                value={copySourceIdx ?? ""}
                                onChange={(e) => {
                                  if (e.target.value !== "") {
                                    handleCopyRecipe(selectedVariantIdx, Number(e.target.value));
                                  }
                                }}
                                className="text-xs font-semibold bg-white/[0.08] border border-white/20 text-[#FBF7F4] rounded-lg px-2.5 py-1.5 hover:bg-white/[0.15] transition cursor-pointer focus:outline-none whitespace-nowrap"
                              >
                                <option value="" style={DARK_OPTION_STYLE}>
                                  Salin Resep...
                                </option>
                                {otherVariantsWithRecipes.map(({ v, i }) => (
                                  <option key={i} value={i} style={DARK_OPTION_STYLE}>
                                    {v.packaging} {v.size} ({v.ingredients.length} bahan)
                                  </option>
                                ))}
                              </select>
                            )}

                            <button
                              type="button"
                              onClick={() => handleAddVariantIngredient(selectedVariantIdx)}
                              className="text-xs font-bold text-[#4C0908] bg-white hover:bg-[#F5EDE8] px-3 py-1.5 rounded-lg transition flex items-center gap-1 cursor-pointer whitespace-nowrap"
                            >
                              <PlusCircle className="h-3.5 w-3.5" />
                              <span>Tambah Bahan</span>
                            </button>
                          </div>
                        </div>

                        {!currentVariant.ingredients ||
                        currentVariant.ingredients.length === 0 ? (
                          <div className="p-4 rounded-lg bg-black/20 border border-dashed border-white/15 text-center text-xs text-white/55 space-y-1">
                            <div>
                              Belum ada komposisi bahan untuk{" "}
                              <strong className="text-[#FBF7F4]">
                                {currentVariant.packaging} {currentVariant.size}
                              </strong>
                              .
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                            {currentVariant.ingredients.map((ing, ingIdx) => {
                              const selectedMat = rawMaterials.find(
                                (r) => r.id === ing.rawMaterialId
                              );
                              const itemCost =
                                (Number(ing.amount) || 0) * (selectedMat?.costPerUnit || 0);

                              return (
                                <div
                                  key={ingIdx}
                                  className="flex flex-col sm:flex-row sm:items-center gap-2 p-2.5 rounded-lg bg-black/20 border border-white/10"
                                >
                                  <select
                                    value={ing.rawMaterialId}
                                    onChange={(e) =>
                                      handleVariantIngredientChange(
                                        selectedVariantIdx,
                                        ingIdx,
                                        "rawMaterialId",
                                        e.target.value
                                      )
                                    }
                                    className="w-full sm:flex-1 text-xs font-semibold p-2 rounded-lg border border-white/15 text-[#FBF7F4] bg-white/[0.08] focus:outline-none focus:ring-2 focus:ring-white/25"
                                  >
                                    {rawMaterials.map((r) => (
                                      <option key={r.id} value={r.id} style={DARK_OPTION_STYLE}>
                                        {r.name} (Sisa: {r.stock} {r.unit} |{" "}
                                        {formatRupiah(r.costPerUnit || 0)}/{r.unit})
                                      </option>
                                    ))}
                                  </select>

                                  <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
                                    <div className="flex items-center gap-1.5">
                                      <input
                                        type="number"
                                        step="any"
                                        min="0.01"
                                        value={ing.amount}
                                        onChange={(e) =>
                                          handleVariantIngredientChange(
                                            selectedVariantIdx,
                                            ingIdx,
                                            "amount",
                                            parseFloat(e.target.value) || 0
                                          )
                                        }
                                        className="w-20 sm:w-16 text-xs font-bold p-2 rounded-lg border border-white/15 text-center text-[#FBF7F4] bg-white/[0.08] tabular-nums focus:outline-none focus:ring-2 focus:ring-white/25"
                                      />
                                      <span className="text-xs text-white/70 font-semibold whitespace-nowrap">
                                        {selectedMat?.unit || "unit"}
                                      </span>
                                    </div>

                                    <div className="flex items-center gap-2">
                                      <span className="text-xs text-[#F5C6C0] font-mono font-bold tabular-nums whitespace-nowrap">
                                        {formatRupiah(itemCost)}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleRemoveVariantIngredient(selectedVariantIdx, ingIdx)
                                        }
                                        className="p-1.5 text-white/60 hover:text-rose-300 hover:bg-white/10 rounded-lg transition cursor-pointer shrink-0"
                                        title="Hapus baris bahan"
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs border-t border-white/10">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-white/70">
                              HPP Terhitung:{" "}
                              <strong className="text-[#FFFFFF] font-bold tabular-nums">
                                {formatRupiah(currentHpp)}
                              </strong>
                            </span>
                            <span className="text-white/55">
                              (Modal:{" "}
                              <strong className="tabular-nums">
                                {formatRupiah(currentVariant.cost)}
                              </strong>
                              )
                            </span>
                            {isCostSynced && currentHpp > 0 && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-200 bg-emerald-500/20 border border-emerald-400/30 px-2 py-0.5 rounded-md">
                                <CheckCircle2 className="h-3 w-3" />
                                Sinkron
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => handleApplyHppToVariant(selectedVariantIdx)}
                            className="text-xs font-bold text-emerald-200 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/30 px-3 py-1.5 rounded-lg transition cursor-pointer whitespace-nowrap"
                          >
                            Terapkan ke Modal Varian
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-xs font-semibold text-white/80 block mb-1">
                      Stok Awal
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={Number.isFinite(prodStock) ? prodStock : ""}
                      onChange={(e) =>
                        setProdStock(e.target.value === "" ? 0 : Number(e.target.value))
                      }
                      className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] border border-white/15 tabular-nums focus:outline-none focus:ring-2 focus:ring-white/25"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-white/80 block mb-1">
                      Status Penjualan
                    </label>
                    <select
                      value={prodIsActive ? "active" : "inactive"}
                      onChange={(e) => setProdIsActive(e.target.value === "active")}
                      className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] border border-white/15 focus:outline-none focus:ring-2 focus:ring-white/25"
                    >
                      <option value="active" style={DARK_OPTION_STYLE}>
                        Aktif (Tampil di Kasir)
                      </option>
                      <option value="inactive" style={DARK_OPTION_STYLE}>
                        Nonaktif
                      </option>
                    </select>
                  </div>
                </div>

                {/* Foto Menu Produk */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-white/80 block">
                    Foto Menu Produk
                  </label>

                  {prodImageUrl ? (
                    <div className="flex items-center gap-3 p-3 bg-black/20 rounded-xl border border-white/15">
                      <img
                        src={prodImageUrl}
                        alt="Preview Foto"
                        className="w-16 h-16 object-cover rounded-lg border border-white/15 shrink-0"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = "none";
                        }}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-[#FBF7F4] truncate">
                          Foto Produk Terpilih
                        </p>
                        <p className="text-[11px] text-white/55 truncate">{prodImageUrl}</p>
                        <div className="flex flex-wrap items-center gap-2 mt-2">
                          <label className="cursor-pointer inline-flex items-center gap-1 text-[11px] font-semibold text-[#FBF7F4] bg-white/[0.1] hover:bg-white/[0.18] border border-white/20 px-2.5 py-1 rounded-lg transition whitespace-nowrap">
                            <Upload className="h-3 w-3" />
                            Ganti Foto
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleImageFileChange}
                              className="hidden"
                              disabled={uploadingImage}
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => setProdImageUrl("")}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-200 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/30 px-2.5 py-1 rounded-lg transition cursor-pointer whitespace-nowrap"
                          >
                            <Trash2 className="h-3 w-3" />
                            Hapus Foto
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl border-2 border-dashed border-white/20 hover:border-white/35 bg-black/20 text-center transition">
                      <label className="cursor-pointer flex flex-col items-center justify-center gap-2">
                        <div className="p-2.5 rounded-lg bg-white/[0.1] border border-white/15 text-[#F5C6C0]">
                          {uploadingImage ? (
                            <Loader2 className="h-5 w-5 animate-spin" />
                          ) : (
                            <UploadCloud className="h-5 w-5" />
                          )}
                        </div>
                        <div>
                          <span className="text-xs font-bold text-[#FBF7F4] hover:underline">
                            {uploadingImage
                              ? "Mengunggah foto..."
                              : "Klik untuk pilih foto dari perangkat"}
                          </span>
                          <p className="text-[10px] text-white/55 mt-0.5">
                            Mendukung format JPG, PNG, WebP (maks. 10MB)
                          </p>
                        </div>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageFileChange}
                          className="hidden"
                          disabled={uploadingImage}
                        />
                      </label>
                    </div>
                  )}

                  <details className="group text-[11px] text-white/60 pt-1">
                    <summary className="cursor-pointer font-medium hover:text-white select-none">
                      Opsi: Masukkan tautan URL gambar eksternal
                    </summary>
                    <div className="mt-1.5">
                      <input
                        type="text"
                        value={prodImageUrl}
                        onChange={(e) => setProdImageUrl(e.target.value)}
                        placeholder="https://images.unsplash.com/..."
                        className="w-full text-xs p-2 rounded-lg bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 border border-white/15 focus:outline-none focus:ring-2 focus:ring-white/25"
                      />
                    </div>
                  </details>
                </div>
              </div>

              {/* Sticky Footer */}
              <div className="px-5 py-3.5 border-t border-white/15 bg-black/20 shrink-0 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-white/15 bg-white/[0.08] hover:bg-white/[0.15] text-[#FBF7F4] transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingProd}
                  className="px-5 py-2 text-xs font-bold rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] transition cursor-pointer disabled:opacity-50"
                >
                  {submittingProd ? "Menyimpan..." : "Simpan Menu"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Tambah / Edit Kategori (Oxblood #3f0e0b) */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-[#3f0e0b] text-[#FBF7F4] rounded-xl max-w-sm w-full shadow-[0_30px_80px_rgba(0,0,0,0.6)] border border-white/15 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/15 bg-black/20">
              <h3 className="font-bold text-base text-[#FBF7F4]">
                {editingCategory ? "Edit Kategori" : "Tambah Kategori Baru"}
              </h3>
              <button
                type="button"
                onClick={() => setIsCategoryModalOpen(false)}
                className="p-1.5 rounded-lg text-white/65 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitCategory}>
              <div className="p-5 space-y-3">
                <div>
                  <label className="text-xs font-semibold text-white/80 block mb-1">
                    Nama Kategori *
                  </label>
                  <input
                    type="text"
                    required
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    placeholder="Contoh: Artisan Tea"
                    className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 border border-white/15 focus:outline-none focus:ring-2 focus:ring-white/25"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-white/80 block mb-1">
                    Deskripsi Singkat
                  </label>
                  <textarea
                    rows={2}
                    value={catDescription}
                    onChange={(e) => setCatDescription(e.target.value)}
                    placeholder="Deskripsi kategori..."
                    className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 border border-white/15 focus:outline-none focus:ring-2 focus:ring-white/25"
                  />
                </div>
              </div>

              <div className="px-5 py-3.5 border-t border-white/15 bg-black/20 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-white/15 bg-white/[0.08] hover:bg-white/[0.15] text-[#FBF7F4] transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingCat}
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] transition cursor-pointer disabled:opacity-50"
                >
                  {submittingCat ? "Menyimpan..." : "Simpan Kategori"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
