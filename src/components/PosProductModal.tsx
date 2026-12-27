"use client";

import { useState, useEffect, useMemo } from "react";
import { formatRupiah, normalizeProductName } from "@/lib/format";
import {
  X,
  Plus,
  Minus,
  ShoppingCart,
  Coffee,
  FlaskConical,
  Package,
  Layers,
  Tag,
  FileEdit,
  AlertTriangle,
} from "lucide-react";

export interface ProductVariant {
  id: string;
  productId: string;
  packaging: string; // "Cup", "Botol"
  size: string; // "Reguler", "Large", "250 ML", "1.000 ML"
  price: number;
  cost: number;
  stock: number;
  isActive: boolean;
  isAvailableByIngredients?: boolean;
  missingIngredients?: string[];
  maxProducible?: number | null;
  calculatedHpp?: number;
}

export interface Product {
  id: string;
  name: string;
  categoryId: string;
  price: number;
  cost?: number;
  stock: number;
  unit: string;
  imageUrl: string | null;
  isActive: boolean;
  category: { id: string; name: string };
  variants?: ProductVariant[];
  ingredients?: any[];
  isAvailableByIngredients?: boolean;
  missingIngredients?: any[];
  maxProducible?: number | null;
}

interface PosProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product | null;
  allProducts: Product[];
  initialQty?: number;
  initialNotes?: string;
  initialVariant?: ProductVariant | null;
  isEditing?: boolean;
  onAddToCart: (product: Product, qty: number, notes: string, variant?: ProductVariant | null) => void;
}

const QUICK_NOTES = [
  "Less Sugar",
  "Normal Sugar",
  "Tanpa Es",
  "Extra Shot",
  "Panas / Hot",
  "Pisah Es",
];

