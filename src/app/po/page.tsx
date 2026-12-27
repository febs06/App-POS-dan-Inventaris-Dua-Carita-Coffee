"use client";

import { useEffect, useState } from "react";
import { formatRupiah, formatDateTime, formatDate } from "@/lib/format";
import {
  Clock,
  PlusCircle,
  Search,
  Filter,
  Printer,
  Ban,
  CheckCircle,
  ChevronDown,
  X,
  Trash2,
  MapPin,
} from "lucide-react";
import ReceiptModal from "@/components/ReceiptModal";
import VoidModal from "@/components/VoidModal";
import DeleteOrderModal from "@/components/DeleteOrderModal";

const DARK_OPTION_STYLE = { backgroundColor: "#2B0707", color: "#FBF7F4" };

function getOxbloodStatusBadge(status: string) {
  switch (status?.toLowerCase()) {
    case "selesai":
      return { label: "Selesai", cls: "bg-emerald-500/20 text-emerald-200 border-emerald-400/30" };
    case "siap diambil":
      return { label: "Siap Diambil", cls: "bg-sky-500/20 text-sky-200 border-sky-400/30" };
    case "diproses":
      return { label: "Diproses", cls: "bg-amber-500/20 text-amber-200 border-amber-400/30" };
    case "dibatalkan":
      return { label: "Dibatalkan", cls: "bg-rose-500/20 text-rose-200 border-rose-400/30" };
    default:
      return { label: "Menunggu", cls: "bg-white/10 text-white/85 border-white/20" };
  }
}

function getOxbloodPaymentBadge(paymentStatus: string) {
  switch (paymentStatus?.toLowerCase()) {
    case "lunas":
      return { label: "Lunas", cls: "bg-emerald-500/20 text-emerald-200 border-emerald-400/30" };
    case "dp":
      return { label: "DP", cls: "bg-amber-500/20 text-amber-200 border-amber-400/30" };
    default:
      return { label: "Belum Bayar", cls: "bg-rose-500/20 text-rose-200 border-rose-400/30" };
  }
}


