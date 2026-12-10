"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { formatRupiah, normalizeProductName } from "@/lib/format";
import { generateDynamicQris } from "@/lib/qris";
import {
  Search,
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  CheckCircle2,
  Calendar,
  X,
  CreditCard,
  QrCode,
  Banknote,
  Coffee,
  ShoppingBag,
  Store,
  AlertCircle,
  AlertTriangle,
  Check,
  Pencil,
  FileText,
  MapPin,
  Clock,
  Delete,
  ChevronUp,
  TicketPercent,
} from "lucide-react";
import ReceiptModal from "@/components/ReceiptModal";
import PosProductModal from "@/components/PosProductModal";

interface Product {
  id: string;
  name: string;
  categoryId: string;
  price: number;
  stock: number;
  unit: string;
  imageUrl: string | null;
  isActive: boolean;
  category: { id: string; name: string };
  isAvailableByIngredients?: boolean;
  missingIngredients?: {
    name: string;
    required: number;
    available: number;
    shortage: number;
    unit: string;
  }[];
  maxProducible?: number | null;
  ingredients?: any[];
  variants?: any[];
}

interface CartItem {
  product: Product;
  variant?: any;
  sizeLabel?: string;
  price: number;
  qty: number;
  notes: string;
}

export default function PosPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Mobile bottom-sheet cart drawer state
  const [isMobileCartOpen, setIsMobileCartOpen] = useState(false);

  // Helper untuk menentukan event aktif secara otomatis dan konsisten
  // Prioritaskan event dengan status === "ongoing" terlebih dahulu sebelum fallback ke localStorage
  const resolveInitialEvent = (evList: any[]): string => {
    if (!Array.isArray(evList) || evList.length === 0) return "";

    const ongoing = evList.find((e: any) => e.status === "ongoing");
    if (ongoing) {
      try {
        localStorage.setItem("pos_selected_event_id", ongoing.id);
      } catch (e) {}
      return ongoing.id;
    }

    try {
      const saved = localStorage.getItem("pos_selected_event_id");
      if (saved && evList.some((e: any) => e.id === saved)) {
        return saved;
      }
    } catch (e) {}

    return evList[0]?.id || "";
  };

  const handleSelectEvent = (id: string) => {
    setSelectedEventId(id);
    try {
      localStorage.setItem("pos_selected_event_id", id);
    } catch (e) {}
  };

  const selectedEvent = useMemo(() => {
    return events.find((e) => e.id === selectedEventId) || null;
  }, [events, selectedEventId]);

  // Product Order Modal state (Fast Direct Order Input)
  const [modalProduct, setModalProduct] = useState<Product | null>(null);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingCartItemIndex, setEditingCartItemIndex] = useState<number | null>(null);
  const [modalInitialQty, setModalInitialQty] = useState(1);
  const [modalInitialNotes, setModalInitialNotes] = useState("");
  const [modalInitialVariant, setModalInitialVariant] = useState<any>(null);

  // Discount & Voucher state
  const [discountType, setDiscountType] = useState<"voucher" | "manual">("voucher");
  const [voucherCodeInput, setVoucherCodeInput] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState<any>(null);
  const [manualDiscountType, setManualDiscountType] = useState<"percentage" | "nominal">("nominal");
  const [manualDiscountValue, setManualDiscountValue] = useState<number>(0);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [voucherError, setVoucherError] = useState("");

  // Payment Modal state
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "qris" | "transfer">("cash");
  const [cashGiven, setCashGiven] = useState<number>(0);
  const [customerName, setCustomerName] = useState<string>("");
  const [orderStatus, setOrderStatus] = useState<"selesai" | "diproses">("diproses");
  const [processingOrder, setProcessingOrder] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<any>(null);
  const [useStaticQris, setUseStaticQris] = useState(false);
  const [dynamicQrisDataUrl, setDynamicQrisDataUrl] = useState<string>("");

  useEffect(() => {
    // 1. Render data seketika dari session cache jika ada (0ms instant loading)
    try {
      const cachedEvs = sessionStorage.getItem("pos_cache_evs");
      if (cachedEvs) {
        const parsedEvs = JSON.parse(cachedEvs);
        if (Array.isArray(parsedEvs) && parsedEvs.length > 0) {
          setEvents(parsedEvs);
          const chosenId = resolveInitialEvent(parsedEvs);
          if (chosenId) setSelectedEventId(chosenId);
        }
      }
      const cachedCats = sessionStorage.getItem("pos_cache_cats");
      if (cachedCats) {
        const parsedCats = JSON.parse(cachedCats);
        if (Array.isArray(parsedCats)) setCategories(parsedCats);
      }
      const cachedProds = sessionStorage.getItem("pos_cache_prods");
      if (cachedProds) {
        const parsedProds = JSON.parse(cachedProds);
        if (Array.isArray(parsedProds)) {
          setProducts(parsedProds);
          setLoading(false);
        }
      }
    } catch (e) {}

    // 2. Ambil data terbaru secara independen agar jika satu API lambat/kuota penyimpanan penuh, event tetap dimuat sempurna
    loadEvents();
    loadCategories();
    loadProducts();

    const onEventUpdated = () => loadEvents();
    window.addEventListener("event-updated", onEventUpdated);
    return () => window.removeEventListener("event-updated", onEventUpdated);
  }, []);

  const loadEvents = async () => {
    try {
      const res = await fetch("/api/events");
      const evs = await res.json();
      if (Array.isArray(evs) && evs.length > 0) {
        setEvents(evs);
        try {
          sessionStorage.setItem("pos_cache_evs", JSON.stringify(evs));
        } catch (e) {}
        const chosenId = resolveInitialEvent(evs);
        if (chosenId) setSelectedEventId(chosenId);
      }
    } catch (err) {
      console.error("Failed to load events:", err);
    }
  };

  const loadCategories = async () => {
    try {
      const res = await fetch("/api/categories");
      const cats = await res.json();
      if (Array.isArray(cats)) {
        setCategories(cats);
        try {
          sessionStorage.setItem("pos_cache_cats", JSON.stringify(cats));
        } catch (e) {}
      }
    } catch (err) {
      console.error("Failed to load categories:", err);
    }
  };

  const loadProducts = async () => {
    try {
      const res = await fetch("/api/products?activeOnly=true");
      const prods = await res.json();
      if (Array.isArray(prods)) {
        setProducts(prods);
        try {
          // Jangan cache base64 image berukuran besar ke sessionStorage agar tidak melebihi kuota 5MB browser
          const leanProds = prods.map((p: any) => ({
            ...p,
            imageUrl: p.imageUrl && p.imageUrl.startsWith("data:") ? null : p.imageUrl,
          }));
          sessionStorage.setItem("pos_cache_prods", JSON.stringify(leanProds));
        } catch (e) {}
      }
    } catch (err) {
      console.error("Failed to load products:", err);
    } finally {
      setLoading(false);
    }
  };

  // Cart totals
  const totalCartItems = cart.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = cart.reduce(
    (sum, item) => sum + (item.price || item.product.price) * item.qty,
    0
  );

  // Recalculate discount whenever subtotal or discount rules change
  useEffect(() => {
    if (subtotal === 0) {
      setDiscountAmount(0);
      return;
    }

    if (discountType === "voucher" && appliedVoucher) {
      let disc = 0;
      if (appliedVoucher.type === "percentage") {
        disc = (subtotal * appliedVoucher.value) / 100;
        if (appliedVoucher.maxDiscount && disc > appliedVoucher.maxDiscount) {
          disc = appliedVoucher.maxDiscount;
        }
      } else {
        disc = Math.min(appliedVoucher.value, subtotal);
      }
      setDiscountAmount(disc);
    } else if (discountType === "manual") {
      let disc = 0;
      if (manualDiscountType === "percentage") {
        disc = (subtotal * Number(manualDiscountValue || 0)) / 100;
      } else {
        disc = Math.min(Number(manualDiscountValue || 0), subtotal);
      }
      setDiscountAmount(disc);
    } else {
      setDiscountAmount(0);
    }
  }, [subtotal, discountType, appliedVoucher, manualDiscountType, manualDiscountValue]);

  const totalAmount = Math.max(0, subtotal - discountAmount);

  useEffect(() => {
    if (!isCheckoutOpen || paymentMethod !== "qris" || useStaticQris || totalAmount <= 0) {
      setDynamicQrisDataUrl("");
      return;
    }
    let cancelled = false;
    const payload = generateDynamicQris(totalAmount);
    QRCode.toDataURL(payload, {
      width: 420,
      margin: 2,
      errorCorrectionLevel: "M",
      color: { dark: "#111111", light: "#FFFFFF" },
    })
      .then((url) => {
        if (!cancelled) setDynamicQrisDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setDynamicQrisDataUrl("");
      });
    return () => {
      cancelled = true;
    };
  }, [isCheckoutOpen, paymentMethod, useStaticQris, totalAmount]);

  // Cart & Modal actions
  const handleOpenProductModal = (product: Product, isAllOutOfStock?: boolean) => {
    if (isAllOutOfStock) return;
    setModalProduct(product);
    setModalInitialQty(1);
    setModalInitialNotes("");
    setModalInitialVariant(null);
    setEditingCartItemIndex(null);
    setIsProductModalOpen(true);
  };

  const handleEditCartItem = (item: CartItem, index: number) => {
    setModalProduct(item.product);
    setModalInitialQty(item.qty);
    setModalInitialNotes(item.notes || "");
    setModalInitialVariant(item.variant || null);
    setEditingCartItemIndex(index);
    setIsProductModalOpen(true);
  };

  const handleAddToCartFromModal = (
    product: Product,
    qty: number,
    notes: string,
    variant?: any
  ) => {
    const sizeLabel = variant ? `${variant.packaging} ${variant.size}` : product.unit;
    const effectivePrice = variant ? variant.price : product.price;
    const maxStock = variant?.maxProducible ?? product.maxProducible;
    const cappedQty =
      maxStock !== null && maxStock !== undefined && maxStock > 0
        ? Math.min(qty, maxStock)
        : qty;

    setCart((prev) => {
      // If editing an existing item in cart
      if (
        editingCartItemIndex !== null &&
        editingCartItemIndex >= 0 &&
        editingCartItemIndex < prev.length
      ) {
        const nextCart = [...prev];
        nextCart[editingCartItemIndex] = {
          product,
          variant,
          sizeLabel,
          price: effectivePrice,
          qty: cappedQty,
          notes,
        };
        return nextCart;
      }

      // Check if product with same variant and same notes already exists in cart
      const existingIndex = prev.findIndex(
        (item) =>
          item.product.id === product.id &&
          item.variant?.id === variant?.id &&
          (item.notes || "") === (notes || "")
      );

      if (existingIndex > -1) {
        const nextCart = [...prev];
        const combinedQty = nextCart[existingIndex].qty + cappedQty;
        const finalQty =
          maxStock !== null && maxStock !== undefined && maxStock > 0
            ? Math.min(combinedQty, maxStock)
            : combinedQty;
        nextCart[existingIndex] = {
          ...nextCart[existingIndex],
          qty: finalQty,
        };
        return nextCart;
      }

      return [
        ...prev,
        {
          product,
          variant,
          sizeLabel,
          price: effectivePrice,
          qty: cappedQty,
          notes,
        },
      ];
    });
    setEditingCartItemIndex(null);
    setModalInitialVariant(null);
  };

  const updateQty = (index: number, delta: number) => {
    setCart((prev) => {
      const item = prev[index];
      if (!item) return prev;
      let newQty = item.qty + delta;
      if (newQty <= 0) {
        return prev.filter((_, i) => i !== index);
      }
      if (delta > 0) {
        const maxStock = item.variant?.maxProducible ?? item.product.maxProducible;
        if (maxStock !== null && maxStock !== undefined && maxStock > 0) {
          newQty = Math.min(newQty, maxStock);
        }
      }
      const nextCart = [...prev];
      nextCart[index] = { ...item, qty: newQty };
      return nextCart;
    });
  };

  const updateItemNotes = (index: number, notes: string) => {
    setCart((prev) => {
      const nextCart = [...prev];
      if (nextCart[index]) {
        nextCart[index] = { ...nextCart[index], notes };
      }
      return nextCart;
    });
  };

  const removeFromCart = (index: number) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
  };

  const clearCart = () => {
    setCart([]);
    setAppliedVoucher(null);
    setVoucherCodeInput("");
    setManualDiscountValue(0);
  };

  // Validate Voucher
  const handleApplyVoucher = async () => {
    if (!voucherCodeInput.trim()) return;
    setVoucherError("");

    try {
      const res = await fetch(
        `/api/vouchers?validate=${encodeURIComponent(
          voucherCodeInput.trim()
        )}&amount=${subtotal}`
      );
      const data = await res.json();

      if (!res.ok || !data.valid) {
        setVoucherError(data.message || "Voucher tidak valid");
        setAppliedVoucher(null);
      } else {
        setAppliedVoucher(data.voucher);
        setVoucherError("");
      }
    } catch {
      setVoucherError("Gagal memvalidasi kode voucher");
    }
  };

  // Filter products
  const filteredProducts = products.filter((p) => {
    const matchCat = selectedCategory === "all" || p.categoryId === selectedCategory;
    const matchSearch =
      !searchQuery.trim() ||
      p.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  // Group products by base name for fast, clean, organized cashier menu
  const displayProducts = useMemo(() => {
    const groups = new Map<string, Product[]>();
    filteredProducts.forEach((p) => {
      const base = normalizeProductName(p.name);
      if (!groups.has(base)) groups.set(base, []);
      groups.get(base)!.push(p);
    });

    return Array.from(groups.entries()).map(([baseName, variants]) => {
      const sorted = [...variants].sort((a, b) => a.price - b.price);
      const rep = sorted[0];

      const allActiveVariants = variants.flatMap((p) =>
        (p.variants || []).filter((v: any) => v.isActive)
      );

      const hasMultipleVariants = allActiveVariants.length > 1;
      const allPrices = hasMultipleVariants
        ? allActiveVariants.map((v: any) => v.price)
        : [rep.price];
      const minPrice = Math.min(...allPrices);
      const maxPrice = Math.max(...allPrices);

      const mergedProduct: Product = {
        ...rep,
        variants: allActiveVariants.length > 0 ? allActiveVariants : rep.variants,
      };

      return {
        ...mergedProduct,
        displayName: baseName,
        isGrouped: hasMultipleVariants,
        variantCount: allActiveVariants.length,
        minPrice,
        maxPrice,
        allVariants: variants,
      };
    });
  }, [filteredProducts]);

  // Open Checkout
  const handleOpenCheckout = () => {
    if (cart.length === 0) return;
    setIsMobileCartOpen(false);
    setCashGiven(totalAmount);
    setIsCheckoutOpen(true);
  };

  // Dynamic Quick Cash Options based on totalAmount
  const quickCashOptions = useMemo(() => {
    if (totalAmount <= 0) return [];
    const candidates = [
      totalAmount,
      Math.ceil(totalAmount / 5000) * 5000,
      Math.ceil(totalAmount / 10000) * 10000,
      Math.ceil(totalAmount / 20000) * 20000,
      Math.ceil(totalAmount / 50000) * 50000,
      100000,
      200000,
    ];
    return Array.from(new Set(candidates.filter((v) => v >= totalAmount)))
      .sort((a, b) => a - b)
      .slice(0, 5);
  }, [totalAmount]);

  // Touch Numpad Press Handler untuk layar sentuh Booth
  const handleNumpadPress = (key: string) => {
    let currentStr = String(cashGiven || "");
    if (cashGiven === totalAmount) {
      currentStr = "";
    }
    if (key === "hapus") {
      const updated = currentStr.slice(0, -1);
      setCashGiven(updated ? parseInt(updated, 10) : 0);
    } else if (key === "000") {
      if (currentStr && currentStr.length < 9) {
        setCashGiven(parseInt(currentStr + "000", 10));
      }
    } else {
      if (currentStr.length < 9) {
        setCashGiven(parseInt((currentStr + key).replace(/^0+/, "") || "0", 10));
      }
    }
  };

  // Process Checkout
  const handleConfirmPayment = async () => {
    if (processingOrder) return;
    setProcessingOrder(true);

    try {
      let cashierName = "Kasir Booth";
      try {
        const saved = localStorage.getItem("active_cashier");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed.name) cashierName = parsed.name;
        }
      } catch (e) {}

      const payload = {
        orderSource: "DIRECT",
        eventId: selectedEventId || null,
        cashierName,
        customerName: customerName.trim() || null,
        status: orderStatus,
        items: cart.map((item) => ({
          productId: item.product.id,
          variantId:
            item.variant?.id && !item.variant.id.startsWith("default-")
              ? item.variant.id
              : null,
          price: item.price || item.product.price,
          qty: item.qty,
          notes: item.sizeLabel
            ? item.notes
              ? `${item.sizeLabel} • ${item.notes}`
              : item.sizeLabel
            : item.notes || null,
        })),
        voucherCode: appliedVoucher ? appliedVoucher.code : undefined,
        manualDiscountAmount: discountType === "manual" ? discountAmount : 0,
        payment: {
          method: paymentMethod,
          amount: totalAmount,
          isDownPayment: false,
        },
      };

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Gagal menyimpan transaksi");
      }

      const orderData = await res.json();
      setCompletedOrder({
        ...orderData,
        cashGiven: paymentMethod === "cash" ? cashGiven : totalAmount,
        changeAmount:
          paymentMethod === "cash" && cashGiven >= totalAmount
            ? cashGiven - totalAmount
            : 0,
      });
      setIsCheckoutOpen(false);
      clearCart();
      setCustomerName("");
      setOrderStatus("diproses");
      // Reload products to refresh stock
      loadProducts();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setProcessingOrder(false);
    }
  };

  // Shared Cart Content (rendered inside desktop right panel AND mobile bottom sheet)
  const renderCartBody = () => (
    <>
      {/* Cart Items List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
        {cart.length === 0 ? (
          <div className="h-full min-h-[180px] flex flex-col items-center justify-center text-[#786D68] dark:text-[#A89A90] text-xs text-center space-y-2.5 px-4">
            <div className="h-12 w-12 rounded-2xl bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08] flex items-center justify-center">
              <ShoppingCart className="h-5 w-5 text-[#786D68]/70" />
            </div>
            <p className="leading-relaxed">
              Belum ada produk dipilih.
              <br />
              Pilih menu untuk kustomisasi &amp; tambah ke keranjang.
            </p>
          </div>
        ) : (
          cart.map((item, index) => {
            const maxStock = item.variant?.maxProducible ?? item.product.maxProducible;
            const isAtMaxStock =
              maxStock !== null &&
              maxStock !== undefined &&
              maxStock > 0 &&
              item.qty >= maxStock;

            return (
              <div
                key={`${item.product.id}-${item.variant?.id || "base"}-${index}`}
                className="p-3 rounded-2xl bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.07] dark:border-white/[0.08] space-y-2 text-xs"
              >
                <div
                  onClick={() => handleEditCartItem(item, index)}
                  className="flex items-start justify-between gap-2 cursor-pointer group/item hover:bg-black/[0.04] dark:hover:bg-white/[0.05] p-1.5 -m-1 rounded-xl transition"
                  title="Klik untuk ubah ukuran, kemasan, atau catatan"
                >
                  <div className="min-w-0">
                    <div className="font-display font-semibold text-[#1B1412] dark:text-[#F5EFE6] group-hover/item:text-[#5C110F] dark:group-hover/item:text-[#E89B98] transition flex items-center gap-1.5">
                      <span className="text-sm truncate">{item.product.name}</span>
                      <Pencil className="h-3 w-3 text-[#786D68] shrink-0" />
                    </div>
                    <div className="flex items-center flex-wrap gap-1.5 mt-1">
                      {item.sizeLabel && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white dark:bg-[#191414] text-[#5C110F] dark:text-[#E89B98] border border-black/[0.07] dark:border-white/[0.08]">
                          {item.sizeLabel}
                        </span>
                      )}
                      <span className="text-xs text-[#786D68] dark:text-[#A89A90] font-medium tabular-nums">
                        {formatRupiah(item.price || item.product.price)}
                      </span>
                    </div>
                    {item.notes && (
                      <div className="inline-flex items-center gap-1 text-[11px] text-[#5C110F] dark:text-[#E89B98] bg-white dark:bg-[#191414] border border-black/[0.07] dark:border-white/[0.08] rounded-lg px-2 py-0.5 mt-1.5 max-w-full">
                        <FileText className="h-3 w-3 shrink-0" />
                        <span className="truncate">{item.notes}</span>
                      </div>
                    )}
                  </div>
                  <div className="font-display font-bold text-sm text-[#1B1412] dark:text-[#F5EFE6] tabular-nums shrink-0">
                    {formatRupiah((item.price || item.product.price) * item.qty)}
                  </div>
                </div>

                {/* Inline notes input */}
                <input
                  type="text"
                  value={item.notes}
                  onChange={(e) => updateItemNotes(index, e.target.value)}
                  placeholder="Catatan (less sugar, tanpa es)..."
                  className="w-full text-xs px-3 py-1.5 rounded-xl bg-white dark:bg-[#191414] text-[#1B1412] dark:text-[#F5EFE6] placeholder:text-[#786D68] border border-black/[0.08] dark:border-white/[0.08] focus:outline-none focus:ring-1 focus:ring-[#5C110F]"
                />

                {/* Qty Switcher */}
                <div className="flex items-center justify-between pt-0.5">
                  <button
                    type="button"
                    onClick={() => removeFromCart(index)}
                    className="text-[#786D68] hover:text-rose-600 dark:hover:text-rose-400 p-1 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 transition cursor-pointer"
                    title="Hapus item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>

                  <div className="flex items-center gap-2">
                    {isAtMaxStock && (
                      <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-400">
                        Maks {maxStock}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => updateQty(index, -1)}
                      className="h-7 w-7 rounded-lg bg-white dark:bg-[#191414] border border-black/[0.08] dark:border-white/[0.1] flex items-center justify-center font-bold text-[#1B1412] dark:text-[#F5EFE6] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] cursor-pointer"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="font-display font-bold text-sm w-6 text-center tabular-nums text-[#1B1412] dark:text-[#F5EFE6]">
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      disabled={isAtMaxStock}
                      onClick={() => updateQty(index, 1)}
                      className="h-7 w-7 rounded-lg bg-white dark:bg-[#191414] border border-black/[0.08] dark:border-white/[0.1] flex items-center justify-center font-bold text-[#1B1412] dark:text-[#F5EFE6] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                      title={isAtMaxStock ? `Maksimal stok (${maxStock})` : "Tambah jumlah"}
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Cart Summary & Discount Section */}
      <div className="p-4 border-t border-black/[0.07] dark:border-white/[0.08] bg-[#F7F5F2]/80 dark:bg-[#221B1A]/70 space-y-3 shrink-0">
        {/* Voucher / Discount Tabs */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#1B1412] dark:text-[#F5EFE6] flex items-center gap-1.5">
              <TicketPercent className="h-3.5 w-3.5 text-[#5C110F] dark:text-[#E89B98]" />
              Diskon &amp; Promo
            </span>
            <div className="inline-flex rounded-full bg-white dark:bg-[#191414] p-0.5 border border-black/[0.07] dark:border-white/[0.08]">
              <button
                type="button"
                onClick={() => setDiscountType("voucher")}
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                  discountType === "voucher"
                    ? "bg-[#181413] text-white"
                    : "text-[#786D68] hover:text-[#1B1412] dark:hover:text-white"
                }`}
              >
                Voucher
              </button>
              <button
                type="button"
                onClick={() => setDiscountType("manual")}
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                  discountType === "manual"
                    ? "bg-[#181413] text-white"
                    : "text-[#786D68] hover:text-[#1B1412] dark:hover:text-white"
                }`}
              >
                Manual
              </button>
            </div>
          </div>

          {discountType === "voucher" ? (
            <div className="space-y-1.5">
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={voucherCodeInput}
                  onChange={(e) => setVoucherCodeInput(e.target.value.toUpperCase())}
                  placeholder="Masukkan kode voucher..."
                  className="flex-1 text-xs uppercase px-3 py-2 rounded-xl bg-white dark:bg-[#191414] text-[#1B1412] dark:text-[#F5EFE6] placeholder:text-[#786D68] border border-black/[0.08] dark:border-white/[0.1] focus:outline-none focus:ring-1 focus:ring-[#5C110F] font-mono font-bold"
                />
                <button
                  type="button"
                  onClick={handleApplyVoucher}
                  className="px-3.5 py-2 rounded-xl bg-[#181413] hover:bg-[#5C110F] text-white font-display text-xs font-semibold transition cursor-pointer"
                >
                  Pakai
                </button>
              </div>
              {voucherError && (
                <p className="text-xs text-rose-600 dark:text-rose-400 font-semibold">
                  {voucherError}
                </p>
              )}
              {appliedVoucher && (
                <div className="flex items-center justify-between text-xs text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800/60">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <Check className="h-3.5 w-3.5" />
                    {appliedVoucher.code} diterapkan
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedVoucher(null);
                      setVoucherCodeInput("");
                    }}
                    className="text-emerald-700/70 hover:text-emerald-900 dark:hover:text-white cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex gap-1.5">
              <select
                value={manualDiscountType}
                onChange={(e) => setManualDiscountType(e.target.value as any)}
                className="text-xs font-semibold bg-white dark:bg-[#191414] text-[#1B1412] dark:text-[#F5EFE6] border border-black/[0.08] dark:border-white/[0.1] rounded-xl px-2.5 py-2"
              >
                <option value="nominal">Nominal (Rp)</option>
                <option value="percentage">Persen (%)</option>
              </select>
              <input
                type="number"
                min="0"
                value={manualDiscountValue || ""}
                onChange={(e) => setManualDiscountValue(Number(e.target.value))}
                placeholder={manualDiscountType === "percentage" ? "10%" : "5000"}
                className="flex-1 text-xs px-3 py-2 rounded-xl bg-white dark:bg-[#191414] text-[#1B1412] dark:text-[#F5EFE6] placeholder:text-[#786D68] border border-black/[0.08] dark:border-white/[0.1] focus:outline-none focus:ring-1 focus:ring-[#5C110F] tabular-nums"
              />
            </div>
          )}
        </div>

        {/* Calculations */}
        <div className="space-y-1.5 text-xs pt-2.5 border-t border-black/[0.07] dark:border-white/[0.08]">
          <div className="flex justify-between text-[#786D68] dark:text-[#A89A90]">
            <span>Subtotal</span>
            <span className="tabular-nums font-semibold text-[#1B1412] dark:text-[#F5EFE6]">
              {formatRupiah(subtotal)}
            </span>
          </div>
          {discountAmount > 0 && (
            <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-semibold">
              <span>Potongan Diskon</span>
              <span className="tabular-nums">-{formatRupiah(discountAmount)}</span>
            </div>
          )}
          <div className="flex justify-between items-baseline pt-2 border-t border-black/[0.07] dark:border-white/[0.08]">
            <span className="font-display font-bold text-sm text-[#1B1412] dark:text-[#F5EFE6]">
              Total Bayar
            </span>
            <span className="font-display font-bold text-lg text-[#5C110F] dark:text-[#E89B98] tabular-nums">
              {formatRupiah(totalAmount)}
            </span>
          </div>
        </div>

        {/* Checkout Button */}
        <button
          type="button"
          disabled={cart.length === 0}
          onClick={handleOpenCheckout}
          className="w-full py-3.5 rounded-2xl bg-[#5C110F] hover:bg-[#751714] disabled:opacity-45 disabled:cursor-not-allowed text-white font-display font-semibold text-sm shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>Proses Bayar ({formatRupiah(totalAmount)})</span>
        </button>
      </div>
    </>
  );

  return (
    <div className="space-y-4 pb-20 lg:pb-0">
      {/* Top Bar: Event Selector & Search */}
      <div className="bg-[#F7F5F2] dark:bg-[#221B1A] rounded-2xl border border-black/[0.07] dark:border-white/[0.08] p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-8 w-8 rounded-xl bg-white dark:bg-[#191414] border border-black/[0.07] dark:border-white/[0.08] flex items-center justify-center shrink-0">
            <Calendar className="h-4 w-4 text-[#5C110F] dark:text-[#E89B98]" />
          </div>
          <span className="text-xs font-semibold text-[#786D68] dark:text-[#A89A90] shrink-0 hidden sm:inline">
            Event Kasir:
          </span>
          <select
            value={selectedEventId}
            onChange={(e) => handleSelectEvent(e.target.value)}
            className="text-xs font-semibold bg-white dark:bg-[#191414] text-[#1B1412] dark:text-[#F5EFE6] border border-black/[0.08] dark:border-white/[0.1] rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#5C110F]/30 cursor-pointer min-w-0 flex-1 md:flex-none md:max-w-xs"
          >
            <option value="">-- Tanpa Event (Booth Mandiri) --</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.name} {ev.location ? `• ${ev.location}` : ""}{" "}
                {ev.status === "ongoing" ? "(Ongoing)" : ""}
              </option>
            ))}
          </select>
          {selectedEvent?.status === "ongoing" && (
            <span className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60 shrink-0">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Aktif
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          {/* Quick link to live bazaar orders */}
          <Link
            href="/bazaar-orders"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-[#191414] border border-black/[0.08] dark:border-white/[0.1] text-[#1B1412] dark:text-[#F5EFE6] hover:border-[#5C110F]/40 hover:text-[#5C110F] dark:hover:text-[#E89B98] text-xs font-display font-semibold transition shrink-0"
            title="Lihat antrean dan status pesanan bazaar hari ini"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-[#5C110F] dark:text-[#E89B98]" />
            <span className="hidden sm:inline">Pesanan Bazaar</span>
            <span className="sm:hidden">Pesanan</span>
            <span className="h-2 w-2 rounded-full bg-emerald-500 ml-0.5" />
          </Link>

          {/* Search */}
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#786D68]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari menu / minuman..."
              className="w-full text-xs pl-9 pr-4 py-2 rounded-xl bg-white dark:bg-[#191414] text-[#1B1412] dark:text-[#F5EFE6] placeholder:text-[#786D68] border border-black/[0.08] dark:border-white/[0.1] focus:outline-none focus:ring-2 focus:ring-[#5C110F]/30"
            />
          </div>
        </div>
      </div>

      {/* Main Layout: Products Grid (Left) + Desktop Cart Panel (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {/* Left 2 Cols: Categories & Product Cards */}
        <div className="lg:col-span-2 space-y-4">
          {/* Category Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`px-4 py-1.5 rounded-full font-display text-xs font-semibold shrink-0 transition cursor-pointer ${
                selectedCategory === "all"
                  ? "bg-[#181413] dark:bg-[#5C110F] text-white shadow-xs"
                  : "bg-[#F7F5F2] dark:bg-[#221B1A] text-[#786D68] dark:text-[#A89A90] border border-black/[0.07] dark:border-white/[0.08] hover:text-[#1B1412] dark:hover:text-white"
              }`}
            >
              Semua Menu ({products.length})
            </button>
            {categories.map((c) => (
              <button
                type="button"
                key={c.id}
                onClick={() => setSelectedCategory(c.id)}
                className={`px-4 py-1.5 rounded-full font-display text-xs font-semibold shrink-0 transition cursor-pointer ${
                  selectedCategory === c.id
                    ? "bg-[#181413] dark:bg-[#5C110F] text-white shadow-xs"
                    : "bg-[#F7F5F2] dark:bg-[#221B1A] text-[#786D68] dark:text-[#A89A90] border border-black/[0.07] dark:border-white/[0.08] hover:text-[#1B1412] dark:hover:text-white"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>

          {/* Product Grid */}
          {loading ? (
            <div className="p-12 text-center text-xs text-[#786D68]">
              Memuat katalog menu...
            </div>
          ) : displayProducts.length === 0 ? (
            <div className="p-12 text-center text-xs text-[#786D68] bg-[#F7F5F2] dark:bg-[#221B1A] rounded-2xl border border-dashed border-black/[0.12] dark:border-white/[0.12]">
              Tidak ada produk yang cocok dengan pencarian.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              {displayProducts.map((p) => {
                const baseName = normalizeProductName(p.name);
                const totalInCart = cart
                  .filter((item) => normalizeProductName(item.product.name) === baseName)
                  .reduce((sum, item) => sum + item.qty, 0);

                // Calculate Variant-Aware Stock Readiness for catalog card
                const variantsList: any[] =
                  p.variants && p.variants.length > 0
                    ? p.variants
                    : p.allVariants && p.allVariants.length > 0
                    ? p.allVariants.flatMap((prod: any) => prod.variants || [])
                    : [];

                const activeVariants = variantsList.filter((v: any) => v.isActive);
                const hasVariantData = activeVariants.length > 0;

                let isAllVariantsOutOfStock = false;
                let isPartialVariantsOutOfStock = false;
                let availableCount = 0;

                if (hasVariantData) {
                  const readyVariants = activeVariants.filter(
                    (v: any) =>
                      v.isAvailableByIngredients !== false &&
                      (v.maxProducible === null ||
                        v.maxProducible === undefined ||
                        v.maxProducible > 0)
                  );
                  availableCount = readyVariants.length;
                  isPartialVariantsOutOfStock =
                    availableCount > 0 && availableCount < activeVariants.length;
                  isAllVariantsOutOfStock = availableCount === 0;
                } else {
                  const isRawMissing = p.isAvailableByIngredients === false;
                  isAllVariantsOutOfStock = p.stock <= 0 || isRawMissing;
                }

                const priceDisplay =
                  p.isGrouped && p.minPrice !== p.maxPrice
                    ? `Mulai ${formatRupiah(p.minPrice)}`
                    : formatRupiah(p.price);

                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={isAllVariantsOutOfStock}
                    onClick={() => handleOpenProductModal(p, isAllVariantsOutOfStock)}
                    className={`relative p-3.5 rounded-2xl border text-left flex flex-col justify-between transition group ${
                      isAllVariantsOutOfStock
                        ? "opacity-60 grayscale-[35%] border-rose-200 dark:border-rose-900/40 bg-rose-50/30 dark:bg-rose-950/15 cursor-not-allowed"
                        : isPartialVariantsOutOfStock
                        ? "bg-white dark:bg-[#191414] border-amber-400/80 hover:border-amber-500 hover:shadow-md cursor-pointer"
                        : totalInCart > 0
                        ? "bg-white dark:bg-[#191414] border-[#5C110F] ring-2 ring-[#5C110F]/15 shadow-sm cursor-pointer"
                        : "bg-white dark:bg-[#191414] border-black/[0.07] dark:border-white/[0.08] hover:border-[#5C110F]/50 hover:shadow-md cursor-pointer"
                    }`}
                  >
                    {/* Badge Stock & Category */}
                    <div className="flex items-center justify-between gap-1 mb-2">
                      <span className="text-[10px] uppercase tracking-wider font-semibold text-[#786D68] dark:text-[#A89A90] truncate">
                        {p.category?.name}
                      </span>

                      {/* Variant Readiness Badge */}
                      {isAllVariantsOutOfStock ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 shrink-0">
                          <AlertCircle className="h-3 w-3" />
                          Habis
                        </span>
                      ) : isPartialVariantsOutOfStock ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 shrink-0 tabular-nums">
                          <AlertTriangle className="h-3 w-3" />
                          {availableCount}/{activeVariants.length}
                        </span>
                      ) : p.isGrouped ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/50 shrink-0 tabular-nums">
                          <Check className="h-2.5 w-2.5" />
                          {activeVariants.length} Varian
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/50 shrink-0 tabular-nums">
                          <Check className="h-2.5 w-2.5" />
                          {p.maxProducible !== null && p.maxProducible !== undefined
                            ? `${p.maxProducible} ${p.unit}`
                            : "Siap"}
                        </span>
                      )}
                    </div>

                    {/* Image Placeholder or Actual Image */}
                    {p.imageUrl ? (
                      <div className="relative w-full h-24 mb-2.5 rounded-xl overflow-hidden bg-[#F7F5F2] dark:bg-[#221B1A]">
                        <img
                          src={p.imageUrl}
                          alt={p.displayName || p.name}
                          className="w-full h-full object-cover transition duration-300 group-hover:scale-105"
                        />
                      </div>
                    ) : (
                      <div className="w-full h-24 mb-2.5 rounded-xl flex items-center justify-center bg-[#F7F5F2] dark:bg-[#221B1A] text-[#5C110F] dark:text-[#E89B98]">
                        <Coffee className="h-7 w-7 opacity-45" />
                      </div>
                    )}

                    <div>
                      <h4 className="font-display font-semibold text-sm text-[#1B1412] dark:text-[#F5EFE6] line-clamp-1">
                        {p.displayName || p.name}
                      </h4>
                      {p.isGrouped && (
                        <p className="text-[11px] font-medium text-[#786D68] dark:text-[#A89A90] line-clamp-1 mt-0.5">
                          Pilih Cup / Botol &amp; Ukuran
                        </p>
                      )}
                      <div className="font-display font-bold text-sm text-[#5C110F] dark:text-[#E89B98] mt-1 tabular-nums">
                        {priceDisplay}
                      </div>
                    </div>

                    {totalInCart > 0 && (
                      <div className="mt-2.5 text-center py-1.5 bg-[#5C110F] text-white font-display font-semibold text-xs rounded-xl tabular-nums">
                        {totalInCart} di keranjang
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right 1 Col: Desktop Cart Panel (>= lg only) */}
        <div className="hidden lg:flex bg-white dark:bg-[#191414] rounded-2xl border border-black/[0.07] dark:border-white/[0.08] flex-col h-[calc(100vh-148px)] sticky top-20 overflow-hidden">
          {/* Cart Header */}
          <div className="p-4 border-b border-black/[0.07] dark:border-white/[0.08] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <ShoppingCart className="h-4 w-4 text-[#5C110F] dark:text-[#E89B98]" />
              <h3 className="font-display font-bold text-sm text-[#1B1412] dark:text-[#F5EFE6]">
                Keranjang Kasir
              </h3>
              <span className="text-xs bg-[#F7F5F2] dark:bg-[#221B1A] text-[#5C110F] dark:text-[#E89B98] border border-black/[0.06] dark:border-white/[0.08] px-2.5 py-0.5 rounded-full font-bold tabular-nums">
                {totalCartItems}
              </span>
            </div>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="text-xs text-rose-600 dark:text-rose-400 hover:text-rose-700 font-semibold cursor-pointer"
              >
                Kosongkan
              </button>
            )}
          </div>

          {renderCartBody()}
        </div>
      </div>

      {/* Mobile Floating Cart Summary Bar (< lg) */}
      <div className="fixed bottom-20 left-3 right-3 z-30 lg:hidden">
        <div
          onClick={() => setIsMobileCartOpen(true)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") setIsMobileCartOpen(true);
          }}
          className="bg-[#181413] text-white rounded-2xl shadow-2xl border border-white/10 px-4 py-3 flex items-center justify-between gap-3 cursor-pointer active:scale-[0.99] transition"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative h-10 w-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
              <ShoppingCart className="h-5 w-5 text-white" />
              {totalCartItems > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#5C110F] text-white text-[11px] font-bold flex items-center justify-center tabular-nums border border-[#181413]">
                  {totalCartItems}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <div className="text-[11px] text-white/65 font-medium flex items-center gap-1">
                <span>{totalCartItems} item di keranjang</span>
                <ChevronUp className="h-3 w-3" />
              </div>
              <div className="font-display font-bold text-base text-white tabular-nums truncate">
                {formatRupiah(totalAmount)}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsMobileCartOpen(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-[#5C110F] hover:bg-[#751714] text-white font-display font-semibold text-xs shrink-0 transition cursor-pointer"
          >
            Bayar / Lihat
          </button>
        </div>
      </div>

      {/* Mobile Bottom Sheet Cart Drawer (< lg) */}
      {isMobileCartOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden bg-[#181413]/65 backdrop-blur-xs flex items-end animate-in fade-in duration-200"
          onClick={() => setIsMobileCartOpen(false)}
        >
          <div
            className="bg-white dark:bg-[#191414] w-full max-h-[86vh] rounded-t-3xl border-t border-black/[0.08] dark:border-white/[0.1] flex flex-col overflow-hidden shadow-2xl animate-in slide-in-from-bottom-6 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drag Handle */}
            <div className="pt-2.5 pb-1 flex justify-center shrink-0">
              <div className="h-1 w-10 rounded-full bg-black/15 dark:bg-white/20" />
            </div>

            {/* Drawer Header */}
            <div className="px-4 pb-3 pt-1 border-b border-black/[0.07] dark:border-white/[0.08] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <ShoppingCart className="h-4 w-4 text-[#5C110F] dark:text-[#E89B98]" />
                <h3 className="font-display font-bold text-sm text-[#1B1412] dark:text-[#F5EFE6]">
                  Keranjang Kasir
                </h3>
                <span className="text-xs bg-[#F7F5F2] dark:bg-[#221B1A] text-[#5C110F] dark:text-[#E89B98] px-2.5 py-0.5 rounded-full font-bold tabular-nums">
                  {totalCartItems}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {cart.length > 0 && (
                  <button
                    type="button"
                    onClick={clearCart}
                    className="text-xs text-rose-600 dark:text-rose-400 font-semibold px-2 py-1 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                  >
                    Kosongkan
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsMobileCartOpen(false)}
                  className="p-1.5 rounded-full text-[#786D68] hover:text-[#1B1412] dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer"
                  aria-label="Tutup Keranjang"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {renderCartBody()}
          </div>
        </div>
      )}

      {/* Compact 2-Column Desktop Checkout Modal + Real QRIS */}
      {isCheckoutOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#181413]/70 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setIsCheckoutOpen(false)}
        >
          <div
            className="bg-white dark:bg-[#191414] rounded-3xl max-w-md md:max-w-2xl w-full shadow-2xl border border-black/[0.08] dark:border-white/[0.1] flex flex-col max-h-[92vh] overflow-hidden my-auto animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 border-b border-black/[0.07] dark:border-white/[0.08] shrink-0 bg-white dark:bg-[#191414]">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-xl bg-[#5C110F]/10 dark:bg-[#5C110F]/30 flex items-center justify-center">
                  <Banknote className="h-4 w-4 text-[#5C110F] dark:text-[#E89B98]" />
                </div>
                <h3 className="font-display font-bold text-base text-[#1B1412] dark:text-[#F5EFE6]">
                  Pembayaran Kasir
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCheckoutOpen(false)}
                className="p-1.5 rounded-full text-[#786D68] hover:text-[#1B1412] dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* 2-Column Compact Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 overscroll-contain">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 items-start">
                {/* LEFT COLUMN: Total Hero + Event + Customer + Status + Payment Method */}
                <div className="space-y-3.5">
                  {/* Deep Burgundy Total Hero Card */}
                  <div className="p-4 bg-[#340807] text-white rounded-2xl shadow-sm">
                    <div className="flex items-center justify-between text-[11px] text-white/70 font-medium">
                      <span>Total yang harus dibayar</span>
                      <span className="tabular-nums">{totalCartItems} item</span>
                    </div>
                    <div className="font-display text-3xl font-bold text-white tabular-nums mt-1 tracking-tight">
                      {formatRupiah(totalAmount)}
                    </div>
                    {discountAmount > 0 && (
                      <div className="text-[11px] text-emerald-300 font-medium mt-1 tabular-nums">
                        Termasuk potongan -{formatRupiah(discountAmount)}
                      </div>
                    )}
                  </div>

                  {/* Lokasi Event / Bazaar Selector */}
                  <div className="space-y-1.5 p-3 rounded-2xl bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.07] dark:border-white/[0.08]">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-[#1B1412] dark:text-[#F5EFE6] flex items-center gap-1.5">
                        <Store className="h-3.5 w-3.5 text-[#5C110F] dark:text-[#E89B98] shrink-0" />
                        <span>Lokasi Penjualan Bazaar</span>
                      </label>
                      {selectedEvent?.status === "ongoing" && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          Ongoing
                        </span>
                      )}
                    </div>
                    <select
                      value={selectedEventId}
                      onChange={(e) => handleSelectEvent(e.target.value)}
                      className="w-full text-xs font-semibold bg-white dark:bg-[#191414] text-[#1B1412] dark:text-[#F5EFE6] border border-black/[0.08] dark:border-white/[0.1] rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#5C110F]/30 cursor-pointer"
                    >
                      <option value="">-- Tanpa Event (Booth Mandiri) --</option>
                      {events.map((ev) => (
                        <option key={ev.id} value={ev.id}>
                          {ev.name} {ev.location ? `• ${ev.location}` : ""}{" "}
                          {ev.status === "ongoing" ? "(Ongoing Hari Ini)" : ""}
                        </option>
                      ))}
                    </select>
                    <div className="text-[11px]">
                      {selectedEvent ? (
                        <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                          <MapPin className="h-3 w-3 shrink-0" />
                          <span className="truncate">
                            Tercatat di <strong>{selectedEvent.name}</strong>
                            {selectedEvent.location ? ` (${selectedEvent.location})` : ""}
                          </span>
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-amber-700 dark:text-amber-400 font-medium">
                          <AlertTriangle className="h-3 w-3 shrink-0" />
                          <span>
                            Dicatat sebagai <strong>Booth Mandiri</strong> (di luar event).
                          </span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Input Nama Pelanggan */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#1B1412] dark:text-[#F5EFE6] flex justify-between">
                      <span>Nama Pelanggan</span>
                      <span className="text-[11px] text-[#786D68] font-normal">Opsional</span>
                    </label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Contoh: Kak Dian / Meja 3 / Tamu"
                      className="w-full text-sm font-medium px-3 py-2 rounded-xl bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.08] dark:border-white/[0.1] focus:outline-none focus:ring-2 focus:ring-[#5C110F]/30 text-[#1B1412] dark:text-[#F5EFE6]"
                    />
                  </div>

                  {/* Status Pesanan Selector */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#1B1412] dark:text-[#F5EFE6] block">
                      Status Pengerjaan Pesanan
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setOrderStatus("selesai")}
                        className={`py-2.5 px-3 rounded-xl border text-xs font-display font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                          orderStatus === "selesai"
                            ? "bg-emerald-700 text-white border-emerald-700 shadow-xs"
                            : "bg-[#F7F5F2] dark:bg-[#221B1A] text-[#1B1412] dark:text-[#F5EFE6] border-black/[0.07] dark:border-white/[0.08] hover:border-black/20"
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Langsung Selesai</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setOrderStatus("diproses")}
                        className={`py-2.5 px-3 rounded-xl border text-xs font-display font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                          orderStatus === "diproses"
                            ? "bg-[#181413] dark:bg-[#5C110F] text-white border-[#181413] dark:border-[#5C110F] shadow-xs"
                            : "bg-[#F7F5F2] dark:bg-[#221B1A] text-[#1B1412] dark:text-[#F5EFE6] border-black/[0.07] dark:border-white/[0.08] hover:border-black/20"
                        }`}
                      >
                        <Clock className="h-3.5 w-3.5" />
                        <span>Diproses (Antre)</span>
                      </button>
                    </div>
                  </div>

                  {/* Payment Method Selector */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#1B1412] dark:text-[#F5EFE6] block">
                      Metode Pembayaran
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod("cash")}
                        className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 text-xs font-display font-semibold transition cursor-pointer ${
                          paymentMethod === "cash"
                            ? "bg-[#5C110F] text-white border-[#5C110F] shadow-xs"
                            : "bg-[#F7F5F2] dark:bg-[#221B1A] text-[#1B1412] dark:text-[#F5EFE6] border-black/[0.07] dark:border-white/[0.08] hover:border-black/20"
                        }`}
                      >
                        <Banknote className="h-4 w-4" />
                        <span>Tunai</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentMethod("qris")}
                        className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 text-xs font-display font-semibold transition cursor-pointer ${
                          paymentMethod === "qris"
                            ? "bg-[#5C110F] text-white border-[#5C110F] shadow-xs"
                            : "bg-[#F7F5F2] dark:bg-[#221B1A] text-[#1B1412] dark:text-[#F5EFE6] border-black/[0.07] dark:border-white/[0.08] hover:border-black/20"
                        }`}
                      >
                        <QrCode className="h-4 w-4" />
                        <span>QRIS</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentMethod("transfer")}
                        className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 text-xs font-display font-semibold transition cursor-pointer ${
                          paymentMethod === "transfer"
                            ? "bg-[#5C110F] text-white border-[#5C110F] shadow-xs"
                            : "bg-[#F7F5F2] dark:bg-[#221B1A] text-[#1B1412] dark:text-[#F5EFE6] border-black/[0.07] dark:border-white/[0.08] hover:border-black/20"
                        }`}
                      >
                        <CreditCard className="h-4 w-4" />
                        <span>Transfer</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* RIGHT COLUMN: Cash Calculator / Real QRIS / Transfer */}
                <div className="space-y-3">
                  {/* Cash Calculator */}
                  {paymentMethod === "cash" && (
                    <div className="p-3.5 rounded-2xl bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.07] dark:border-white/[0.08] space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-[#1B1412] dark:text-[#F5EFE6]">
                          Uang Diterima (Cash)
                        </label>
                        <button
                          type="button"
                          onClick={() => setCashGiven(totalAmount)}
                          className="text-[11px] font-semibold text-[#5C110F] dark:text-[#E89B98] hover:underline cursor-pointer"
                        >
                          Uang Pas
                        </button>
                      </div>

                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-[#786D68]">
                          Rp
                        </span>
                        <input
                          type="number"
                          value={cashGiven || ""}
                          onChange={(e) => setCashGiven(Number(e.target.value))}
                          className="w-full font-display text-xl font-bold pl-10 pr-3 py-2 rounded-xl bg-white dark:bg-[#191414] border border-black/[0.08] dark:border-white/[0.1] focus:outline-none focus:ring-2 focus:ring-[#5C110F]/30 text-[#1B1412] dark:text-[#F5EFE6] tabular-nums"
                          placeholder="0"
                        />
                      </div>

                      {/* Dynamic Quick Cash Pills */}
                      <div className="space-y-1.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#786D68] dark:text-[#A89A90] block">
                          Uang Cepat
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {quickCashOptions.map((amount) => {
                            const isPas = amount === totalAmount;
                            const isSelected = cashGiven === amount;
                            return (
                              <button
                                key={amount}
                                type="button"
                                onClick={() => setCashGiven(amount)}
                                className={`px-2.5 py-1.5 text-xs font-semibold rounded-xl transition cursor-pointer tabular-nums ${
                                  isSelected
                                    ? "bg-[#181413] dark:bg-[#5C110F] text-white shadow-xs"
                                    : "bg-white dark:bg-[#191414] border border-black/[0.07] dark:border-white/[0.08] text-[#1B1412] dark:text-[#F5EFE6] hover:border-black/20"
                                }`}
                              >
                                {isPas ? "Pas" : formatRupiah(amount)}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Touch Numpad */}
                      <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "000", "0", "hapus"].map(
                          (k) => (
                            <button
                              key={k}
                              type="button"
                              onClick={() => handleNumpadPress(k)}
                              className={`py-2.5 rounded-xl font-display text-sm font-semibold transition flex items-center justify-center cursor-pointer active:scale-95 ${
                                k === "hapus"
                                  ? "bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 hover:bg-rose-200/80"
                                  : k === "000"
                                  ? "bg-[#181413]/10 dark:bg-white/10 text-[#1B1412] dark:text-[#F5EFE6] hover:bg-[#181413]/15"
                                  : "bg-white dark:bg-[#191414] border border-black/[0.07] dark:border-white/[0.08] text-[#1B1412] dark:text-[#F5EFE6] hover:bg-black/[0.03] dark:hover:bg-white/[0.05]"
                              }`}
                            >
                              {k === "hapus" ? (
                                <span className="inline-flex items-center gap-1 text-xs">
                                  <Delete className="h-3.5 w-3.5" />
                                  Hapus
                                </span>
                              ) : (
                                k
                              )}
                            </button>
                          )
                        )}
                      </div>

                      {/* Change / Kembalian */}
                      <div
                        className={`p-3 rounded-xl border flex justify-between items-center text-xs font-semibold transition-colors ${
                          cashGiven < totalAmount
                            ? "bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/40"
                            : cashGiven === totalAmount
                            ? "bg-white dark:bg-[#191414] border-black/[0.08] dark:border-white/[0.1]"
                            : "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/40"
                        }`}
                      >
                        <div>
                          <span
                            className={`block ${
                              cashGiven < totalAmount
                                ? "text-rose-700 dark:text-rose-400"
                                : cashGiven === totalAmount
                                ? "text-[#1B1412] dark:text-[#F5EFE6]"
                                : "text-emerald-800 dark:text-emerald-300"
                            }`}
                          >
                            {cashGiven < totalAmount
                              ? "Uang Kurang"
                              : cashGiven === totalAmount
                              ? "Status Pembayaran"
                              : "Kembalian Kasir"}
                          </span>
                          <span className="text-[10px] text-[#786D68] tabular-nums">
                            Tagihan: {formatRupiah(totalAmount)}
                          </span>
                        </div>
                        <div className="text-right">
                          <span
                            className={`font-display text-base font-bold tabular-nums inline-flex items-center gap-1 ${
                              cashGiven < totalAmount
                                ? "text-rose-600 dark:text-rose-400"
                                : cashGiven === totalAmount
                                ? "text-emerald-700 dark:text-emerald-400"
                                : "text-emerald-700 dark:text-emerald-400"
                            }`}
                          >
                            {cashGiven < totalAmount ? (
                              `- ${formatRupiah(totalAmount - cashGiven)}`
                            ) : cashGiven === totalAmount ? (
                              <>
                                <CheckCircle2 className="h-4 w-4" />
                                UANG PAS
                              </>
                            ) : (
                              formatRupiah(cashGiven - totalAmount)
                            )}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Dynamic / Static QRIS Panel */}
                  {paymentMethod === "qris" && (
                    <div className="p-4 bg-[#F7F5F2] dark:bg-[#221B1A] rounded-2xl border border-black/[0.07] dark:border-white/[0.08] flex flex-col items-center text-center space-y-3">
                      <div className="flex items-center justify-between w-full gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-[#1B1412] dark:text-[#F5EFE6]">
                            QRIS Dua Carita Coffee
                          </span>
                          <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                            {!useStaticQris && totalAmount > 0 ? "Dinamis" : "Statis"}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setUseStaticQris((v) => !v)}
                          className="text-[11px] font-medium text-[#786D68] dark:text-[#A89A90] hover:text-[#5C110F] dark:hover:text-[#E89B98] underline underline-offset-2 cursor-pointer"
                        >
                          {useStaticQris ? "Pakai Dinamis" : "Pakai Statis"}
                        </button>
                      </div>

                      <div className="w-full max-w-[240px] bg-white p-3 rounded-2xl border border-black/[0.08] shadow-xs flex flex-col items-center">
                        {!useStaticQris && totalAmount > 0 && dynamicQrisDataUrl ? (
                          <>
                            <div className="text-[11px] font-bold tracking-wide text-[#1B1412] uppercase">
                              Dua Carita Coffee
                            </div>
                            <div className="text-[10px] text-[#786D68] mb-1">
                              NMID: ID1026488912175
                            </div>
                            <img
                              src={dynamicQrisDataUrl}
                              alt={`QRIS Dinamis ${formatRupiah(totalAmount)}`}
                              className="w-full h-auto max-h-[210px] object-contain rounded-lg mx-auto"
                            />
                            <div className="mt-1.5 px-2.5 py-1 rounded-full bg-[#5C110F]/10 text-[#5C110F] text-xs font-bold tabular-nums">
                              {formatRupiah(totalAmount)}
                            </div>
                          </>
                        ) : (
                          <img
                            src="/qris-duacarita.png"
                            alt="QRIS Statis Dua Carita Coffee"
                            className="w-full h-auto max-h-[270px] object-contain rounded-xl mx-auto"
                          />
                        )}
                      </div>

                      <p className="text-xs text-[#786D68] dark:text-[#A89A90] leading-relaxed">
                        {!useStaticQris && totalAmount > 0
                          ? "Nominal sudah terkunci otomatis di QRIS. Pastikan notifikasi pembayaran masuk sebelum konfirmasi."
                          : "Scan QRIS statis di atas lalu pastikan notifikasi pembayaran masuk sebelum konfirmasi."}
                      </p>
                    </div>
                  )}

                  {/* Transfer Panel */}
                  {paymentMethod === "transfer" && (
                    <div className="p-4 bg-[#F7F5F2] dark:bg-[#221B1A] rounded-2xl border border-black/[0.07] dark:border-white/[0.08] space-y-3 text-xs">
                      <div className="flex items-center gap-2">
                        <CreditCard className="h-4 w-4 text-[#5C110F] dark:text-[#E89B98]" />
                        <span className="font-display font-bold text-sm text-[#1B1412] dark:text-[#F5EFE6]">
                          Rekening Tujuan Booth
                        </span>
                      </div>
                      <div className="p-3.5 rounded-xl bg-white dark:bg-[#191414] border border-black/[0.07] dark:border-white/[0.08] space-y-1.5">
                        <div className="text-[11px] text-[#786D68] font-medium">Bank BCA</div>
                        <div className="font-display text-lg font-bold text-[#1B1412] dark:text-[#F5EFE6] tracking-wide tabular-nums">
                          8720-192-881
                        </div>
                        <div className="text-xs font-semibold text-[#5C110F] dark:text-[#E89B98]">
                          a/n Dua Carita Coffee Rasa
                        </div>
                      </div>
                      <div className="flex items-center justify-between px-1 text-xs">
                        <span className="text-[#786D68]">Nominal Transfer</span>
                        <span className="font-display font-bold text-sm text-[#1B1412] dark:text-[#F5EFE6] tabular-nums">
                          {formatRupiah(totalAmount)}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#786D68] dark:text-[#A89A90] leading-relaxed">
                        Pastikan bukti mutasi transfer telah masuk sebelum menekan tombol
                        konfirmasi.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Sticky Modal Footer */}
            <div className="p-3.5 sm:p-4 border-t border-black/[0.07] dark:border-white/[0.08] bg-[#F7F5F2] dark:bg-[#221B1A] shrink-0 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsCheckoutOpen(false)}
                className="py-3 px-4 rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-white dark:bg-[#191414] font-display font-semibold text-xs text-[#1B1412] dark:text-[#F5EFE6] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={
                  processingOrder || (paymentMethod === "cash" && cashGiven < totalAmount)
                }
                onClick={handleConfirmPayment}
                className="flex-1 py-3 px-4 rounded-xl bg-[#5C110F] hover:bg-[#751714] disabled:opacity-45 disabled:cursor-not-allowed text-white font-display font-semibold text-sm shadow-sm transition cursor-pointer flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{processingOrder ? "Memproses..." : "Konfirmasi & Cetak Struk"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Product Customization Fast Order Modal */}
      <PosProductModal
        isOpen={isProductModalOpen}
        onClose={() => {
          setIsProductModalOpen(false);
          setEditingCartItemIndex(null);
          setModalInitialVariant(null);
        }}
        product={modalProduct}
        allProducts={products}
        initialQty={modalInitialQty}
        initialNotes={modalInitialNotes}
        initialVariant={modalInitialVariant}
        isEditing={editingCartItemIndex !== null}
        onAddToCart={handleAddToCartFromModal}
      />

      {/* Completed Order Receipt Modal */}
      {completedOrder && (
        <ReceiptModal
          order={completedOrder}
          onClose={() => setCompletedOrder(null)}
        />
      )}
    </div>
  );
}