export default function PosProductModal({
  isOpen,
  onClose,
  product,
  allProducts,
  initialQty = 1,
  initialNotes = "",
  initialVariant = null,
  isEditing = false,
  onAddToCart,
}: PosProductModalProps) {
  const [selectedPackaging, setSelectedPackaging] = useState<string>("Cup");
  const [selectedSize, setSelectedSize] = useState<string>("Reguler");
  const [qty, setQty] = useState<number>(initialQty);
  const [notes, setNotes] = useState<string>(initialNotes);

  // Active variants directly from product relation if available
  const activeVariants = useMemo(() => {
    if (!product) return [];
    if (product.variants && Array.isArray(product.variants) && product.variants.length > 0) {
      return product.variants.filter((v) => v.isActive);
    }
    // Fallback: create mock variants based on unit
    const unitName = product.unit.toLowerCase() === "botol" ? "Botol" : "Cup";
    return [
      {
        id: "default-reg",
        productId: product.id,
        packaging: unitName,
        size: unitName === "Botol" ? "250 ML" : "Reguler",
        price: product.price,
        cost: product.cost || 0,
        stock: product.stock,
        isActive: true,
        isAvailableByIngredients: product.isAvailableByIngredients,
        missingIngredients: product.missingIngredients,
        maxProducible: product.maxProducible,
      },
    ];
  }, [product]);

  // Unique packagings (e.g. ["Cup", "Botol"])
  const uniquePackagings = useMemo(() => {
    const set = new Set<string>();
    activeVariants.forEach((v) => set.add(v.packaging));
    return Array.from(set);
  }, [activeVariants]);

  // Variants available under the currently selected packaging
  const availableVariantsForPackaging = useMemo(() => {
    return activeVariants.filter((v) => v.packaging === selectedPackaging);
  }, [activeVariants, selectedPackaging]);

  // Sync state whenever opened product or initialVariant changes
  useEffect(() => {
    if (!product || !isOpen) return;

    // When editing a cart item, restore its exact variant (packaging + size)
    if (initialVariant) {
      const matched =
        activeVariants.find((v) => initialVariant.id && v.id === initialVariant.id) ||
        activeVariants.find(
          (v) => v.packaging === initialVariant.packaging && v.size === initialVariant.size
        );

      if (matched) {
        setSelectedPackaging(matched.packaging);
        setSelectedSize(matched.size);
      } else {
        setSelectedPackaging(initialVariant.packaging || uniquePackagings[0] || "Cup");
        setSelectedSize(initialVariant.size || "Reguler");
      }
    } else {
      // Default to first available variant if possible, otherwise first variant
      const firstReady = activeVariants.find(
        (v) =>
          v.isAvailableByIngredients !== false &&
          (v.maxProducible === null || v.maxProducible === undefined || v.maxProducible > 0)
      );
      if (firstReady) {
        setSelectedPackaging(firstReady.packaging);
        setSelectedSize(firstReady.size);
      } else {
        const firstPackaging = uniquePackagings[0] || "Cup";
        setSelectedPackaging(firstPackaging);
        const firstVariantForPack = activeVariants.find((v) => v.packaging === firstPackaging);
        setSelectedSize(firstVariantForPack ? firstVariantForPack.size : "Reguler");
      }
    }

    setQty(initialQty || 1);
    setNotes(initialNotes || "");
  }, [product, isOpen, initialQty, initialNotes, initialVariant, uniquePackagings, activeVariants]);

  // If user switches packaging, pick the first available variant under that packaging
  const handleSelectPackaging = (pack: string) => {
    setSelectedPackaging(pack);
    const variantsForThis = activeVariants.filter((v) => v.packaging === pack);
    if (variantsForThis.length > 0) {
      const currentStillValid = variantsForThis.some((v) => v.size === selectedSize);
      if (!currentStillValid) {
        setSelectedSize(variantsForThis[0].size);
      }
    }
  };

  // Find the exact active variant
  const currentVariant: ProductVariant | null = useMemo(() => {
    const match = availableVariantsForPackaging.find((v) => v.size === selectedSize);
    if (match) return match;
    return availableVariantsForPackaging[0] || activeVariants[0] || null;
  }, [availableVariantsForPackaging, selectedSize, activeVariants]);

  const maxStock = useMemo(() => {
    const raw = currentVariant?.maxProducible ?? product?.maxProducible;
    if (raw !== null && raw !== undefined && raw > 0) return raw;
    return null;
  }, [currentVariant, product]);

  // Clamp qty if user switches to a variant with lower producible stock
  useEffect(() => {
    if (maxStock !== null && qty > maxStock) {
      setQty(maxStock);
    }
  }, [maxStock, qty]);

  const isCurrentVariantOutOfStock = Boolean(
    currentVariant &&
      (currentVariant.isAvailableByIngredients === false ||
        (currentVariant.maxProducible !== null &&
          currentVariant.maxProducible !== undefined &&
          currentVariant.maxProducible <= 0))
  );

  if (!isOpen || !product) return null;

  const baseDisplayName = normalizeProductName(product.name);
  const currentPrice = currentVariant ? currentVariant.price : product.price;
  const subtotal = currentPrice * qty;

  const handleQtyChange = (nextVal: number) => {
    const clampedMin = Math.max(1, nextVal);
    if (maxStock !== null) {
      setQty(Math.min(clampedMin, maxStock));
    } else {
      setQty(clampedMin);
    }
  };

  const handleToggleNoteChip = (chip: string) => {
    if (!notes.trim()) {
      setNotes(chip);
      return;
    }
    const currentNotes = notes.split(",").map((s) => s.trim());
    if (currentNotes.includes(chip)) {
      const filtered = currentNotes.filter((s) => s !== chip);
      setNotes(filtered.join(", "));
    } else {
      setNotes([...currentNotes, chip].join(", "));
    }
  };

  const handleSubmit = () => {
    if (qty <= 0) return;
    if (isCurrentVariantOutOfStock) {
      alert(
        `Varian "${currentVariant?.packaging} ${currentVariant?.size}" tidak dapat dipesan karena bahan baku habis di gudang.`
      );
      return;
    }
    onAddToCart(product, qty, notes.trim(), currentVariant);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-[#3f0e0b] border border-white/15 text-[#FBF7F4] rounded-t-xl sm:rounded-xl shadow-[0_30px_80px_rgba(0,0,0,0.6)] max-w-md w-full overflow-hidden flex flex-col max-h-[90vh] animate-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200"
        style={{ backgroundColor: "#3f0e0b", color: "#FBF7F4" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/15 flex items-start justify-between gap-3 bg-black/20">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold text-[#FBF7F4] tracking-tight leading-snug truncate">
              {baseDisplayName}
            </h2>
            <div className="flex items-center flex-wrap gap-2 mt-1">
              <span className="font-display text-lg font-bold text-[#FFFFFF] tabular-nums">
                {formatRupiah(currentPrice)}
              </span>
              {currentVariant && (
                <span className="text-[11px] px-2.5 py-0.5 rounded-md font-semibold bg-white/10 text-white/85">
                  {currentVariant.packaging} {currentVariant.size}
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-white/65 hover:text-white hover:bg-white/10 transition cursor-pointer shrink-0"
            aria-label="Tutup Modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto p-5 space-y-5 flex-1">
          {/* Packaging Section (Botol / Cup) */}
          {uniquePackagings.length > 1 && (
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-white/80 mb-2">
                <Package className="h-3.5 w-3.5 text-white/65" />
                <span>Pilihan Kemasan</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {uniquePackagings.map((pack) => {
                  const isSelected = selectedPackaging === pack;
                  const isBotol = pack.toLowerCase().includes("botol");

                  return (
                    <button
                      key={pack}
                      type="button"
                      onClick={() => handleSelectPackaging(pack)}
                      className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg transition cursor-pointer font-display text-sm ${
                        isSelected
                          ? "bg-white text-[#4C0908] font-bold"
                          : "bg-white/[0.06] border border-white/15 text-white/80 hover:bg-white/[0.12] font-medium"
                      }`}
                    >
                      {isBotol ? (
                        <FlaskConical
                          className={`h-4 w-4 shrink-0 ${
                            isSelected ? "text-[#4C0908]" : "text-white/65"
                          }`}
                        />
                      ) : (
                        <Coffee
                          className={`h-4 w-4 shrink-0 ${
                            isSelected ? "text-[#4C0908]" : "text-white/65"
                          }`}
                        />
                      )}
                      <span>{pack}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Ukuran (Size) Section */}
          {availableVariantsForPackaging.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-white/80 mb-2">
                <Tag className="h-3.5 w-3.5 text-white/65" />
                <span>Pilihan Ukuran ({selectedPackaging})</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {availableVariantsForPackaging.map((v) => {
                  const isSelected = selectedSize === v.size;
                  const isOutOfStock =
                    v.isAvailableByIngredients === false ||
                    (v.maxProducible !== null && v.maxProducible !== undefined && v.maxProducible <= 0);

                  return (
                    <button
                      key={v.id || v.size}
                      type="button"
                      onClick={() => setSelectedSize(v.size)}
                      className={`p-3 rounded-lg border text-left transition cursor-pointer flex flex-col justify-between gap-1 ${
                        isSelected
                          ? isOutOfStock
                            ? "bg-rose-950/50 border-rose-400 text-rose-100"
                            : "bg-white/[0.12] border-white text-white"
                          : isOutOfStock
                          ? "bg-rose-950/25 border-rose-400/35 text-rose-200/80 hover:border-rose-400/60"
                          : "bg-white/[0.04] border-white/15 text-white/85 hover:border-white/35"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-display text-sm font-semibold">
                          {v.size}
                        </span>
                        {/* Subtle inline stock status */}
                        {isOutOfStock ? (
                          <span className="text-[11px] font-semibold text-rose-300 shrink-0">
                            Habis
                          </span>
                        ) : v.maxProducible !== null && v.maxProducible !== undefined ? (
                          <span className="text-[11px] font-medium text-white/65 tabular-nums shrink-0">
                            Sisa {v.maxProducible}
                          </span>
                        ) : null}
                      </div>
                      <span
                        className={`text-xs tabular-nums font-bold ${
                          isSelected
                            ? isOutOfStock
                              ? "text-rose-200"
                              : "text-white"
                            : isOutOfStock
                            ? "text-rose-300/80"
                            : "text-white/75"
                        }`}
                      >
                        {formatRupiah(v.price)}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Alert if current selected variant is out of stock */}
              {isCurrentVariantOutOfStock && (
                <div className="mt-2.5 p-3 rounded-lg bg-rose-950/50 border border-rose-400/40 text-xs text-rose-100 flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-rose-300 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold">Bahan Baku Tidak Cukup di Gudang</div>
                    <div className="text-xs text-rose-200/90 mt-0.5">
                      Varian{" "}
                      <strong>
                        {currentVariant?.packaging} {currentVariant?.size}
                      </strong>{" "}
                      tidak dapat diproses karena bahan baku habis:{" "}
                      <span className="font-semibold">
                        {currentVariant?.missingIngredients &&
                        currentVariant.missingIngredients.length > 0
                          ? currentVariant.missingIngredients.join(", ")
                          : "Stok bahan kurang"}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Jumlah Stepper */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-white/80">
                <Layers className="h-3.5 w-3.5 text-white/65" />
                <span>Jumlah Pesanan</span>
              </div>
              {maxStock !== null && (
                <span className="text-[11px] font-medium text-white/60 tabular-nums">
                  Maks. {maxStock} porsi
                </span>
              )}
            </div>
            <div className="inline-flex items-center bg-white/[0.06] border border-white/15 rounded-lg p-1 gap-1">
              <button
                type="button"
                onClick={() => handleQtyChange(qty - 1)}
                disabled={qty <= 1}
                className="h-9 w-9 rounded-md bg-white/[0.08] border border-white/15 flex items-center justify-center font-bold text-white hover:bg-white/[0.15] disabled:opacity-35 transition cursor-pointer"
              >
                <Minus className="h-4 w-4" />
              </button>
              <input
                type="number"
                min="1"
                max={maxStock ?? undefined}
                value={qty}
                onChange={(e) => handleQtyChange(parseInt(e.target.value, 10) || 1)}
                style={{ backgroundColor: "transparent", color: "#FFFFFF" }}
                className="w-14 text-center text-base font-bold text-white bg-transparent tabular-nums focus:outline-none focus:ring-0 focus:shadow-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
              <button
                type="button"
                onClick={() => handleQtyChange(qty + 1)}
                disabled={maxStock !== null && qty >= maxStock}
                className="h-9 w-9 rounded-md bg-white/[0.08] border border-white/15 flex items-center justify-center font-bold text-white hover:bg-white/[0.15] disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Catatan (Opsional) */}
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-white/80 mb-2">
              <FileEdit className="h-3.5 w-3.5 text-white/65" />
              <span>Catatan Khusus</span>
              <span className="text-[11px] font-normal text-white/50">(Opsional)</span>
            </div>

            {/* Quick chips suggestions */}
            <div className="flex flex-wrap gap-1.5 mb-2.5">
              {QUICK_NOTES.map((chip) => {
                const isActive = notes.includes(chip);
                return (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => handleToggleNoteChip(chip)}
                    className={`rounded-md px-2.5 py-1.5 text-xs transition cursor-pointer ${
                      isActive
                        ? "bg-white text-[#4C0908] font-semibold"
                        : "bg-white/[0.06] border border-white/15 text-white/80 hover:bg-white/[0.12] font-medium"
                    }`}
                  >
                    {chip}
                  </button>
                );
              })}
            </div>

            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Manis sedang, jangan terlalu banyak es, dll."
              style={{ backgroundColor: "rgba(255,255,255,0.06)", color: "#FBF7F4" }}
              className="w-full text-sm p-3 border border-white/15 rounded-lg placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-white/40"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 border-t border-white/15 bg-black/20 flex items-center justify-between gap-3">
          <div>
            <span className="text-[11px] text-white/60 font-medium block">
              Total ({qty} item)
            </span>
            <span className="font-display text-xl font-bold text-[#FFFFFF] tabular-nums">
              {formatRupiah(subtotal)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2.5 rounded-lg text-xs font-display font-semibold text-white/65 hover:text-white hover:bg-white/[0.08] transition cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={isCurrentVariantOutOfStock}
              onClick={handleSubmit}
              className={`px-5 py-2.5 rounded-lg text-xs font-display transition flex items-center gap-2 ${
                isCurrentVariantOutOfStock
                  ? "bg-rose-950/60 text-rose-200 border border-rose-400/40 font-semibold cursor-not-allowed opacity-90"
                  : "bg-white hover:bg-[#F5EDE8] text-[#4C0908] font-bold shadow-sm cursor-pointer"
              }`}
            >
              <ShoppingCart className="h-4 w-4" />
              <span>
                {isCurrentVariantOutOfStock
                  ? "Bahan Habis"
                  : isEditing
                  ? "Simpan Perubahan"
                  : "Tambah Pesanan"}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
