"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import {
  X,
  Send,
  Copy,
  Check,
  Building2,
  MessageSquare,
  Sparkles,
} from "lucide-react";
import { formatRupiah } from "@/lib/format";

interface RawMaterialItem {
  id: string;
  name: string;
  category?: string;
  stock: number;
  unit: string;
  minStock: number;
  costPerUnit: number;
  supplier?: string;
  buyUnit?: string;
  packSize?: number;
  lastPackPrice?: number;
}

interface SupplierItem {
  id: string;
  name: string;
  phone?: string;
  type?: string;
}

interface LowStockWhatsAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  rawMaterials: RawMaterialItem[];
}

export default function LowStockWhatsAppModal({
  isOpen,
  onClose,
  rawMaterials,
}: LowStockWhatsAppModalProps) {
  const [copied, setCopied] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<string>("all");
  const [customPhone, setCustomPhone] = useState<string>("");
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [storeInfo, setStoreInfo] = useState<{ storeName: string; phoneNumber?: string }>({
    storeName: "Dua Carita Coffee",
    phoneNumber: "",
  });
  const [suppliers, setSuppliers] = useState<SupplierItem[]>([]);
  const [additionalNotes, setAdditionalNotes] = useState<string>("");
  const prevIsOpenRef = useRef(false);

  // Load store settings & suppliers on open
  useEffect(() => {
    if (isOpen) {
      fetch("/api/settings")
        .then((res) => res.json())
        .then((data) => {
          if (data && data.storeName) {
            setStoreInfo({
              storeName: data.storeName,
              phoneNumber: data.phoneNumber || "",
            });
          }
        })
        .catch(() => {});

      fetch("/api/suppliers")
        .then((res) => res.json())
        .then((data) => {
          const list = Array.isArray(data?.suppliers)
            ? data.suppliers
            : Array.isArray(data)
            ? data
            : [];
          setSuppliers(list);
        })
        .catch(() => {});
    }
  }, [isOpen]);

  // All critical materials (stock <= minStock)
  const criticalMaterials = useMemo(() => {
    return rawMaterials.filter((m) => m.stock <= m.minStock);
  }, [rawMaterials]);

  // Only initialize selection when modal flips false -> true (don't reset mid-session)
  useEffect(() => {
    if (isOpen && !prevIsOpenRef.current) {
      setSelectedItemIds(criticalMaterials.map((m) => m.id));
      setSelectedSupplier("all");
      setAdditionalNotes("");
      setCustomPhone("");
    }
    prevIsOpenRef.current = isOpen;
  }, [isOpen, criticalMaterials]);

  // Filtered by supplier tab if selected
  const displayedMaterials = useMemo(() => {
    if (selectedSupplier === "all") return criticalMaterials;
    return criticalMaterials.filter(
      (m) => (m.supplier?.trim() || "Tanpa Supplier") === selectedSupplier
    );
  }, [criticalMaterials, selectedSupplier]);

  // List of distinct suppliers from critical items
  const distinctSuppliers = useMemo(() => {
    const set = new Set<string>();
    criticalMaterials.forEach((m) => {
      set.add(m.supplier?.trim() || "Tanpa Supplier");
    });
    return Array.from(set);
  }, [criticalMaterials]);

  // Auto-fill phone when selecting specific supplier
  useEffect(() => {
    if (selectedSupplier !== "all" && selectedSupplier !== "Tanpa Supplier") {
      const match = suppliers.find(
        (s) => s.name.toLowerCase() === selectedSupplier.toLowerCase()
      );
      if (match?.phone) {
        setCustomPhone(match.phone);
        return;
      }
    }
    if (selectedSupplier === "all" && storeInfo.phoneNumber) {
      setCustomPhone(storeInfo.phoneNumber);
    } else {
      setCustomPhone("");
    }
  }, [selectedSupplier, suppliers, storeInfo]);

  const toggleItem = (id: string) => {
    setSelectedItemIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    const currentDisplayedIds = displayedMaterials.map((m) => m.id);
    const allSelected = currentDisplayedIds.every((id) => selectedItemIds.includes(id));
    if (allSelected) {
      setSelectedItemIds((prev) => prev.filter((id) => !currentDisplayedIds.includes(id)));
    } else {
      setSelectedItemIds((prev) => Array.from(new Set([...prev, ...currentDisplayedIds])));
    }
  };

  // Generate WhatsApp message
  const generatedMessage = useMemo(() => {
    const itemsToSend = displayedMaterials.filter((m) => selectedItemIds.includes(m.id));
    const now = new Date();
    const dateFormatted = new Intl.DateTimeFormat("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(now);

    const isSupplierSpecific =
      selectedSupplier !== "all" && selectedSupplier !== "Tanpa Supplier";

    let text = `🚨 *PERINGATAN BAHAN BAKU MENIPIS* 🚨\n`;
    text += `*${storeInfo.storeName || "Dua Carita Coffee"}*\n`;
    text += `📅 _${dateFormatted} WIB_\n\n`;

    if (isSupplierSpecific) {
      text += `Halo *${selectedSupplier}*, kami ingin mengajukan restock/pemesanan untuk bahan berikut karena stok di booth sudah mencapai batas minimum:\n\n`;
    } else {
      text += `Halo Tim Operasional / Barista, berikut rekap bahan baku yang stoknya kritis (sudah mencapai / di bawah batas aman) dan butuh segera di-restock:\n\n`;
    }

    if (itemsToSend.length === 0) {
      text += `_(Tidak ada bahan yang dipilih)_\n\n`;
    } else {
      itemsToSend.forEach((item, idx) => {
        const deficit = Math.max(0, item.minStock - item.stock);
        text += `${idx + 1}. *${item.name}*\n`;
        text += `   • Sisa Stok: *${item.stock} ${item.unit}* (Batas Min: ${item.minStock} ${item.unit})\n`;
        if (deficit > 0) {
          text += `   • ⚠️ Butuh Restock: *min. ${deficit} ${item.unit}*\n`;
        }
        if (item.packSize && item.packSize > 1) {
          text += `   • Kemasan Beli: 1 ${item.buyUnit || "pack"} = ${item.packSize} ${item.unit}`;
          if (item.lastPackPrice) {
            text += ` (Est. ${formatRupiah(item.lastPackPrice)})`;
          }
          text += `\n`;
        }
        if (!isSupplierSpecific && item.supplier) {
          text += `   • Vendor/Supplier: ${item.supplier}\n`;
        }
        text += `\n`;
      });
    }

    if (additionalNotes.trim()) {
      text += `📝 *Catatan Tambahan:*\n${additionalNotes.trim()}\n\n`;
    }

    text += `----------------------------------------\n`;
    text += `Total Bahan Kritis: *${itemsToSend.length} item*\n`;
    text += `Mohon segera diproses agar kelancaran booth event tetap terjaga. Terima kasih! 🙏☕\n\n`;
    text += `_Dikirim otomatis dari Sistem Kasir & Inventaris ${storeInfo.storeName}_`;

    return text;
  }, [displayedMaterials, selectedItemIds, selectedSupplier, storeInfo, additionalNotes]);

  // Clean phone and build WhatsApp link (handle 0xxx and 8xxx)
  const cleanPhone = customPhone.replace(/\D/g, "");
  const formattedPhone = cleanPhone.startsWith("0")
    ? "62" + cleanPhone.slice(1)
    : cleanPhone.startsWith("8")
    ? "62" + cleanPhone
    : cleanPhone;
  const whatsappUrl = formattedPhone
    ? `https://api.whatsapp.com/send?phone=${formattedPhone}&text=${encodeURIComponent(
        generatedMessage
      )}`
    : `https://api.whatsapp.com/send?text=${encodeURIComponent(generatedMessage)}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(generatedMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs">
      <div className="relative w-full max-w-2xl bg-[#3f0e0b] text-[#FBF7F4] rounded-xl shadow-[0_30px_80px_rgba(0,0,0,0.6)] border border-white/15 overflow-hidden max-h-[90vh] flex flex-col">
        {/* Sticky Header */}
        <div className="px-5 py-3.5 bg-black/20 border-b border-white/15 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-lg bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0">
              <MessageSquare className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-[#FBF7F4] flex items-center gap-2">
                <span className="truncate">Format WA Bahan Menipis</span>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/20 text-amber-200 border border-amber-400/30 shrink-0 tabular-nums">
                  {criticalMaterials.length} Kritis
                </span>
              </h2>
              <p className="text-[11px] text-white/60 truncate">
                Kirim rekap restock via WhatsApp ke Owner, Tim, atau Vendor
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/65 hover:text-white hover:bg-white/10 transition cursor-pointer shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs flex-1">
          {criticalMaterials.length === 0 ? (
            <div className="p-8 text-center bg-emerald-500/15 rounded-xl border border-emerald-400/25 text-emerald-100">
              <div className="h-11 w-11 rounded-lg bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 flex items-center justify-center mx-auto mb-2">
                <Check className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-sm">Semua Stok Bahan Baku Aman!</h3>
              <p className="text-xs text-emerald-200/80 mt-1">
                Tidak ada bahan baku yang berada di bawah batas minimum saat ini.
              </p>
            </div>
          ) : (
            <>
              {/* Supplier Filter Tabs */}
              {distinctSuppliers.length > 1 && (
                <div>
                  <label className="text-[10px] font-semibold text-white/55 uppercase tracking-wider block mb-1.5">
                    Filter Berdasarkan Vendor:
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedSupplier("all")}
                      className={`px-3 py-1.5 rounded-lg font-semibold transition text-xs cursor-pointer whitespace-nowrap border ${
                        selectedSupplier === "all"
                          ? "bg-white text-[#4C0908] font-bold border-white"
                          : "bg-white/[0.06] text-white/75 hover:text-white border-white/15"
                      }`}
                    >
                      Semua ({criticalMaterials.length})
                    </button>
                    {distinctSuppliers.map((sup) => {
                      const count = criticalMaterials.filter(
                        (m) => (m.supplier?.trim() || "Tanpa Supplier") === sup
                      ).length;
                      return (
                        <button
                          key={sup}
                          type="button"
                          onClick={() => setSelectedSupplier(sup)}
                          className={`px-3 py-1.5 rounded-lg font-semibold transition text-xs cursor-pointer flex items-center gap-1.5 whitespace-nowrap border ${
                            selectedSupplier === sup
                              ? "bg-emerald-600 text-white font-bold border-emerald-500"
                              : "bg-white/[0.06] text-white/75 hover:text-white border-white/15"
                          }`}
                        >
                          <Building2 className="h-3 w-3" />
                          <span>{sup}</span>
                          <span className="text-[10px] opacity-80 tabular-nums">({count})</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Items Selection Checklist */}
              <div className="bg-black/20 rounded-xl border border-white/15 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white/75 text-[10px] uppercase tracking-wider tabular-nums">
                    Pilih Bahan ({displayedMaterials.filter((m) => selectedItemIds.includes(m.id)).length} / {displayedMaterials.length})
                  </span>
                  <button
                    type="button"
                    onClick={toggleSelectAll}
                    className="text-emerald-300 hover:text-emerald-200 font-semibold text-[11px] cursor-pointer whitespace-nowrap"
                  >
                    {displayedMaterials.every((m) => selectedItemIds.includes(m.id))
                      ? "Batal Semua"
                      : "Pilih Semua"}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
                  {displayedMaterials.map((m) => {
                    const isChecked = selectedItemIds.includes(m.id);
                    const deficit = Math.max(0, m.minStock - m.stock);
                    return (
                      <label
                        key={m.id}
                        className={`flex items-start gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer transition select-none ${
                          isChecked
                            ? "bg-white/[0.08] border-emerald-400/40 text-[#FBF7F4]"
                            : "bg-black/20 border-white/10 text-white/50"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleItem(m.id)}
                          className="mt-0.5 rounded accent-emerald-500 h-3.5 w-3.5 shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="font-bold truncate">{m.name}</div>
                          <div className="text-[10px] text-white/60 tabular-nums">
                            Sisa:{" "}
                            <strong className="text-rose-300">
                              {m.stock} {m.unit}
                            </strong>{" "}
                            / Min: {m.minStock} {m.unit}
                            {deficit > 0 && (
                              <span className="ml-1 text-amber-300">(-{deficit})</span>
                            )}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Destination Phone & Extra Note */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-white/75 block mb-1">
                    Nomor WhatsApp Tujuan (Opsional)
                  </label>
                  <input
                    type="text"
                    value={customPhone}
                    onChange={(e) => setCustomPhone(e.target.value)}
                    placeholder="Contoh: 0821xxx"
                    className="w-full text-xs p-2.5 rounded-lg border border-white/15 bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-white/25"
                  />
                  <div className="mt-1 text-[10px] text-white/50">
                    Kosongkan untuk pilih kontak/grup langsung di WA
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-white/75 block mb-1">
                    Catatan Tambahan (Opsional)
                  </label>
                  <input
                    type="text"
                    value={additionalNotes}
                    onChange={(e) => setAdditionalNotes(e.target.value)}
                    placeholder="Cth: Kirim sebelum jam 3 sore"
                    className="w-full text-xs p-2.5 rounded-lg border border-white/15 bg-white/[0.08] text-[#FBF7F4] placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-white/25"
                  />
                </div>
              </div>

              {/* Message Live Preview */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-semibold text-white/75 flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
                    <span>Pratinjau Pesan WhatsApp:</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="flex items-center gap-1 text-[11px] font-semibold text-white/70 hover:text-white transition cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-300" />
                        <span className="text-emerald-300">Tersalin!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Salin Teks</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="p-3.5 rounded-lg bg-black/25 border border-white/10 font-mono text-[11px] text-[#FBF7F4] max-h-48 overflow-y-auto whitespace-pre-wrap leading-relaxed">
                  {generatedMessage}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="px-5 py-3.5 border-t border-white/15 bg-black/20 flex flex-col sm:flex-row items-center justify-between gap-2.5 shrink-0">
          <div className="text-[11px] text-white/55 text-center sm:text-left">
            Kompatibel dengan WA Web, Android, dan iOS
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleCopy}
              disabled={criticalMaterials.length === 0}
              className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-white/15 bg-white/[0.08] hover:bg-white/[0.15] text-[#FBF7F4] font-semibold text-xs transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-300" />
                  <span className="text-emerald-300">Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Salin</span>
                </>
              )}
            </button>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-5 py-2 rounded-lg font-bold text-xs text-white transition whitespace-nowrap ${
                criticalMaterials.length === 0
                  ? "bg-white/15 text-white/40 pointer-events-none"
                  : "bg-emerald-600 hover:bg-emerald-500"
              }`}
            >
              <Send className="h-3.5 w-3.5" />
              <span>Kirim WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