export default function PoManagementPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Modals & Expandable Rows
  const [isNewPoOpen, setIsNewPoOpen] = useState(false);
  const [selectedReceiptOrder, setSelectedReceiptOrder] = useState<any>(null);
  const [voidTargetOrder, setVoidTargetOrder] = useState<any>(null);
  const [payTargetOrder, setPayTargetOrder] = useState<any>(null);
  const [deleteTargetOrder, setDeleteTargetOrder] = useState<any>(null);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  // New PO Form state
  const [poCustomerType, setPoCustomerType] = useState<"existing" | "new">("existing");
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [newCustName, setNewCustName] = useState("");
  const [newCustPhone, setNewCustPhone] = useState("");
  const [newCustNotes, setNewCustNotes] = useState("");
  const [pickupMethod, setPickupMethod] = useState("ambil di event");
  const [pickupDate, setPickupDate] = useState("");
  const [pickupEventId, setPickupEventId] = useState("");
  const [poItems, setPoItems] = useState<
    { productId: string; variantId: string; qty: number; notes: string; price: number }[]
  >([]);
  const [poDiscount, setPoDiscount] = useState(0);
  const [initialPaymentType, setInitialPaymentType] = useState<"none" | "dp" | "lunas">("dp");
  const [dpAmount, setDpAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("transfer");
  const [submittingPo, setSubmittingPo] = useState(false);

  // Pay Settlement state
  const [settleAmount, setSettleAmount] = useState(0);
  const [settleMethod, setSettleMethod] = useState("transfer");
  const [submittingSettle, setSubmittingSettle] = useState(false);

  useEffect(() => {
    loadData();
  }, [statusFilter, paymentFilter]);

  const loadData = async () => {
    setLoading(true);
    try {
      let url = "/api/orders?orderSource=PO&sort=desc";
      if (statusFilter !== "all") url += `&status=${statusFilter}`;
      if (paymentFilter !== "all") url += `&paymentStatus=${paymentFilter}`;

      const [ordRes, custRes, prodRes, evRes] = await Promise.all([
        fetch(url),
        fetch("/api/customers"),
        fetch("/api/products?activeOnly=true"),
        fetch("/api/events"),
      ]);

      const [ords, custs, prods, evs] = await Promise.all([
        ordRes.json(),
        custRes.json(),
        prodRes.json(),
        evRes.json(),
      ]);

      if (Array.isArray(ords)) setOrders(ords);
      if (Array.isArray(custs)) setCustomers(custs);
      if (Array.isArray(prods)) setProducts(prods);
      if (Array.isArray(evs)) {
        setEvents(evs);
        const ongoing = evs.find((e: any) => e.status === "ongoing");
        if (ongoing) setPickupEventId(ongoing.id);
      }
    } catch (err) {
      console.error("Failed to load PO data:", err);
    } finally {
      setLoading(false);
    }
  };

  // Add Item to New PO
  const handleAddItem = () => {
    if (products.length === 0) return;
    const first = products[0];
    const activeVars = (first.variants || []).filter((v: any) => v.isActive);
    const firstVar = activeVars[0];
    setPoItems((prev) => [
      ...prev,
      {
        productId: first.id,
        variantId: firstVar?.id || "",
        qty: 1,
        notes: "",
        price: firstVar ? firstVar.price : first.price,
      },
    ]);
  };

  const handleUpdateItem = (index: number, field: string, value: any) => {
    setPoItems((prev) =>
      prev.map((it, idx) => {
        if (idx !== index) return it;
        if (field === "productId") {
          const prod = products.find((p) => p.id === value);
          const activeVars = (prod?.variants || []).filter((v: any) => v.isActive);
          const firstVar = activeVars[0];
          return {
            ...it,
            productId: value,
            variantId: firstVar?.id || "",
            price: firstVar ? firstVar.price : prod?.price || 0,
          };
        }
        if (field === "variantId") {
          const prod = products.find((p) => p.id === it.productId);
          const variant = (prod?.variants || []).find((v: any) => v.id === value);
          return {
            ...it,
            variantId: value,
            price: variant ? variant.price : prod?.price || 0,
          };
        }
        if (field === "qty") {
          return {
            ...it,
            qty: Math.max(1, parseInt(String(value), 10) || 1),
          };
        }
        return { ...it, [field]: value };
      })
    );
  };

  const handleRemoveItem = (index: number) => {
    setPoItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Subtotal New PO
  const poSubtotal = poItems.reduce((sum, item) => sum + item.price * item.qty, 0);
  const poTotal = Math.max(0, poSubtotal - Number(poDiscount || 0));

  // Submit New PO
  const handleCreatePo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (poItems.length === 0) {
      alert("Pilih minimal 1 item produk untuk PO");
      return;
    }

    // Peringatan (bukan blokir) jika stok gudang kurang untuk Pre-Order (PO)
    const shortageItems: string[] = [];
    for (const it of poItems) {
      const prod = products.find((p) => p.id === it.productId);
      if (prod) {
        const selectedVar = (prod.variants || []).find((v: any) => v.id === it.variantId);
        if (selectedVar) {
          const maxCap =
            selectedVar.maxProducible !== null && selectedVar.maxProducible !== undefined
              ? selectedVar.maxProducible
              : null;
          if (selectedVar.isAvailableByIngredients === false || (maxCap !== null && maxCap < it.qty)) {
            shortageItems.push(
              `• ${prod.name} (${selectedVar.packaging} ${selectedVar.size}) x${it.qty}${
                maxCap !== null ? ` — sisa stok cukup ${Math.max(0, maxCap)} porsi` : ""
              }`
            );
          }
        } else if (prod.isAvailableByIngredients === false) {
          shortageItems.push(`• ${prod.name} x${it.qty}`);
        }
      }
    }

    if (shortageItems.length > 0) {
      const confirmed = window.confirm(
        `Stok bahan baku di gudang saat ini belum mencukupi untuk:\n${shortageItems.join(
          "\n"
        )}\n\nTetap simpan sebagai Pre-Order (PO)?`
      );
      if (!confirmed) return;
    }

    setSubmittingPo(true);
    try {
      let finalCustId = selectedCustomerId;

      // Jika customer baru, buat customer dulu
      if (poCustomerType === "new") {
        if (!newCustName.trim() || !newCustPhone.trim()) {
          alert("Nama dan No WhatsApp pelanggan wajib diisi");
          setSubmittingPo(false);
          return;
        }

        const custRes = await fetch("/api/customers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: newCustName,
            phoneNumber: newCustPhone,
            notes: newCustNotes,
          }),
        });
        const createdCust = await custRes.json();
        if (!custRes.ok) throw new Error(createdCust.error || "Gagal membuat data customer");
        finalCustId = createdCust.id;
      }

      if (!finalCustId) {
        alert("Pilih customer untuk pesanan PO");
        setSubmittingPo(false);
        return;
      }

      // Tentukan payment payload
      let paymentPayload = null;
      if (initialPaymentType === "dp" && dpAmount > 0) {
        paymentPayload = {
          method: paymentMethod,
          amount: Number(dpAmount),
          isDownPayment: true,
        };
      } else if (initialPaymentType === "lunas") {
        paymentPayload = {
          method: paymentMethod,
          amount: poTotal,
          isDownPayment: false,
        };
      }

      let cashierName = "Admin PO";
      try {
        const saved =
          sessionStorage.getItem("active_cashier") || localStorage.getItem("active_cashier");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed.name) cashierName = parsed.name;
        }
      } catch (e) {}

      const payload = {
        orderSource: "PO",
        customerId: finalCustId,
        cashierName,
        eventId: pickupMethod === "ambil di event" ? pickupEventId || null : null,
        pickupMethod,
        pickupDate: pickupDate ? new Date(pickupDate) : null,
        items: poItems.map((it) => ({
          productId: it.productId,
          variantId: it.variantId || null,
          qty: it.qty,
          price: it.price,
          notes: it.notes || null,
        })),
        discountAmount: Number(poDiscount || 0),
        payment: paymentPayload,
      };

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Gagal membuat order PO");
      }

      const createdOrder = await res.json();
      setIsNewPoOpen(false);
      // Reset form
      setPoItems([]);
      setNewCustName("");
      setNewCustPhone("");
      setNewCustNotes("");
      setPoDiscount(0);
      setDpAmount(0);
      // Reload orders
      loadData();
      // Buka receipt/invoice modal
      setSelectedReceiptOrder(createdOrder);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmittingPo(false);
    }
  };

  // Update Status Order PO
  const handleUpdateStatus = async (orderId: string, newStatus: string) => {
    try {
      const res = await fetch("/api/orders", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: orderId, status: newStatus }),
      });
      if (res.ok) {
        loadData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Submit Pelunasan DP
  const handleSettlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTargetOrder || settleAmount <= 0) return;

    setSubmittingSettle(true);
    try {
      const res = await fetch(`/api/orders/${payTargetOrder.id}/pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          method: settleMethod,
          amount: settleAmount,
          isDownPayment: false,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Gagal mencatat pelunasan");
      }

      setPayTargetOrder(null);
      loadData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmittingSettle(false);
    }
  };

  // Filter Search
  const filteredOrders = orders.filter((o) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const matchNumber = o.orderNumber?.toLowerCase().includes(q);
    const matchCust = o.customer?.name?.toLowerCase().includes(q);
    const matchPhone = o.customer?.phoneNumber?.includes(q);
    return matchNumber || matchCust || matchPhone;
  });

  // KPI Summary (excluding voided orders)
  const nonVoidedOrders = orders.filter((o) => !o.isVoided);
  const totalCount = nonVoidedOrders.length;
  const activeCount = nonVoidedOrders.filter(
    (o) => o.status !== "selesai" && o.status !== "dibatalkan"
  ).length;
  const unpaidCount = nonVoidedOrders.filter((o) => (o.remainingAmount || 0) > 0).length;
  const totalRevenue = nonVoidedOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);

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
        <h1 className="font-bold text-lg sm:text-xl text-[#FBF7F4] tracking-tight">
          Pre-Order (PO)
        </h1>

        <button
          type="button"
          onClick={() => {
            if (poItems.length === 0) handleAddItem();
            setIsNewPoOpen(true);
          }}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-[#F5EDE8] active:scale-95 text-[#4C0908] font-bold text-xs transition cursor-pointer whitespace-nowrap w-full sm:w-auto"
        >
          <PlusCircle className="h-3.5 w-3.5" />
          <span>Input PO Baru</span>
        </button>
      </div>

      {/* Unified Hairline Stat Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-3 py-3 border-b border-white/15 sm:divide-x sm:divide-white/10">
        <div className="min-w-0">
          <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider">
            Total PO
          </div>
          <div className="text-sm sm:text-base font-bold text-[#FBF7F4] mt-0.5 tabular-nums truncate">
            {totalCount} <span className="text-xs font-normal text-white/55">order</span>
          </div>
        </div>

        <div className="min-w-0 sm:pl-4">
          <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider">
            Aktif
          </div>
          <div className="text-sm sm:text-base font-bold text-amber-300 mt-0.5 tabular-nums truncate">
            {activeCount}
          </div>
        </div>

        <div className="min-w-0 sm:pl-4">
          <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider">
            Belum Lunas
          </div>
          <div className="text-sm sm:text-base font-bold text-[#F5C6C0] mt-0.5 tabular-nums truncate">
            {unpaidCount}
          </div>
        </div>

        <div className="min-w-0 sm:pl-4">
          <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider">
            Omzet PO
          </div>
          <div className="text-sm sm:text-base font-bold text-[#FFFFFF] mt-0.5 tabular-nums truncate">
            {formatRupiah(totalRevenue)}
          </div>
        </div>
      </div>

      {/* Slim Filter & Search Row */}
      <div className="flex flex-col md:flex-row gap-2.5 md:items-center justify-between">
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <div className="flex items-center gap-1.5 text-xs text-white/65">
            <Filter className="h-3.5 w-3.5 shrink-0" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs font-semibold bg-white/[0.08] text-[#FBF7F4] border border-white/20 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-white/25 cursor-pointer"
            >
              <option value="all" style={DARK_OPTION_STYLE}>Semua Status</option>
              <option value="pending" style={DARK_OPTION_STYLE}>Menunggu (Pending)</option>
              <option value="diproses" style={DARK_OPTION_STYLE}>Diproses</option>
              <option value="siap diambil" style={DARK_OPTION_STYLE}>Siap Diambil</option>
              <option value="selesai" style={DARK_OPTION_STYLE}>Selesai</option>
              <option value="dibatalkan" style={DARK_OPTION_STYLE}>Dibatalkan</option>
            </select>
          </div>

          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="text-xs font-semibold bg-white/[0.08] text-[#FBF7F4] border border-white/20 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-white/25 cursor-pointer"
          >
            <option value="all" style={DARK_OPTION_STYLE}>Semua Pembayaran</option>
            <option value="lunas" style={DARK_OPTION_STYLE}>Lunas</option>
            <option value="dp" style={DARK_OPTION_STYLE}>Bayar DP</option>
            <option value="belum_bayar" style={DARK_OPTION_STYLE}>Belum Bayar</option>
          </select>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-white/45" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari no. order / nama / no WA..."
            className="w-full text-xs pl-9 pr-3 py-2 rounded-lg bg-white/[0.06] text-[#FBF7F4] placeholder:text-white/45 border border-white/15 focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/35"
          />
        </div>
      </div>

      {/* Compact Per-Row Orders List */}
      {loading ? (
        <div className="py-12 text-center text-xs text-white/65">Memuat data pesanan PO...</div>
      ) : filteredOrders.length === 0 ? (
        <div className="py-12 px-4 text-center text-xs text-white/65 bg-[#1C0505]/50 rounded-xl border border-dashed border-white/20">
          Tidak ada order Pre-Order yang sesuai dengan filter.
        </div>
      ) : (
        <div className="bg-[#1C0505]/65 backdrop-blur-sm border border-white/15 rounded-xl divide-y divide-white/10 overflow-hidden">
          {filteredOrders.map((order) => {
            const statusBadge = getOxbloodStatusBadge(order.status);
            const paymentBadge = getOxbloodPaymentBadge(order.paymentStatus);
            const isVoided = order.isVoided;
            const isExpanded = expandedOrderId === order.id;
            const phone = order.customer?.phoneNumber?.trim();
            const custName = order.customer?.name || "Pelanggan";
            const itemCount =
              order.items?.reduce((sum: number, it: any) => sum + (it.qty || 0), 0) || 0;

            return (
              <div
                key={order.id}
                className={`transition ${
                  isVoided
                    ? "bg-rose-950/30 opacity-75"
                    : "hover:bg-white/[0.02]"
                }`}
              >
                {/* Compact Row: 1-line md+, 2-line mobile */}
                <div className="px-4 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-2 md:gap-4">
                  {/* Top/Left */}
                  <div className="flex items-start justify-between gap-2 md:block min-w-0 flex-1">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono font-bold text-xs text-[#FBF7F4] tabular-nums whitespace-nowrap">
                          {order.orderNumber}
                        </span>
                        <span className="text-xs font-medium text-[#FBF7F4]/90 truncate">
                          {custName}
                          {phone ? (
                            <span className="hidden md:inline text-white/55 font-normal">
                              {" "}({phone})
                            </span>
                          ) : null}
                        </span>
                      </div>
                      <div className="hidden md:flex items-center gap-1.5 text-[11px] text-white/55 mt-0.5 truncate">
                        <span className="capitalize">{order.pickupMethod || "COD"}</span>
                        {order.pickupDate && (
                          <>
                            <span className="text-white/30">&bull;</span>
                            <span className="text-[#F5C6C0]">{formatDate(order.pickupDate)}</span>
                          </>
                        )}
                        {order.event && (
                          <>
                            <span className="text-white/30">&bull;</span>
                            <span className="inline-flex items-center gap-1 text-emerald-300 truncate">
                              <MapPin className="h-3 w-3 shrink-0" />
                              <span className="truncate">{order.event.name}</span>
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Mobile badges */}
                    <div className="md:hidden flex items-center gap-1 shrink-0">
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md border whitespace-nowrap w-[66px] text-center ${statusBadge.cls}`}
                      >
                        {statusBadge.label}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md border whitespace-nowrap w-[78px] text-center ${paymentBadge.cls}`}
                      >
                        {paymentBadge.label}
                      </span>
                    </div>
                  </div>

                  {/* Desktop Middle */}
                  <div className="hidden md:flex items-center gap-2 shrink-0">
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border whitespace-nowrap w-[84px] text-center ${statusBadge.cls}`}
                    >
                      {statusBadge.label}
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border whitespace-nowrap w-[90px] text-center ${paymentBadge.cls}`}
                    >
                      {paymentBadge.label}
                    </span>
                    <span className="text-[11px] text-white/60 tabular-nums whitespace-nowrap w-14 text-right">
                      {itemCount} item
                    </span>
                  </div>

                  {/* Bottom (mobile) / Right (desktop) */}
                  <div className="flex items-center justify-between md:justify-end gap-2 shrink-0">
                    <div className="md:w-[104px] md:text-right">
                      <span className="text-sm md:text-[15px] font-bold text-[#FFFFFF] tabular-nums whitespace-nowrap">
                        {formatRupiah(order.totalAmount)}
                      </span>
                      {order.remainingAmount > 0 && (
                        <span className="ml-2 md:ml-0 md:block text-[10px] text-[#F5C6C0] font-semibold tabular-nums whitespace-nowrap">
                          Sisa: {formatRupiah(order.remainingAmount)}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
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
                        onClick={() => setSelectedReceiptOrder(order)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] text-white/90 font-semibold text-xs transition cursor-pointer whitespace-nowrap"
                        title="Invoice / Cetak Struk / WA"
                      >
                        <Printer className="h-3.5 w-3.5 text-white/75" />
                        <span className="hidden sm:inline">Invoice</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expandable Detail Panel */}
                {isExpanded && (
                  <div className="bg-black/25 border-t border-white/10 px-4 py-3 space-y-3">
                    {/* Meta */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-white/65">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="h-3 w-3 shrink-0" />
                        {formatDateTime(order.createdAt)}
                      </span>
                      <span>
                        Pelanggan:{" "}
                        <strong className="text-[#FBF7F4]">{custName}</strong>
                        {phone ? ` (${phone})` : ""}
                      </span>
                      <span>
                        Ambil:{" "}
                        <strong className="text-[#FBF7F4] capitalize">
                          {order.pickupMethod || "COD"}
                        </strong>
                      </span>
                      {order.pickupDate && (
                        <span className="text-[#F5C6C0] font-semibold">
                          Jadwal: {formatDate(order.pickupDate)}
                        </span>
                      )}
                      {order.event && (
                        <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
                          <MapPin className="h-3 w-3 shrink-0" />
                          {order.event.name}
                        </span>
                      )}
                    </div>

                    {/* Void reason */}
                    {isVoided && order.voidReason && (
                      <div className="text-xs text-rose-200 italic bg-rose-500/15 px-3 py-2 rounded-lg border border-rose-400/25">
                        Alasan Dibatalkan: {order.voidReason}
                      </div>
                    )}

                    {/* Items list */}
                    <div className="space-y-1.5 pt-2 border-t border-white/10">
                      {!order.items || order.items.length === 0 ? (
                        <div className="text-xs italic text-white/50">
                          Belum ada rincian item
                        </div>
                      ) : (
                        order.items.map((it: any, i: number) => (
                          <div
                            key={it.id || i}
                            className="text-xs flex items-start justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <span className="font-bold text-[#FBF7F4] tabular-nums">
                                {it.qty}x{" "}
                              </span>
                              <span className="text-[#FBF7F4]/90">{it.product?.name}</span>
                              {it.notes && (
                                <div className="text-[10px] text-[#F5C6C0] italic mt-0.5">
                                  Catatan: {it.notes}
                                </div>
                              )}
                            </div>
                            <span className="text-white/70 tabular-nums text-[11px] shrink-0">
                              {formatRupiah(it.price * it.qty)}
                            </span>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Payment summary + Actions */}
                    <div className="pt-2.5 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="text-[11px] text-white/65 tabular-nums">
                        Terbayar:{" "}
                        <strong className="text-[#FBF7F4]">
                          {formatRupiah(order.paidAmount)}
                        </strong>
                        {order.remainingAmount > 0 && (
                          <span className="ml-2 text-[#F5C6C0] font-semibold">
                            Sisa: {formatRupiah(order.remainingAmount)}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {!isVoided && order.status !== "selesai" && (
                          <>
                            <select
                              value={order.status}
                              onChange={(e) => handleUpdateStatus(order.id, e.target.value)}
                              className="text-[11px] font-semibold bg-white/[0.08] hover:bg-white/[0.15] text-[#FBF7F4] border border-white/20 rounded-lg px-2.5 py-1.5 focus:outline-none cursor-pointer"
                            >
                              <option value="pending" style={DARK_OPTION_STYLE}>Menunggu</option>
                              <option value="diproses" style={DARK_OPTION_STYLE}>Diproses</option>
                              <option value="siap diambil" style={DARK_OPTION_STYLE}>Siap Diambil</option>
                              <option value="selesai" style={DARK_OPTION_STYLE}>Selesai</option>
                            </select>

                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(order.id, "selesai")}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-bold rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] transition cursor-pointer whitespace-nowrap"
                              title="Tandai pesanan selesai"
                            >
                              <CheckCircle className="h-3.5 w-3.5" />
                              <span>Selesai</span>
                            </button>
                          </>
                        )}

                        {!isVoided && order.remainingAmount > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setPayTargetOrder(order);
                              setSettleAmount(order.remainingAmount);
                            }}
                            className="px-3 py-1.5 text-[11px] font-bold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition cursor-pointer whitespace-nowrap"
                          >
                            Pelunasan
                          </button>
                        )}

                        {!isVoided && order.status !== "selesai" && (
                          <button
                            type="button"
                            onClick={() => setVoidTargetOrder(order)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg bg-white/[0.08] hover:bg-rose-500/20 text-white/80 hover:text-rose-200 border border-white/15 transition cursor-pointer whitespace-nowrap"
                            title="Batalkan Order"
                          >
                            <Ban className="h-3.5 w-3.5" />
                            <span>Batalkan</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setDeleteTargetOrder(order)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg bg-white/[0.08] hover:bg-rose-500/20 text-white/80 hover:text-rose-200 border border-white/15 transition cursor-pointer whitespace-nowrap"
                          title="Hapus Order PO Permanen"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Hapus</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Input Order PO Baru (Oxblood #3f0e0b with sticky header & footer) */}
      {isNewPoOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-[#3f0e0b] text-[#FBF7F4] rounded-xl max-w-2xl w-full shadow-[0_30px_80px_rgba(0,0,0,0.6)] border border-white/15 max-h-[90vh] flex flex-col overflow-hidden">
            {/* Sticky Header */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/15 bg-black/20 shrink-0">
              <h3 className="font-bold text-base text-[#FBF7F4]">
                Input Order Pre-Order (PO) Baru
              </h3>
              <button
                type="button"
                onClick={() => setIsNewPoOpen(false)}
                className="p-1.5 rounded-lg text-white/65 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePo} className="flex flex-col flex-1 min-h-0">
              {/* Scrollable Body */}
              <div className="p-5 overflow-y-auto flex-1 space-y-4">
                {/* Customer Selection */}
                <div className="space-y-2.5 p-4 bg-black/20 rounded-xl border border-white/15">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <label className="text-xs font-bold text-[#FBF7F4]">
                      Pelanggan (Customer)
                    </label>
                    <div className="grid grid-cols-2 sm:flex items-center gap-1 p-0.5 bg-white/[0.06] border border-white/15 rounded-lg text-[11px] w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={() => setPoCustomerType("existing")}
                        className={`px-2.5 py-1 rounded-md font-semibold transition whitespace-nowrap cursor-pointer ${
                          poCustomerType === "existing"
                            ? "bg-white text-[#4C0908] font-bold"
                            : "text-white/70 hover:text-white"
                        }`}
                      >
                        <span className="sm:hidden">Kontak</span>
                        <span className="hidden sm:inline">Pilih dari Kontak</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPoCustomerType("new")}
                        className={`px-2.5 py-1 rounded-md font-semibold transition whitespace-nowrap cursor-pointer ${
                          poCustomerType === "new"
                            ? "bg-white text-[#4C0908] font-bold"
                            : "text-white/70 hover:text-white"
                        }`}
                      >
                        <span className="sm:hidden">+ Baru</span>
                        <span className="hidden sm:inline">+ Tambah Baru</span>
                      </button>
                    </div>
                  </div>

                  {poCustomerType === "existing" ? (
                    <select
                      value={selectedCustomerId}
                      onChange={(e) => setSelectedCustomerId(e.target.value)}
                      className="w-full text-xs font-medium bg-white/[0.08] text-[#FBF7F4] border border-white/15 rounded-lg p-2.5 focus:ring-2 focus:ring-white/25 focus:border-white/35 focus:outline-none"
                      required
                    >
                      <option value="" style={DARK_OPTION_STYLE}>
                        -- Pilih Customer Terdaftar --
                      </option>
                      {customers.map((c) => (
                        <option key={c.id} value={c.id} style={DARK_OPTION_STYLE}>
                          {c.name} {c.phoneNumber?.trim() ? `(${c.phoneNumber})` : ""}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        required
                        value={newCustName}
                        onChange={(e) => setNewCustName(e.target.value)}
                        placeholder="Nama Pelanggan *"
                        className="text-xs p-2.5 bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 border border-white/15 rounded-lg focus:ring-2 focus:ring-white/25 focus:border-white/35 focus:outline-none"
                      />
                      <input
                        type="text"
                        required
                        value={newCustPhone}
                        onChange={(e) => setNewCustPhone(e.target.value)}
                        placeholder="No. WhatsApp (08xxx) *"
                        className="text-xs p-2.5 bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 border border-white/15 rounded-lg focus:ring-2 focus:ring-white/25 focus:border-white/35 focus:outline-none"
                      />
                      <input
                        type="text"
                        value={newCustNotes}
                        onChange={(e) => setNewCustNotes(e.target.value)}
                        placeholder="Catatan preferensi (opsional)"
                        className="text-xs p-2.5 bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 border border-white/15 rounded-lg sm:col-span-2 focus:ring-2 focus:ring-white/25 focus:border-white/35 focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                {/* Pickup details */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-white/70 block mb-1">
                      Metode Pengambilan
                    </label>
                    <select
                      value={pickupMethod}
                      onChange={(e) => setPickupMethod(e.target.value)}
                      className="w-full text-xs bg-white/[0.08] text-[#FBF7F4] border border-white/15 rounded-lg p-2.5 focus:ring-2 focus:ring-white/25 focus:border-white/35 focus:outline-none"
                    >
                      <option value="ambil di event" style={DARK_OPTION_STYLE}>
                        Ambil di Booth Event
                      </option>
                      <option value="COD" style={DARK_OPTION_STYLE}>
                        COD / Diantar
                      </option>
                      <option value="ketemu langsung" style={DARK_OPTION_STYLE}>
                        Ketemu Langsung
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-white/70 block mb-1">
                      Tanggal &amp; Waktu Ambil
                    </label>
                    <input
                      type="datetime-local"
                      value={pickupDate}
                      onChange={(e) => setPickupDate(e.target.value)}
                      className="w-full text-xs bg-white/[0.08] text-[#FBF7F4] border border-white/15 rounded-lg p-2.5 focus:ring-2 focus:ring-white/25 focus:border-white/35 focus:outline-none [color-scheme:dark]"
                    />
                  </div>

                  {pickupMethod === "ambil di event" && (
                    <div>
                      <label className="text-[11px] font-semibold text-white/70 block mb-1">
                        Pilih Event Booth
                      </label>
                      <select
                        value={pickupEventId}
                        onChange={(e) => setPickupEventId(e.target.value)}
                        className="w-full text-xs bg-white/[0.08] text-[#FBF7F4] border border-white/15 rounded-lg p-2.5 focus:ring-2 focus:ring-white/25 focus:border-white/35 focus:outline-none"
                      >
                        <option value="" style={DARK_OPTION_STYLE}>
                          -- Tanpa Event --
                        </option>
                        {events.map((ev) => (
                          <option key={ev.id} value={ev.id} style={DARK_OPTION_STYLE}>
                            {ev.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {/* Items List */}
                <div className="space-y-2.5 border-t border-white/15 pt-3.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-[#FBF7F4]">
                      Daftar Menu Pesanan
                    </label>
                    <button
                      type="button"
                      onClick={handleAddItem}
                      className="text-xs font-semibold text-[#F5C6C0] hover:text-white flex items-center gap-1 cursor-pointer transition"
                    >
                      <PlusCircle className="h-3.5 w-3.5" /> Tambah Menu
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {poItems.map((item, idx) => {
                      const currentProd = products.find((p) => p.id === item.productId);
                      const activeVars = (currentProd?.variants || []).filter(
                        (v: any) => v.isActive
                      );

                      return (
                        <div
                          key={idx}
                          className="p-3.5 rounded-xl bg-black/20 border border-white/15 space-y-2"
                        >
                          <div className="flex flex-col sm:flex-row items-center gap-2">
                            {/* Product selector */}
                            <div className="flex-1 w-full">
                              <label className="text-[10px] font-semibold text-white/60 block mb-0.5 sm:hidden">
                                Pilih Menu:
                              </label>
                              <select
                                value={item.productId}
                                onChange={(e) =>
                                  handleUpdateItem(idx, "productId", e.target.value)
                                }
                                className="w-full text-xs bg-white/[0.08] text-[#FBF7F4] border border-white/15 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/35 font-semibold"
                              >
                                {products.map((p) => (
                                  <option key={p.id} value={p.id} style={DARK_OPTION_STYLE}>
                                    {p.name}
                                  </option>
                                ))}
                              </select>
                            </div>

                            {/* Variant selector dropdown */}
                            {activeVars.length > 0 && (
                              <div className="flex-1 w-full">
                                <label className="text-[10px] font-semibold text-white/60 block mb-0.5 sm:hidden">
                                  Ukuran &amp; Kemasan:
                                </label>
                                <select
                                  value={item.variantId}
                                  onChange={(e) =>
                                    handleUpdateItem(idx, "variantId", e.target.value)
                                  }
                                  className="w-full text-xs bg-white/[0.08] text-[#FBF7F4] border border-white/15 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/35 font-semibold"
                                >
                                  {activeVars.map((v: any) => {
                                    const isOutOfStock =
                                      v.isAvailableByIngredients === false ||
                                      (v.maxProducible !== null &&
                                        v.maxProducible !== undefined &&
                                        v.maxProducible <= 0);

                                    return (
                                      <option
                                        key={v.id}
                                        value={v.id}
                                        style={DARK_OPTION_STYLE}
                                      >
                                        {v.packaging} {v.size} - {formatRupiah(v.price)}{" "}
                                        {isOutOfStock
                                          ? "[Bahan Habis - PO Tetap Bisa]"
                                          : `(Sisa: ${v.maxProducible ?? v.stock} porsi)`}
                                      </option>
                                    );
                                  })}
                                </select>
                              </div>
                            )}

                            {/* Qty & Remove */}
                            <div className="flex items-center justify-between w-full sm:w-auto gap-2">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs text-white/65 font-medium">Qty:</span>
                                <input
                                  type="number"
                                  min="1"
                                  value={item.qty}
                                  onChange={(e) =>
                                    handleUpdateItem(idx, "qty", e.target.value)
                                  }
                                  className="w-16 text-xs bg-white/[0.08] text-[#FBF7F4] border border-white/15 rounded-lg p-2 text-center font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/35"
                                />
                              </div>
                              <span className="text-xs font-bold text-[#FBF7F4] tabular-nums min-w-[70px] text-right">
                                {formatRupiah(item.price * item.qty)}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleRemoveItem(idx)}
                                className="text-white/60 hover:text-rose-300 hover:bg-white/10 p-1.5 rounded-lg transition cursor-pointer"
                                title="Hapus item"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          </div>

                          {/* Notes input */}
                          <input
                            type="text"
                            value={item.notes}
                            onChange={(e) => handleUpdateItem(idx, "notes", e.target.value)}
                            placeholder="Catatan pesanan item ini (cth: Less sugar, extra shot, dll.)..."
                            className="w-full text-xs bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 border border-white/15 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/35"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Summary & Payment Setting */}
                <div className="p-4 rounded-xl bg-black/20 border border-white/15 space-y-3">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-white/70">Subtotal:</span>
                    <span className="font-bold text-[#FBF7F4] tabular-nums">
                      {formatRupiah(poSubtotal)}
                    </span>
                  </div>

                  <div className="flex justify-between items-center text-xs">
                    <span className="text-white/70">Potongan Diskon (Rp):</span>
                    <input
                      type="number"
                      min="0"
                      value={poDiscount || ""}
                      onChange={(e) => setPoDiscount(Number(e.target.value))}
                      className="w-28 text-xs bg-white/[0.08] text-[#FBF7F4] border border-white/15 rounded-lg p-1.5 text-right font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/35"
                    />
                  </div>

                  <div className="flex justify-between items-center text-sm font-bold text-[#FBF7F4] pt-2.5 border-t border-white/15 tabular-nums">
                    <span>Total Tagihan:</span>
                    <span className="text-[#FFFFFF]">{formatRupiah(poTotal)}</span>
                  </div>

                  {/* DP / Payment Options */}
                  <div className="space-y-2.5 pt-2.5 border-t border-white/15">
                    <label className="text-xs font-bold text-[#FBF7F4] block">
                      Status Pembayaran Awal
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => setInitialPaymentType("dp")}
                        className={`p-2 rounded-lg text-xs border transition cursor-pointer whitespace-nowrap ${
                          initialPaymentType === "dp"
                            ? "bg-white text-[#4C0908] font-bold border-white"
                            : "bg-white/[0.06] text-white/75 border-white/15 hover:text-white font-semibold"
                        }`}
                      >
                        <span className="sm:hidden">DP</span>
                        <span className="hidden sm:inline">Bayar DP Dulu</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setInitialPaymentType("lunas")}
                        className={`p-2 rounded-lg text-xs border transition cursor-pointer whitespace-nowrap ${
                          initialPaymentType === "lunas"
                            ? "bg-white text-[#4C0908] font-bold border-white"
                            : "bg-white/[0.06] text-white/75 border-white/15 hover:text-white font-semibold"
                        }`}
                      >
                        <span className="sm:hidden">Lunas</span>
                        <span className="hidden sm:inline">Langsung Lunas</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setInitialPaymentType("none")}
                        className={`p-2 rounded-lg text-xs border transition cursor-pointer whitespace-nowrap ${
                          initialPaymentType === "none"
                            ? "bg-white text-[#4C0908] font-bold border-white"
                            : "bg-white/[0.06] text-white/75 border-white/15 hover:text-white font-semibold"
                        }`}
                      >
                        <span className="sm:hidden">Nanti</span>
                        <span className="hidden sm:inline">Belum Bayar</span>
                      </button>
                    </div>

                    {initialPaymentType === "dp" && (
                      <div className="grid grid-cols-2 gap-2 pt-2">
                        <div>
                          <label className="text-[10px] font-semibold text-white/70 block mb-1">
                            Nominal DP (Rp)
                          </label>
                          <input
                            type="number"
                            min="1000"
                            value={dpAmount || ""}
                            onChange={(e) => setDpAmount(Number(e.target.value))}
                            placeholder="Nominal DP..."
                            className="w-full text-xs p-2.5 bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 border border-white/15 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/35"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-semibold text-white/70 block mb-1">
                            Metode Bayar DP
                          </label>
                          <select
                            value={paymentMethod}
                            onChange={(e) => setPaymentMethod(e.target.value)}
                            className="w-full text-xs p-2.5 bg-white/[0.08] text-[#FBF7F4] border border-white/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/35"
                          >
                            <option value="transfer" style={DARK_OPTION_STYLE}>
                              Transfer Bank
                            </option>
                            <option value="qris" style={DARK_OPTION_STYLE}>
                              QRIS
                            </option>
                            <option value="cash" style={DARK_OPTION_STYLE}>
                              Tunai (Cash)
                            </option>
                          </select>
                        </div>
                      </div>
                    )}

                    {initialPaymentType === "lunas" && (
                      <div className="pt-2">
                        <label className="text-[10px] font-semibold text-white/70 block mb-1">
                          Metode Pembayaran
                        </label>
                        <select
                          value={paymentMethod}
                          onChange={(e) => setPaymentMethod(e.target.value)}
                          className="w-full text-xs p-2.5 bg-white/[0.08] text-[#FBF7F4] border border-white/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/35"
                        >
                          <option value="transfer" style={DARK_OPTION_STYLE}>
                            Transfer Bank
                          </option>
                          <option value="qris" style={DARK_OPTION_STYLE}>
                            QRIS
                          </option>
                          <option value="cash" style={DARK_OPTION_STYLE}>
                            Tunai (Cash)
                          </option>
                        </select>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Sticky Footer */}
              <div className="px-5 py-3.5 border-t border-white/15 bg-black/20 shrink-0 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsNewPoOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-white/15 bg-white/[0.08] hover:bg-white/[0.15] text-[#FBF7F4] transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingPo}
                  className="px-5 py-2 text-xs font-bold rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] transition disabled:opacity-50 cursor-pointer"
                >
                  {submittingPo ? "Menyimpan..." : "Simpan Order PO"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Catat Pelunasan DP (Oxblood #3f0e0b) */}
      {payTargetOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-[#3f0e0b] text-[#FBF7F4] rounded-xl max-w-sm w-full shadow-[0_30px_80px_rgba(0,0,0,0.6)] border border-white/15 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/15 bg-black/20">
              <h3 className="font-bold text-base text-[#FBF7F4]">Catat Pelunasan PO</h3>
              <button
                type="button"
                onClick={() => setPayTargetOrder(null)}
                className="p-1.5 rounded-lg text-white/65 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSettlePayment} className="space-y-4">
              <div className="px-5 pt-4 space-y-3.5">
                <div className="p-3.5 bg-black/20 rounded-xl border border-white/15 text-xs space-y-1 text-[#FBF7F4]">
                  <div>
                    Order:{" "}
                    <strong className="font-mono tabular-nums">
                      {payTargetOrder.orderNumber}
                    </strong>
                  </div>
                  <div>
                    Pelanggan: <strong>{payTargetOrder.customer?.name}</strong>
                  </div>
                  <div className="text-[#F5C6C0] font-bold tabular-nums">
                    Sisa Tagihan: {formatRupiah(payTargetOrder.remainingAmount)}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-white/70 block mb-1">
                    Nominal Pembayaran (Rp)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={payTargetOrder.remainingAmount}
                    value={settleAmount}
                    onChange={(e) => setSettleAmount(Number(e.target.value))}
                    className="w-full text-sm font-bold p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] border border-white/15 tabular-nums focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/35"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-white/70 block mb-1">
                    Metode Pembayaran
                  </label>
                  <select
                    value={settleMethod}
                    onChange={(e) => setSettleMethod(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] text-[#FBF7F4] border border-white/15 focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/35"
                  >
                    <option value="transfer" style={DARK_OPTION_STYLE}>
                      Transfer Bank
                    </option>
                    <option value="qris" style={DARK_OPTION_STYLE}>
                      QRIS
                    </option>
                    <option value="cash" style={DARK_OPTION_STYLE}>
                      Tunai (Cash)
                    </option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 px-5 py-3.5 border-t border-white/15 bg-black/20">
                <button
                  type="button"
                  onClick={() => setPayTargetOrder(null)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-white/15 bg-white/[0.08] hover:bg-white/[0.15] text-[#FBF7F4] transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingSettle}
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] transition cursor-pointer disabled:opacity-50"
                >
                  {submittingSettle ? "Memproses..." : "Konfirmasi Lunas"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Invoice Modal */}
      {selectedReceiptOrder && (
        <ReceiptModal
          order={selectedReceiptOrder}
          onClose={() => setSelectedReceiptOrder(null)}
        />
      )}

      {/* Void Modal */}
      {voidTargetOrder && (
        <VoidModal
          order={voidTargetOrder}
          isOpen={Boolean(voidTargetOrder)}
          onClose={() => setVoidTargetOrder(null)}
          onSuccess={loadData}
        />
      )}

      {/* Delete Order Modal */}
      {deleteTargetOrder && (
        <DeleteOrderModal
          order={deleteTargetOrder}
          isOpen={Boolean(deleteTargetOrder)}
          onClose={() => setDeleteTargetOrder(null)}
          onSuccess={loadData}
        />
      )}
    </div>
  );
}

