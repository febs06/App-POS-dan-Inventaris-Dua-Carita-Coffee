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
  Download,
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
  const [showDiscount, setShowDiscount] = useState(false);
  const isDiscountExpanded = showDiscount || Boolean(appliedVoucher) || discountAmount > 0;

  // Payment Modal state
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "qris" | "transfer">("cash");
  const [cashGiven, setCashGiven] = useState<number>(0);
  const [customerName, setCustomerName] = useState<string>("");
  const [orderStatus, setOrderStatus] = useState<"selesai" | "diproses">("diproses");
  const [processingOrder, setProcessingOrder] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<any>(null);
  const [useStaticQris, setUseStaticQris] = useState(false);
  const [autoCheckQris, setAutoCheckQris] = useState(false);
  const [qrisIntent, setQrisIntent] = useState<{
    expectedAmount: number;
    uniqueCode: number;
    status: "pending" | "paid" | "expired";
    expiresAt: string;
    qrisPayload: string;
  } | null>(null);
  const [qrisIntentLoading, setQrisIntentLoading] = useState(false);
  const [qrisIntentError, setQrisIntentError] = useState("");
  const [dynamicQrisDataUrl, setDynamicQrisDataUrl] = useState<string>("");

  useEffect(() => {
    // 1. Render data seketika dari session cache jika ada (0ms instant loading)
    let hasFreshCache = false;
    try {
      const cachedTsRaw = sessionStorage.getItem("pos_cache_ts");
      const cachedTs = cachedTsRaw ? Number(cachedTsRaw) : 0;
      const isFresh = Number.isFinite(cachedTs) && cachedTs > 0 && Date.now() - cachedTs < 30_000;

      let evsLoaded = false;
      const cachedEvs = sessionStorage.getItem("pos_cache_evs");
      if (cachedEvs) {
        const parsedEvs = JSON.parse(cachedEvs);
        if (Array.isArray(parsedEvs) && parsedEvs.length > 0) {
          setEvents(parsedEvs);
          const chosenId = resolveInitialEvent(parsedEvs);
          if (chosenId) setSelectedEventId(chosenId);
          evsLoaded = true;
        }
      }

      let catsLoaded = false;
      const cachedCats = sessionStorage.getItem("pos_cache_cats");
      if (cachedCats) {
        const parsedCats = JSON.parse(cachedCats);
        if (Array.isArray(parsedCats)) {
          setCategories(parsedCats);
          catsLoaded = true;
        }
      }

      let prodsLoaded = false;
      const cachedProds = sessionStorage.getItem("pos_cache_prods");
      if (cachedProds) {
        const parsedProds = JSON.parse(cachedProds);
        if (Array.isArray(parsedProds)) {
          setProducts(parsedProds);
          setLoading(false);
          prodsLoaded = true;
        }
      }

      hasFreshCache = isFresh && evsLoaded && catsLoaded && prodsLoaded;
    } catch (e) {}

    // 2. Refresh di background hanya jika cache kosong atau lebih tua dari 30 detik
    if (!hasFreshCache) {
      Promise.allSettled([loadEvents(), loadCategories(), loadProducts()]).then((results) => {
        const allOk = results.every((r) => r.status === "fulfilled" && r.value === true);
        if (allOk) {
          try {
            sessionStorage.setItem("pos_cache_ts", String(Date.now()));
          } catch (e) {}
        }
      });
    }

    const onEventUpdated = () => {
      loadEvents();
    };
    window.addEventListener("event-updated", onEventUpdated);
    return () => window.removeEventListener("event-updated", onEventUpdated);
  }, []);

  const loadEvents = async (): Promise<boolean> => {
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
        return true;
      }
      return false;
    } catch (err) {
      console.error("Failed to load events:", err);
      return false;
    }
  };

  const loadCategories = async (): Promise<boolean> => {
    try {
      const res = await fetch("/api/categories");
      const cats = await res.json();
      if (Array.isArray(cats)) {
        setCategories(cats);
        try {
          sessionStorage.setItem("pos_cache_cats", JSON.stringify(cats));
        } catch (e) {}
        return true;
      }
      return false;
    } catch (err) {
      console.error("Failed to load categories:", err);
      return false;
    }
  };

  const loadProducts = async (): Promise<boolean> => {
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
        return true;
      }
      return false;
    } catch (err) {
      console.error("Failed to load products:", err);
      return false;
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

  // Create unique-code QRIS intent when Auto-Cek mode is active
  useEffect(() => {
    if (!isCheckoutOpen || paymentMethod !== "qris" || useStaticQris || !autoCheckQris || totalAmount <= 0) {
      setQrisIntent(null);
      setQrisIntentError("");
      setQrisIntentLoading(false);
      return;
    }

    let cancelled = false;
    setQrisIntentLoading(true);
    setQrisIntentError("");

    fetch("/api/payments/qris-intent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ baseAmount: totalAmount, ttlMinutes: 15 }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok || !data?.ok || !data?.match) {
          throw new Error(data?.error || "Gagal membuat kode unik QRIS");
        }
        if (!cancelled) {
          setQrisIntent({
            expectedAmount: data.match.expectedAmount,
            uniqueCode: data.match.uniqueCode,
            status: data.match.status === "paid" ? "paid" : "pending",
            expiresAt: data.match.expiresAt,
            qrisPayload: data.qrisPayload,
          });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setQrisIntent(null);
          setQrisIntentError(
            err instanceof Error ? err.message : "Mode Auto-Cek gagal, memakai QRIS Dinamis biasa."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setQrisIntentLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isCheckoutOpen, paymentMethod, useStaticQris, autoCheckQris, totalAmount]);

  // Poll payment status every 3s while pending
  useEffect(() => {
    if (
      !isCheckoutOpen ||
      paymentMethod !== "qris" ||
      useStaticQris ||
      !autoCheckQris ||
      !qrisIntent ||
      qrisIntent.status !== "pending"
    ) {
      return;
    }

    let cancelled = false;
    const expectedAmount = qrisIntent.expectedAmount;

    const timer = setInterval(async () => {
      try {
        const res = await fetch(
          `/api/payments/qris-status?expectedAmount=${encodeURIComponent(String(expectedAmount))}`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled || !data?.ok) return;
        if (data.status === "paid" || data.status === "expired") {
          setQrisIntent((prev) =>
            prev && prev.expectedAmount === expectedAmount
              ? { ...prev, status: data.status }
              : prev
          );
        }
      } catch {
        // Silent retry on next tick
      }
    }, 3000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [isCheckoutOpen, paymentMethod, useStaticQris, autoCheckQris, qrisIntent]);

  const effectiveQrisAmount =
    !useStaticQris && autoCheckQris && qrisIntent ? qrisIntent.expectedAmount : totalAmount;

  useEffect(() => {
    if (!isCheckoutOpen || paymentMethod !== "qris" || useStaticQris || totalAmount <= 0) {
      setDynamicQrisDataUrl("");
      return;
    }
    let cancelled = false;
    const payload =
      autoCheckQris && qrisIntent?.qrisPayload
        ? qrisIntent.qrisPayload
        : generateDynamicQris(totalAmount);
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
  }, [isCheckoutOpen, paymentMethod, useStaticQris, autoCheckQris, qrisIntent, totalAmount]);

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
      {/* Cart Items List (Oxblood Frosted) */}
      <div className="flex-1 overflow-y-auto px-4">
        {cart.length === 0 ? (
          <div className="h-full min-h-[180px] flex flex-col items-center justify-center text-white/55 text-xs text-center space-y-2.5 px-4 py-8">
            <div className="h-11 w-11 rounded-lg bg-white/[0.06] border border-dashed border-white/20 flex items-center justify-center">
              <ShoppingCart className="h-5 w-5 text-white/55" />
            </div>
            <p className="leading-relaxed">
              Belum ada pesanan tercatat.
              <br />
              Pilih menu di sebelah kiri untuk menambahkan.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-dashed divide-white/15">
            {cart.map((item, index) => {
              const maxStock = item.variant?.maxProducible ?? item.product.maxProducible;
              const isAtMaxStock =
                maxStock !== null &&
                maxStock !== undefined &&
                maxStock > 0 &&
                item.qty >= maxStock;
              const unitPrice = item.price || item.product.price;
              const metaParts: string[] = [];
              if (item.sizeLabel) metaParts.push(item.sizeLabel);
              if (item.notes) metaParts.push(item.notes);
              if (item.qty > 1) metaParts.push(`${item.qty}× ${formatRupiah(unitPrice)}`);

              return (
                <div
                  key={`${item.product.id}-${item.variant?.id || "base"}-${index}`}
                  className="py-3 space-y-1 text-xs"
                >
                  {/* Line 1: Product name + compact inline qty stepper + line subtotal */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleEditCartItem(item, index)}
                      className="flex-1 min-w-0 text-left font-display font-semibold text-sm text-white truncate hover:text-[#F5EDE8] transition cursor-pointer"
                      title="Klik untuk ubah ukuran, kemasan, atau catatan"
                    >
                      {item.product.name}
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateQty(index, -1)}
                        className="h-6 w-6 rounded-md bg-white/[0.08] border border-white/15 flex items-center justify-center text-white hover:bg-white/[0.16] cursor-pointer"
                        aria-label="Kurangi jumlah"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="font-display font-bold text-xs w-5 text-center tabular-nums text-white">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        disabled={isAtMaxStock}
                        onClick={() => updateQty(index, 1)}
                        className="h-6 w-6 rounded-md bg-white/[0.08] border border-white/15 flex items-center justify-center text-white hover:bg-white/[0.16] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                        title={isAtMaxStock ? `Maksimal stok (${maxStock})` : "Tambah jumlah"}
                        aria-label="Tambah jumlah"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>

                    <div className="font-display font-bold text-sm text-white tabular-nums shrink-0 text-right min-w-[74px]">
                      {formatRupiah(unitPrice * item.qty)}
                    </div>
                  </div>

                  {/* Line 2: Quiet meta line + compact Edit / Delete icons */}
                  <div className="text-[11px] text-white/60 flex items-center justify-between gap-2">
                    <div className="min-w-0 flex items-center gap-1.5 truncate">
                      {metaParts.length > 0 && (
                        <span className="truncate">{metaParts.join(" · ")}</span>
                      )}
                      {isAtMaxStock && (
                        <span className="text-[10px] font-semibold text-amber-300 shrink-0">
                          {metaParts.length > 0 ? "· " : ""}Maks {maxStock}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleEditCartItem(item, index)}
                        className="text-white/45 hover:text-white p-1 rounded hover:bg-white/10 transition cursor-pointer"
                        title="Edit item / catatan"
                        aria-label="Edit item"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromCart(index)}
                        className="text-white/45 hover:text-rose-300 p-1 rounded hover:bg-rose-500/20 transition cursor-pointer"
                        title="Hapus item"
                        aria-label="Hapus item"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Cart Summary & Collapsible Discount Section */}
      <div className="p-4 border-t border-dashed border-white/15 bg-black/20 space-y-3 shrink-0">
        {/* Collapsible Voucher / Discount Toggle */}
        {!isDiscountExpanded ? (
          <button
            type="button"
            onClick={() => setShowDiscount(true)}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-dashed border-white/25 text-xs font-medium text-white/80 hover:text-white hover:border-white/45 transition cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <TicketPercent className="h-3.5 w-3.5" />
              Diskon / Voucher
            </span>
            <Plus className="h-3.5 w-3.5" />
          </button>
        ) : (
          <div className="space-y-2 pb-1">
            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => {
                  if (!appliedVoucher && discountAmount === 0) setShowDiscount(false);
                }}
                className="font-semibold text-[#FBF7F4] flex items-center gap-1.5 cursor-pointer"
              >
                <TicketPercent className="h-3.5 w-3.5 text-white/85" />
                Diskon &amp; Promo
                {!appliedVoucher && discountAmount === 0 && (
                  <X className="h-3 w-3 text-white/55 ml-0.5" />
                )}
              </button>
              <div className="inline-flex rounded-md bg-white/[0.08] p-0.5 border border-white/15">
                <button
                  type="button"
                  onClick={() => setDiscountType("voucher")}
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold transition cursor-pointer ${
                    discountType === "voucher"
                      ? "bg-white text-[#4C0908]"
                      : "text-white/70 hover:text-white"
                  }`}
                >
                  Voucher
                </button>
                <button
                  type="button"
                  onClick={() => setDiscountType("manual")}
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold transition cursor-pointer ${
                    discountType === "manual"
                      ? "bg-white text-[#4C0908]"
                      : "text-white/70 hover:text-white"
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
                    placeholder="Kode voucher..."
                    style={{ backgroundColor: "rgba(255,255,255,0.09)", color: "#FFFFFF" }}
                    className="flex-1 text-xs uppercase px-3 py-1.5 rounded-lg placeholder:text-white/45 border border-white/15 focus:outline-none focus:ring-1 focus:ring-white/40 font-mono font-bold"
                  />
                  <button
                    type="button"
                    onClick={handleApplyVoucher}
                    className="px-3 py-1.5 rounded-lg bg-white text-[#4C0908] hover:bg-[#F5EDE8] font-display text-xs font-bold transition cursor-pointer"
                  >
                    Pakai
                  </button>
                </div>
                {voucherError && (
                  <p className="text-xs text-rose-300 font-semibold">
                    {voucherError}
                  </p>
                )}
                {appliedVoucher && (
                  <div className="flex items-center justify-between text-xs text-emerald-200 bg-emerald-500/20 px-2.5 py-1.5 rounded-lg border border-emerald-400/30">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Check className="h-3.5 w-3.5" />
                      {appliedVoucher.code}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedVoucher(null);
                        setVoucherCodeInput("");
                      }}
                      className="text-emerald-200/80 hover:text-white cursor-pointer"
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
                  style={{ backgroundColor: "rgba(255,255,255,0.09)", color: "#FFFFFF" }}
                  className="text-xs font-semibold border border-white/15 rounded-lg px-2 py-1.5"
                >
                  <option value="nominal" style={{ backgroundColor: "#240707", color: "#FFFFFF" }}>
                    Rp
                  </option>
                  <option
                    value="percentage"
                    style={{ backgroundColor: "#240707", color: "#FFFFFF" }}
                  >
                    %
                  </option>
                </select>
                <input
                  type="number"
                  min="0"
                  value={manualDiscountValue || ""}
                  onChange={(e) => setManualDiscountValue(Number(e.target.value))}
                  placeholder={manualDiscountType === "percentage" ? "10" : "5000"}
                  style={{ backgroundColor: "rgba(255,255,255,0.09)", color: "#FFFFFF" }}
                  className="flex-1 text-xs px-3 py-1.5 rounded-lg placeholder:text-white/45 border border-white/15 focus:outline-none focus:ring-1 focus:ring-white/40 tabular-nums"
                />
              </div>
            )}
          </div>
        )}

        {/* Calculations */}
        <div className="space-y-1.5 text-xs pt-2 border-t border-dashed border-white/15">
          {discountAmount > 0 && (
            <>
              <div className="flex justify-between text-white/65">
                <span>Subtotal</span>
                <span className="tabular-nums font-semibold text-white">
                  {formatRupiah(subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-emerald-300 font-semibold">
                <span>Diskon</span>
                <span className="tabular-nums">-{formatRupiah(discountAmount)}</span>
              </div>
            </>
          )}
          <div
            className={`flex justify-between items-baseline ${
              discountAmount > 0 ? "pt-2 border-t border-dashed border-white/20" : ""
            }`}
          >
            <span className="font-display font-bold text-xs tracking-wide uppercase text-white/85">
              Total Bayar
            </span>
            <span className="font-display font-bold text-2xl text-white tabular-nums">
              {formatRupiah(totalAmount)}
            </span>
          </div>
        </div>

        {/* Checkout Button */}
        <button
          type="button"
          disabled={cart.length === 0}
          onClick={handleOpenCheckout}
          className="w-full py-3 rounded-lg bg-white hover:bg-[#F5EDE8] disabled:opacity-40 disabled:cursor-not-allowed text-[#4C0908] font-display font-bold text-sm transition flex items-center justify-center gap-2 cursor-pointer"
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>Proses Bayar</span>
        </button>
      </div>
    </>
  );

  const renderMenuRow = (p: any) => {
    const baseName = normalizeProductName(p.name);
    const totalInCart = cart
      .filter((item) => normalizeProductName(item.product.name) === baseName)
      .reduce((sum, item) => sum + item.qty, 0);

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

    const isLowStockSingle =
      !hasVariantData &&
      !isAllVariantsOutOfStock &&
      p.maxProducible !== null &&
      p.maxProducible !== undefined &&
      p.maxProducible <= 5;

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
        className={`w-full flex items-center gap-3.5 py-3 px-2.5 -mx-2.5 rounded-lg text-left transition group ${
          isAllVariantsOutOfStock
            ? "opacity-45 cursor-not-allowed"
            : totalInCart > 0
            ? "bg-white/[0.11] cursor-pointer"
            : "hover:bg-white/[0.08] cursor-pointer"
        }`}
      >
        {/* Sharp Square Thumbnail */}
        {p.imageUrl ? (
          <img
            src={p.imageUrl}
            alt={p.displayName || p.name}
            className="h-12 w-12 sm:h-14 sm:w-14 rounded-lg object-cover shrink-0 border border-white/15 bg-black/20"
          />
        ) : (
          <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-lg shrink-0 border border-white/15 bg-white/[0.08] flex items-center justify-center text-[#FBF7F4]/55">
            <Coffee className="h-5 w-5" />
          </div>
        )}

        {/* Name + Optional Attention / Cart Pill */}
        <div className="flex flex-wrap items-center gap-2 min-w-0 sm:shrink-0">
          <span className="font-display font-semibold text-sm sm:text-base text-[#FBF7F4] leading-snug">
            {p.displayName || p.name}
          </span>
          {isAllVariantsOutOfStock && (
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-rose-500/25 text-rose-200 border border-rose-300/30 shrink-0">
              Habis
            </span>
          )}
          {!isAllVariantsOutOfStock && isPartialVariantsOutOfStock && (
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-200 border border-amber-300/30 tabular-nums shrink-0">
              {availableCount}/{activeVariants.length}
            </span>
          )}
          {!isAllVariantsOutOfStock && isLowStockSingle && (
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-200 border border-amber-300/30 tabular-nums shrink-0">
              Sisa {p.maxProducible}
            </span>
          )}
          {totalInCart > 0 && (
            <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-[#FBF8F4] text-[#5C110F] tabular-nums shrink-0">
              {totalInCart}x
            </span>
          )}
        </div>

        {/* Signature Dotted Leader Line */}
        <span className="hidden sm:block flex-1 border-b border-dotted border-white/30 mx-2 translate-y-[-2px]" />

        {/* Price */}
        <span className="font-display font-bold text-sm sm:text-base text-white tabular-nums shrink-0 ml-auto sm:ml-0">
          {priceDisplay}
        </span>
      </button>
    );
  };

  const groupedSections: { key: string; title: string; items: any[] }[] = (() => {
    if (selectedCategory !== "all") {
      const activeCat = categories.find((c) => c.id === selectedCategory);
      return [
        {
          key: selectedCategory,
          title: activeCat?.name || "Menu",
          items: displayProducts,
        },
      ];
    }

    const orderedCategories = [...categories].sort((a, b) => {
      const aAdd = /add\s*on/i.test(a.name) ? 1 : 0;
      const bAdd = /add\s*on/i.test(b.name) ? 1 : 0;
      return aAdd - bAdd;
    });

    const usedIds = new Set<string>();
    const sections: { key: string; title: string; items: any[] }[] = [];

    for (const cat of orderedCategories) {
      const items = displayProducts.filter(
        (p) => (p.categoryId === cat.id || p.category?.id === cat.id) && !usedIds.has(p.id)
      );
      if (items.length > 0) {
        items.forEach((p) => usedIds.add(p.id));
        sections.push({ key: cat.id, title: cat.name, items });
      }
    }

    const leftover = displayProducts.filter((p) => !usedIds.has(p.id));
    if (leftover.length > 0) {
      sections.push({ key: "other", title: "Lainnya", items: leftover });
    }

    return sections;
  })();

  return (
    <div
      className="-mx-4 -mt-6 -mb-20 px-4 pt-5 pb-36 sm:-mx-6 sm:px-6 md:-mx-8 md:-mt-7 md:-mb-8 md:px-7 md:pt-6 lg:pb-8 min-h-[calc(100vh-56px)] text-[#FBF7F4] space-y-5"
      style={{
        background:
          "radial-gradient(ellipse 90% 70% at 22% 12%, #5E1210 0%, #340908 48%, #210505 100%)",
      }}
    >
      {/* Slim Top Toolbar (Dark Oxblood) */}
      <div className="border-b border-white/15 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <Calendar className="h-4 w-4 text-[#FBF7F4]/75 shrink-0" />
          <select
            value={selectedEventId}
            onChange={(e) => handleSelectEvent(e.target.value)}
            style={{ backgroundColor: "rgba(255,255,255,0.08)", color: "#FBF7F4" }}
            className="text-xs font-semibold border border-white/20 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-white/30 cursor-pointer min-w-0 flex-1 sm:flex-none sm:max-w-xs"
          >
            <option value="" style={{ backgroundColor: "#2B0707", color: "#FBF7F4" }}>
              Tanpa Event (Booth Mandiri)
            </option>
            {events.map((ev) => (
              <option
                key={ev.id}
                value={ev.id}
                style={{ backgroundColor: "#2B0707", color: "#FBF7F4" }}
              >
                {ev.name} {ev.location ? `• ${ev.location}` : ""}{" "}
                {ev.status === "ongoing" ? "(Ongoing)" : ""}
              </option>
            ))}
          </select>
          {selectedEvent?.status === "ongoing" && (
            <span className="hidden xl:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 shrink-0">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Aktif
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Link
            href="/bazaar-orders"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/20 bg-white/[0.06] text-[#FBF7F4] hover:bg-white/[0.14] text-xs font-medium transition shrink-0"
            title="Lihat antrean dan status pesanan bazaar hari ini"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-[#FBF7F4]/85" />
            <span className="hidden sm:inline">Pesanan Bazaar</span>
            <span className="sm:hidden">Pesanan</span>
          </Link>

          <div className="relative flex-1 sm:w-56">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white/55" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari menu..."
              style={{ backgroundColor: "rgba(255,255,255,0.08)", color: "#FFFFFF" }}
              className="w-full text-xs pl-8 pr-3 py-1.5 rounded-lg placeholder:text-white/50 border border-white/20 focus:outline-none focus:ring-2 focus:ring-white/30"
            />
          </div>
        </div>
      </div>

      {/* Main Layout: Canva Editorial Menu List (Left) + Cream Receipt Paper (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8 items-start">
        {/* Left 2 Cols: Underline Category Tabs & Editorial Menu List */}
        <div className="lg:col-span-2 space-y-5">
          {/* Underline Category Tabs */}
          <div className="flex items-center gap-5 overflow-x-auto border-b border-white/15 scrollbar-none">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`pb-2.5 font-display text-xs shrink-0 transition cursor-pointer -mb-px border-b-2 ${
                selectedCategory === "all"
                  ? "border-[#FBF7F4] text-white font-semibold"
                  : "border-transparent text-white/55 hover:text-white/90 font-medium"
              }`}
            >
              Semua ({products.length})
            </button>
            {categories.map((c) => (
              <button
                type="button"
                key={c.id}
                onClick={() => setSelectedCategory(c.id)}
                className={`pb-2.5 font-display text-xs shrink-0 transition cursor-pointer -mb-px border-b-2 ${
                  selectedCategory === c.id
                    ? "border-[#FBF7F4] text-white font-semibold"
                    : "border-transparent text-white/55 hover:text-white/90 font-medium"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>

          {/* Editorial OUR MENU List */}
          {loading ? (
            <div className="p-12 text-center text-xs text-white/60">
              Memuat katalog menu...
            </div>
          ) : displayProducts.length === 0 ? (
            <div className="p-12 text-center text-xs text-white/65 rounded-xl border border-dashed border-white/20">
              Tidak ada produk yang cocok dengan pencarian.
            </div>
          ) : (
            <div className="space-y-7">
              {groupedSections.map((section) => (
                <section key={section.key}>
                  <div className="flex items-baseline justify-between border-b border-white/25 pb-1.5 mb-1">
                    <h2 className="font-display font-bold text-lg text-[#FBF7F4] tracking-tight">
                      {section.title}
                    </h2>
                    <span className="text-[11px] italic text-white/55 tabular-nums">
                      {section.items.length} menu
                    </span>
                  </div>
                  <div className="divide-y divide-white/[0.12]">
                    {section.items.map((p) => renderMenuRow(p))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>

        {/* Right 1 Col: Oxblood Frosted Receipt Panel (>= lg only) */}
        <div className="hidden lg:flex bg-[#1C0505]/75 backdrop-blur-md border border-white/15 text-[#FBF7F4] rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.45)] flex-col h-[calc(100vh-148px)] sticky top-20 overflow-hidden">
          {/* Receipt Header */}
          <div className="px-4 py-3.5 border-b border-dashed border-white/15 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <ShoppingCart className="h-4 w-4 text-[#FBF7F4]" />
              <h3 className="font-display font-bold text-sm tracking-wide uppercase text-[#FBF7F4]">
                Struk
              </h3>
              <span className="text-xs bg-white/15 text-white px-2 py-0.5 rounded-md font-bold tabular-nums">
                {totalCartItems}
              </span>
            </div>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="text-xs text-white/60 hover:text-white font-semibold cursor-pointer transition"
              >
                Kosongkan
              </button>
            )}
          </div>

          {renderCartBody()}
        </div>
      </div>

      {/* Mobile Floating Cart Summary Bar (< lg) — Oxblood Frosted Strip */}
      <div className="fixed bottom-20 left-3 right-3 z-30 lg:hidden">
        <div
          onClick={() => setIsMobileCartOpen(true)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") setIsMobileCartOpen(true);
          }}
          className="bg-[#1C0505]/85 backdrop-blur-md border border-white/15 text-[#FBF7F4] rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.45)] px-4 py-3 flex items-center justify-between gap-3 cursor-pointer active:scale-[0.99] transition"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative h-10 w-10 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
              <ShoppingCart className="h-5 w-5 text-white" />
              {totalCartItems > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-md bg-white text-[#4C0908] text-[11px] font-bold flex items-center justify-center tabular-nums">
                  {totalCartItems}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <div className="text-[11px] text-white/65 font-medium flex items-center gap-1">
                <span>{totalCartItems} item di struk</span>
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
            className="px-4 py-2.5 rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] font-display font-bold text-xs shrink-0 transition cursor-pointer"
          >
            Bayar / Lihat
          </button>
        </div>
      </div>

      {/* Mobile Bottom Sheet Cart Drawer (< lg) — Oxblood Frosted */}
      {isMobileCartOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden bg-black/65 backdrop-blur-xs flex items-end animate-in fade-in duration-200"
          onClick={() => setIsMobileCartOpen(false)}
        >
          <div
            className="bg-[#1C0505]/95 backdrop-blur-md border-t border-white/15 text-[#FBF7F4] w-full max-h-[86vh] rounded-t-xl flex flex-col overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.45)] animate-in slide-in-from-bottom-6 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drag Handle */}
            <div className="pt-2.5 pb-1 flex justify-center shrink-0">
              <div className="h-1 w-10 rounded-full bg-white/25" />
            </div>

            {/* Drawer Header */}
            <div className="px-4 pb-3 pt-1 border-b border-dashed border-white/15 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <ShoppingCart className="h-4 w-4 text-[#FBF7F4]" />
                <h3 className="font-display font-bold text-sm tracking-wide uppercase text-[#FBF7F4]">
                  Struk Pesanan
                </h3>
                <span className="text-xs bg-white/15 text-white px-2 py-0.5 rounded-md font-bold tabular-nums">
                  {totalCartItems}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {cart.length > 0 && (
                  <button
                    type="button"
                    onClick={clearCart}
                    className="text-xs text-white/60 hover:text-white font-semibold px-2 py-1 rounded-lg hover:bg-white/10 cursor-pointer transition"
                  >
                    Kosongkan
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsMobileCartOpen(false)}
                  className="p-1.5 rounded-full text-white/65 hover:text-white hover:bg-white/10 cursor-pointer"
                  aria-label="Tutup Struk"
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
          className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#181413]/70 backdrop-blur-xs text-[#1B1412] dark:text-[#F5EFE6] animate-in fade-in duration-200"
          onClick={() => setIsCheckoutOpen(false)}
        >
          <div
            className="bg-white dark:bg-[#191414] rounded-xl max-w-md md:max-w-2xl w-full shadow-2xl border border-black/[0.08] dark:border-white/[0.1] flex flex-col max-h-[92vh] overflow-hidden my-auto animate-in zoom-in-95 duration-200"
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
                  <div className="p-4 bg-[#340807] text-white rounded-lg shadow-sm">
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
                  <div className="space-y-1.5 p-3 rounded-lg bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.07] dark:border-white/[0.08]">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-[#1B1412] dark:text-[#F5EFE6] flex items-center gap-1.5">
                        <Store className="h-3.5 w-3.5 text-[#5C110F] dark:text-[#E89B98] shrink-0" />
                        <span>Lokasi Penjualan Bazaar</span>
                      </label>
                      {selectedEvent?.status === "ongoing" && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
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
                    <div className="p-3.5 rounded-lg bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.07] dark:border-white/[0.08] space-y-3">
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
                    <div className="p-4 bg-[#F7F5F2] dark:bg-[#221B1A] rounded-lg border border-black/[0.07] dark:border-white/[0.08] flex flex-col items-center text-center space-y-3">
                      <div className="flex flex-wrap items-center justify-between w-full gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-[#1B1412] dark:text-[#F5EFE6]">
                            QRIS Dua Carita Coffee
                          </span>
                          <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                            {!useStaticQris && totalAmount > 0 ? "Dinamis" : "Statis"}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          {!useStaticQris && totalAmount > 0 && (
                            <button
                              type="button"
                              onClick={() => setAutoCheckQris((v) => !v)}
                              className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border transition-colors cursor-pointer ${
                                autoCheckQris
                                  ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300"
                                  : "bg-transparent border-black/[0.12] dark:border-white/[0.16] text-[#786D68] dark:text-[#A89A90]"
                              }`}
                            >
                              {autoCheckQris ? "Auto-Cek: ON" : "Auto-Cek: OFF"}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setUseStaticQris((v) => !v)}
                            className="text-[11px] font-medium text-[#786D68] dark:text-[#A89A90] hover:text-[#5C110F] dark:hover:text-[#E89B98] underline underline-offset-2 cursor-pointer"
                          >
                            {useStaticQris ? "Pakai Dinamis" : "Pakai Statis"}
                          </button>
                        </div>
                      </div>

                      {!useStaticQris && autoCheckQris && qrisIntent?.status === "paid" && (
                        <div className="w-full px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center justify-center gap-1.5">
                          <CheckCircle2 className="h-4 w-4 shrink-0" />
                          Pembayaran {formatRupiah(qrisIntent.expectedAmount)} Diterima!
                        </div>
                      )}

                      {!useStaticQris && autoCheckQris && qrisIntent?.status === "pending" && (
                        <div className="w-full px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-200 text-[11px] font-medium flex items-center justify-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 shrink-0 animate-pulse" />
                          Menunggu pembayaran {formatRupiah(qrisIntent.expectedAmount)} (auto-cek tiap 3 dtk)
                        </div>
                      )}

                      {!useStaticQris && autoCheckQris && qrisIntent?.status === "expired" && (
                        <div className="w-full px-3 py-1.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-[11px] font-medium">
                          Kode unik kedaluwarsa. Matikan lalu nyalakan lagi Auto-Cek untuk kode baru.
                        </div>
                      )}

                      {!useStaticQris && autoCheckQris && qrisIntentError && (
                        <div className="w-full px-3 py-1.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-[11px]">
                          {qrisIntentError}
                        </div>
                      )}

                      <div className="w-full max-w-[240px] bg-white p-3 rounded-lg border border-black/[0.08] shadow-xs flex flex-col items-center">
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
                              alt={`QRIS Dinamis ${formatRupiah(effectiveQrisAmount)}`}
                              className={`w-full h-auto max-h-[210px] object-contain rounded-lg mx-auto ${
                                qrisIntentLoading ? "opacity-60" : ""
                              }`}
                            />
                            <div className="mt-1.5 px-2.5 py-1 rounded-md bg-[#5C110F]/10 text-[#5C110F] text-xs font-bold tabular-nums">
                              {formatRupiah(effectiveQrisAmount)}
                            </div>
                            {autoCheckQris && qrisIntent && (
                              <div className="mt-1 text-[10px] text-[#786D68]">
                                (Dasar {formatRupiah(totalAmount)} + kode unik {qrisIntent.uniqueCode})
                              </div>
                            )}
                          </>
                        ) : (
                          <img
                            src="/qris-duacarita.png"
                            alt="QRIS Statis Dua Carita Coffee"
                            className="w-full h-auto max-h-[270px] object-contain rounded-lg mx-auto"
                          />
                        )}
                      </div>

                      <p className="text-xs text-[#786D68] dark:text-[#A89A90] leading-relaxed">
                        {!useStaticQris && totalAmount > 0
                          ? autoCheckQris && qrisIntent
                            ? "Minta pelanggan bayar sesuai nominal unik di atas. Status akan terkonfirmasi otomatis saat notifikasi GoPay masuk."
                            : "Nominal sudah terkunci otomatis di QRIS. Pastikan notifikasi pembayaran masuk sebelum konfirmasi."
                          : "Scan QRIS statis di atas lalu pastikan notifikasi pembayaran masuk sebelum konfirmasi."}
                      </p>

                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const isDynamic = !useStaticQris && totalAmount > 0 && Boolean(dynamicQrisDataUrl);
                            if (!isDynamic) {
                              const link = document.createElement("a");
                              link.href = "/qris-duacarita.png";
                              link.download = "QRIS-Dua-Carita-Coffee-Statis.png";
                              document.body.appendChild(link);
                              link.click();
                              link.remove();
                              return;
                            }

                            // Render kartu QRIS dinamis rapi (nama merchant + NMID + QR + nominal) ke PNG
                            const qrImg = new Image();
                            qrImg.src = dynamicQrisDataUrl;
                            await new Promise<void>((resolve, reject) => {
                              qrImg.onload = () => resolve();
                              qrImg.onerror = () => reject(new Error("Gagal memuat gambar QRIS"));
                            });

                            const w = 640;
                            const h = 820;
                            const canvas = document.createElement("canvas");
                            canvas.width = w;
                            canvas.height = h;
                            const ctx = canvas.getContext("2d");
                            if (!ctx) {
                              throw new Error("Canvas tidak tersedia di browser ini.");
                            }

                            ctx.fillStyle = "#FFFFFF";
                            ctx.fillRect(0, 0, w, h);

                            ctx.fillStyle = "#1B1412";
                            ctx.textAlign = "center";
                            ctx.font = "bold 30px sans-serif";
                            ctx.fillText("DUA CARITA COFFEE", w / 2, 74);

                            ctx.fillStyle = "#786D68";
                            ctx.font = "500 20px sans-serif";
                            ctx.fillText("NMID: ID1026488912175", w / 2, 110);

                            ctx.drawImage(qrImg, 70, 145, 500, 500);

                            const amountLabel = formatRupiah(effectiveQrisAmount);
                            ctx.font = "bold 34px sans-serif";
                            const pillW = Math.min(w - 80, Math.max(300, Math.ceil(ctx.measureText(amountLabel).width) + 64));
                            const pillH = 72;
                            const pillX = (w - pillW) / 2;
                            const pillY = 675;
                            const r = 14;

                            // Manual rounded rect path for older mobile/tablet WebView compatibility
                            ctx.fillStyle = "#5C110F";
                            ctx.beginPath();
                            ctx.moveTo(pillX + r, pillY);
                            ctx.lineTo(pillX + pillW - r, pillY);
                            ctx.quadraticCurveTo(pillX + pillW, pillY, pillX + pillW, pillY + r);
                            ctx.lineTo(pillX + pillW, pillY + pillH - r);
                            ctx.quadraticCurveTo(pillX + pillW, pillY + pillH, pillX + pillW - r, pillY + pillH);
                            ctx.lineTo(pillX + r, pillY + pillH);
                            ctx.quadraticCurveTo(pillX, pillY + pillH, pillX, pillY + pillH - r);
                            ctx.lineTo(pillX, pillY + r);
                            ctx.quadraticCurveTo(pillX, pillY, pillX + r, pillY);
                            ctx.closePath();
                            ctx.fill();

                            ctx.fillStyle = "#FFFFFF";
                            ctx.fillText(amountLabel, w / 2, 723, pillW - 24);

                            ctx.fillStyle = "#786D68";
                            ctx.font = "400 18px sans-serif";
                            ctx.fillText("QRIS Dinamis — Nominal Terkunci", w / 2, 785);

                            const link = document.createElement("a");
                            link.href = canvas.toDataURL("image/png");
                            link.download = `QRIS-Dua-Carita-${Math.round(effectiveQrisAmount)}.png`;
                            document.body.appendChild(link);
                            link.click();
                            link.remove();
                          } catch (err) {
                            console.error("Gagal mengunduh QRIS:", err);
                            window.alert("Gagal mengunduh gambar QRIS. Silakan coba lagi.");
                          }
                        }}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-black/[0.12] dark:border-white/[0.16] bg-white dark:bg-[#191414] text-[#1B1412] dark:text-[#F5EFE6] hover:bg-[#5C110F]/10 dark:hover:bg-[#5C110F]/30 hover:border-[#5C110F]/40 transition-colors cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Unduh QRIS ({!useStaticQris && totalAmount > 0 ? "Dinamis" : "Statis"})
                      </button>
                    </div>
                  )}

                  {/* Transfer Panel */}
                  {paymentMethod === "transfer" && (
                    <div className="p-4 bg-[#F7F5F2] dark:bg-[#221B1A] rounded-lg border border-black/[0.07] dark:border-white/[0.08] space-y-3 text-xs">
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
