"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { formatRupiah, formatDate } from "@/lib/format";
import {
  Wallet,
  Lock,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownLeft,
  PlusCircle,
  Search,
  Filter,
  Download,
  Calendar,
  Layers,
  Sparkles,
  DollarSign,
  Tag,
  User,
  Info,
  CheckCircle2,
  Trash2,
  FileSpreadsheet,
  QrCode,
  Coins,
  CreditCard,
  Building2,
  Calculator,
  PieChart,
  ClipboardList,
  RotateCcw,
  X,
  ArrowUpDown,
} from "lucide-react";
import SortableHeader from "@/components/SortableHeader";

interface CashRecord {
  id: string;
  seqNo: number | null;
  account: "CASH" | "QRIS";
  date: string;
  name: string;
  type: "MASUK" | "KELUAR";
  category: string;
  amount: number;
  balance: number;
  notes: string | null;
  cashier: string | null;
}

interface RabItem {
  id: string;
  month: string;
  year: number;
  seqNo: number | null;
  name: string;
  qty: number;
  unit: string | null;
  unitPrice: number;
  totalPrice: number;
  notes: string | null;
  fundedBy: string | null;
  status: string;
}

const CATEGORY_LABELS: Record<string, { label: string; bg: string; text: string; border: string }> = {
  PENJUALAN: { label: "Penjualan", bg: "bg-emerald-500/10", text: "text-emerald-700 dark:text-emerald-400", border: "border-emerald-500/25" },
  BAHAN_BAKU: { label: "Bahan Baku", bg: "bg-amber-500/10", text: "text-amber-700 dark:text-amber-400", border: "border-amber-500/25" },
  PACKAGING: { label: "Packaging", bg: "bg-purple-500/10", text: "text-purple-700 dark:text-purple-400", border: "border-purple-500/25" },
  OPERASIONAL: { label: "Operasional", bg: "bg-blue-500/10", text: "text-blue-700 dark:text-blue-400", border: "border-blue-500/25" },
  PINDAH_SALDO: { label: "Pindah Saldo", bg: "bg-cyan-500/10", text: "text-cyan-700 dark:text-cyan-400", border: "border-cyan-500/25" },
  MODAL: { label: "Modal / Refund", bg: "bg-rose-500/10", text: "text-rose-700 dark:text-rose-400", border: "border-rose-500/25" },
  LAINNYA: { label: "Lainnya", bg: "bg-black/[0.05] dark:bg-white/[0.07]", text: "text-[#6B5D5A] dark:text-white/70", border: "border-black/[0.08] dark:border-white/[0.1]" },
};

const DEFAULT_MONTH_TABS = [
  { label: "Semua Bulan", value: "all" },
  { label: "April 2026", value: "4" },
  { label: "Mei 2026", value: "5" },
  { label: "Juni 2026", value: "6" },
  { label: "Juli 2026", value: "7" },
  { label: "Agustus 2026", value: "8" },
  { label: "September 2026", value: "9" },
  { label: "Oktober 2026", value: "10" },
  { label: "November 2026", value: "11" },
  { label: "Desember 2026", value: "12" },
];

const DEFAULT_RAB_MONTH_TABS = [
  { label: "Semua Bulan", value: "all" },
  { label: "Mei 2026", value: "MEI 2026" },
  { label: "Juni 2026 (Estimasi)", value: "JUNI 2026" },
  { label: "Juli 2026", value: "JULI 2026" },
  { label: "Agustus 2026", value: "AGUSTUS 2026" },
  { label: "September 2026", value: "SEPTEMBER 2026" },
  { label: "Oktober 2026", value: "OKTOBER 2026" },
  { label: "November 2026", value: "NOVEMBER 2026" },
  { label: "Desember 2026", value: "DESEMBER 2026" },
];

export default function FinancePage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);

  // In-page RBAC authorization guard (defense-in-depth)
  useEffect(() => {
    try {
      const saved =
        sessionStorage.getItem("active_cashier") ||
        localStorage.getItem("active_cashier");
      if (saved) {
        const parsed = JSON.parse(saved);
        setCurrentUser(parsed);
        const role = parsed?.role?.trim().toUpperCase();
        const isOwner = role === "OWNER" || role === "MANAGER";
        if (!isOwner) {
          setIsAuthorized(false);
          router.replace("/pos");
          return;
        }
        setIsAuthorized(true);
      } else {
        setCurrentUser(null);
        setIsAuthorized(false);
        router.replace("/login");
      }
    } catch {
      setCurrentUser(null);
      setIsAuthorized(false);
      router.replace("/login");
    }
  }, [router]);

  // Mode View: "ledger" (Arus Kas Cash & QRIS) vs "rab" (Rencana Anggaran Biaya)
  const [activeMode, setActiveMode] = useState<"ledger" | "rab">("ledger");

  // --- ARUS KAS STATE ---
  const [records, setRecords] = useState<CashRecord[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loadingRecords, setLoadingRecords] = useState(true);
  const [selectedAccount, setSelectedAccount] = useState<"all" | "CASH" | "QRIS">("all");
  const [selectedMonth, setSelectedMonth] = useState("all");
  const [selectedType, setSelectedType] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Dynamic Tabs (derived from API response or defaults)
  const monthTabs = summary?.availableMonths?.length ? summary.availableMonths : DEFAULT_MONTH_TABS;

  // Modal Kas State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formAccount, setFormAccount] = useState<"CASH" | "QRIS">("CASH");
  const [formDate, setFormDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [formName, setFormName] = useState("");
  const [formType, setFormType] = useState<"MASUK" | "KELUAR">("KELUAR");
  const [formCategory, setFormCategory] = useState("BAHAN_BAKU");
  const [formAmount, setFormAmount] = useState("");
  const [formCashier, setFormCashier] = useState("");
  const [formNotes, setFormNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // --- RAB STATE ---
  const [rabItems, setRabItems] = useState<RabItem[]>([]);
  const [rabSummary, setRabSummary] = useState<any>(null);
  const [loadingRab, setLoadingRab] = useState(true);
  const [selectedRabMonth, setSelectedRabMonth] = useState("all");
  const [selectedFunder, setSelectedFunder] = useState("all");
  const [rabSearchQuery, setRabSearchQuery] = useState("");

  const rabMonthTabs = rabSummary?.availableMonths?.length ? rabSummary.availableMonths : DEFAULT_RAB_MONTH_TABS;

  // Modal RAB State
  const [isRabModalOpen, setIsRabModalOpen] = useState(false);
  const [formRabMonth, setFormRabMonth] = useState("AGUSTUS 2026");
  const [formRabName, setFormRabName] = useState("");
  const [formRabQty, setFormRabQty] = useState("1");
  const [formRabUnit, setFormRabUnit] = useState("Pcs");
  const [formRabUnitPrice, setFormRabUnitPrice] = useState("");
  const [formRabFundedBy, setFormRabFundedBy] = useState("DCC");
  const [formRabNotes, setFormRabNotes] = useState("");
  const [submittingRab, setSubmittingRab] = useState(false);

  // SteamDB-style Column Sorting State (Arus Kas)
  const [cashSortConfig, setCashSortConfig] = useState<{
    key: string | null;
    direction: "asc" | "desc";
  }>({ key: null, direction: "asc" });

  const handleCashSort = (key: string) => {
    setCashSortConfig((prev) => {
      if (prev.key === key) {
        if (prev.direction === "asc") return { key, direction: "desc" };
        return { key: null, direction: "asc" };
      }
      return { key, direction: "asc" };
    });
  };

  const sortedRecords = useMemo(() => {
    if (!cashSortConfig.key) return records;

    const { key, direction } = cashSortConfig;

    return [...records].sort((a, b) => {
      let aVal: any;
      let bVal: any;

      if (key === "seqNo") {
        aVal = a.seqNo ?? 0;
        bVal = b.seqNo ?? 0;
      } else if (key === "masuk") {
        aVal = a.type === "MASUK" ? a.amount : 0;
        bVal = b.type === "MASUK" ? b.amount : 0;
      } else if (key === "keluar") {
        aVal = a.type === "KELUAR" ? a.amount : 0;
        bVal = b.type === "KELUAR" ? b.amount : 0;
      } else if (key === "date") {
        aVal = new Date(a.date).getTime();
        bVal = new Date(b.date).getTime();
      } else if (key === "amount") {
        aVal = a.amount;
        bVal = b.amount;
      } else if (key === "balance") {
        aVal = a.balance;
        bVal = b.balance;
      } else if (key === "category") {
        aVal = (CATEGORY_LABELS[a.category]?.label || a.category || "").toLowerCase();
        bVal = (CATEGORY_LABELS[b.category]?.label || b.category || "").toLowerCase();
      } else {
        aVal = (a[key as keyof CashRecord] ?? "").toString().toLowerCase();
        bVal = (b[key as keyof CashRecord] ?? "").toString().toLowerCase();
      }

      if (typeof aVal === "number" && typeof bVal === "number") {
        return direction === "asc" ? aVal - bVal : bVal - aVal;
      }

      if (aVal < bVal) return direction === "asc" ? -1 : 1;
      if (aVal > bVal) return direction === "asc" ? 1 : -1;
      return 0;
    });
  }, [records, cashSortConfig]);

  // SteamDB-style Column Sorting State (RAB)
  const [rabSortConfig, setRabSortConfig] = useState<{
    key: string | null;
    direction: "asc" | "desc";
  }>({ key: null, direction: "asc" });

  const handleRabSort = (key: string) => {
    setRabSortConfig((prev) => {
      if (prev.key === key) {
        if (prev.direction === "asc") return { key, direction: "desc" };
        return { key: null, direction: "asc" };
      }
      return { key, direction: "asc" };
    });
  };

  const sortedRabItems = useMemo(() => {
    if (!rabSortConfig.key) return rabItems;

    const { key, direction } = rabSortConfig;

    return [...rabItems].sort((a, b) => {
      let aVal: any = a[key as keyof RabItem];
      let bVal: any = b[key as keyof RabItem];

      if (key === "totalPrice" || key === "totalAmount") {
        aVal = a.totalPrice;
        bVal = b.totalPrice;
      }

      if (typeof aVal === "number" && typeof bVal === "number") {
        return direction === "asc" ? aVal - bVal : bVal - aVal;
      }

      const aStr = String(aVal ?? "").toLowerCase();
      const bStr = String(bVal ?? "").toLowerCase();
      if (aStr < bStr) return direction === "asc" ? -1 : 1;
      if (aStr > bStr) return direction === "asc" ? 1 : -1;
      return 0;
    });
  }, [rabItems, rabSortConfig]);

  // Load cashflow records
  const fetchRecords = async () => {
    try {
      setLoadingRecords(true);
      const params = new URLSearchParams();
      if (selectedAccount !== "all") params.append("account", selectedAccount);
      if (selectedMonth !== "all") params.append("month", selectedMonth);
      if (selectedType !== "all") params.append("type", selectedType);
      if (selectedCategory !== "all") params.append("category", selectedCategory);
      if (searchQuery.trim()) params.append("search", searchQuery.trim());

      const res = await fetch(`/api/cashflow?${params.toString()}`);
      const data = await res.json();
      if (data && data.records) {
        setRecords(data.records);
        setSummary(data.summary);
      }
    } catch (err) {
      console.error("Failed to load cashflow records:", err);
    } finally {
      setLoadingRecords(false);
    }
  };

  // Load RAB items
  const fetchRabItems = async () => {
    try {
      setLoadingRab(true);
      const params = new URLSearchParams();
      if (selectedRabMonth !== "all") params.append("month", selectedRabMonth);
      if (selectedFunder !== "all") params.append("fundedBy", selectedFunder);
      if (rabSearchQuery.trim()) params.append("search", rabSearchQuery.trim());

      const res = await fetch(`/api/rab?${params.toString()}`);
      const data = await res.json();
      if (data && data.items) {
        setRabItems(data.items);
        setRabSummary(data.summary);
      }
    } catch (err) {
      console.error("Failed to load RAB items:", err);
    } finally {
      setLoadingRab(false);
    }
  };

  useEffect(() => {
    if (isAuthorized) {
      fetchRecords();
    }
  }, [isAuthorized, selectedAccount, selectedMonth, selectedType, selectedCategory, searchQuery]);

  useEffect(() => {
    if (isAuthorized) {
      fetchRabItems();
    }
  }, [isAuthorized, selectedRabMonth, selectedFunder, rabSearchQuery]);

  // Handle Submit Form Kas
  const handleSubmitKas = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formAmount) {
      alert("Nama transaksi dan nominal wajib diisi!");
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch("/api/cashflow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          account: formAccount,
          date: formDate,
          name: formName.trim(),
          type: formType,
          category: formCategory,
          amount: parseFloat(formAmount),
          cashier: formCashier.trim() || null,
          notes: formNotes.trim() || null,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Gagal menyimpan transaksi");
      }

      setFormName("");
      setFormAmount("");
      setFormNotes("");
      setIsModalOpen(false);
      fetchRecords();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Handle Submit Form RAB
  const handleSubmitRab = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formRabName.trim() || !formRabUnitPrice) {
      alert("Nama barang dan harga satuan wajib diisi!");
      return;
    }

    try {
      setSubmittingRab(true);
      const res = await fetch("/api/rab", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          month: formRabMonth,
          name: formRabName.trim(),
          qty: parseFloat(formRabQty) || 1,
          unit: formRabUnit.trim(),
          unitPrice: parseFloat(formRabUnitPrice) || 0,
          fundedBy: formRabFundedBy.trim(),
          notes: formRabNotes.trim() || null,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Gagal menyimpan item RAB");
      }

      setFormRabName("");
      setFormRabUnitPrice("");
      setFormRabNotes("");
      setIsRabModalOpen(false);
      fetchRabItems();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSubmittingRab(false);
    }
  };

  // Handle Delete Kas
  const handleDeleteKas = async (id: string, name: string) => {
    if (!confirm(`Hapus catatan: "${name}"?`)) return;
    try {
      const res = await fetch(`/api/cashflow?id=${id}`, { method: "DELETE" });
      if (res.ok) fetchRecords();
    } catch (err) {
      console.error(err);
    }
  };

  // Handle Delete RAB
  const handleDeleteRab = async (id: string, name: string) => {
    if (!confirm(`Hapus item RAB: "${name}"?`)) return;
    try {
      const res = await fetch(`/api/rab?id=${id}`, { method: "DELETE" });
      if (res.ok) fetchRabItems();
    } catch (err) {
      console.error(err);
    }
  };

  // Export Kas to CSV
  const handleExportKasCSV = () => {
    if (!records.length) return alert("Tidak ada data untuk diekspor");
    const headers = ["No", "Akun", "Tanggal", "Nama Transaksi", "Kategori", "Kas Masuk", "Kas Keluar", "Saldo Berjalan", "Kasir / PJ", "Keterangan"];
    const rows = records.map((r) => [
      r.seqNo || "-",
      r.account === "CASH" ? "Kas Tunai" : "Saldo QRIS",
      new Date(r.date).toLocaleDateString("id-ID"),
      `"${r.name.replace(/"/g, '""')}"`,
      r.category,
      r.type === "MASUK" ? r.amount : 0,
      r.type === "KELUAR" ? r.amount : 0,
      r.balance,
      `"${(r.cashier || "").replace(/"/g, '""')}"`,
      `"${(r.notes || "").replace(/"/g, '""')}"`,
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    const accountName = selectedAccount === "CASH" ? "Kas_Tunai" : selectedAccount === "QRIS" ? "Saldo_QRIS" : "Semua_Akun";
    link.setAttribute("download", `Buku_Keuangan_${accountName}_${selectedMonth !== "all" ? `Bulan_${selectedMonth}` : "Lengkap"}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export RAB to CSV
  const handleExportRabCSV = () => {
    if (!rabItems.length) return alert("Tidak ada data RAB untuk diekspor");
    const headers = ["No", "Bulan", "Nama Barang / Kebutuhan", "Qty", "Satuan", "Harga Satuan", "Jumlah Total", "Sumber Dana / Uang", "Keterangan"];
    const rows = rabItems.map((r) => [
      r.seqNo || "-",
      r.month,
      `"${r.name.replace(/"/g, '""')}"`,
      r.qty,
      r.unit || "-",
      r.unitPrice,
      r.totalPrice,
      r.fundedBy || "DCC",
      `"${(r.notes || "").replace(/"/g, '""')}"`,
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", `RAB_Dua_Carita_${selectedRabMonth !== "all" ? selectedRabMonth.replace(/\s+/g, '_') : "Lengkap"}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Month-filtered subtotal calculations for Cash/QRIS
  const filteredSubtotals = useMemo(() => {
    let masuk = 0;
    let keluar = 0;
    for (const r of records) {
      if (r.type === "MASUK") masuk += r.amount;
      if (r.type === "KELUAR") keluar += r.amount;
    }
    return { masuk, keluar, net: masuk - keluar };
  }, [records]);

  // In-page RBAC guard: prevent rendering back-office finance data if unauthorized or pending
  if (isAuthorized === false || currentUser?.role === "KASIR") {
    return (
      <div className="p-8 sm:p-12 text-center bg-white dark:bg-[#191414] rounded-[24px] border border-black/[0.08] dark:border-white/[0.1] shadow-sm space-y-4 max-w-lg mx-auto mt-10">
        <div className="h-14 w-14 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto border border-rose-500/20">
          <Lock className="h-7 w-7" />
        </div>
        <h2 className="text-xl font-black text-[#181413] dark:text-white tracking-tight">
          Akses Terbatas: Khusus Owner / Admin
        </h2>
        <p className="text-xs text-[#6B5D5A] dark:text-white/60 leading-relaxed">
          Akun kasir tidak diizinkan mengakses buku kas, keuangan, dan rencana anggaran biaya back-office.
        </p>
        <button
          onClick={() => router.push("/pos")}
          className="px-5 py-2.5 rounded-xl bg-[#5C110F] hover:bg-[#751714] text-white font-bold text-xs transition cursor-pointer"
        >
          Kembali ke Layar Kasir POS
        </button>
      </div>
    );
  }

  if (isAuthorized === null) {
    return null;
  }

  return (
    <div className="space-y-6 pb-20">
      {/* Header & Main Toggle */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#5C110F]/10 dark:bg-[#5C110F]/25 text-[#5C110F] dark:text-[#E89B98] border border-[#5C110F]/20">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight text-[#181413] dark:text-white flex flex-wrap items-center gap-2">
                <span>Buku Keuangan & Anggaran</span>
                <span className="inline-flex items-center gap-1.5 text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25 font-semibold">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Sistem Terintegrasi
                </span>
              </h1>
              <p className="text-xs text-[#6B5D5A] dark:text-white/60 mt-0.5">
                Pencatatan mutasi kas tunai & QRIS, serta Rencana Anggaran Biaya (RAB) Dua Carita Coffee.
              </p>
            </div>
          </div>
        </div>

        {/* View Mode Switcher */}
        <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08] self-start md:self-auto">
          <button
            onClick={() => setActiveMode("ledger")}
            className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition cursor-pointer ${
              activeMode === "ledger"
                ? "bg-[#181413] text-white dark:bg-[#5C110F] shadow-xs"
                : "text-[#6B5D5A] dark:text-white/60 hover:text-[#181413] dark:hover:text-white"
            }`}
          >
            <Coins className="h-3.5 w-3.5" />
            <span>Arus Kas (Cash & QRIS)</span>
          </button>
          <button
            onClick={() => setActiveMode("rab")}
            className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition cursor-pointer ${
              activeMode === "rab"
                ? "bg-[#181413] text-white dark:bg-[#5C110F] shadow-xs"
                : "text-[#6B5D5A] dark:text-white/60 hover:text-[#181413] dark:hover:text-white"
            }`}
          >
            <Calculator className="h-3.5 w-3.5" />
            <span>Rencana Anggaran (RAB)</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODE 1: ARUS KAS (DUAL LEDGER: CASH & QRIS) */}
      {/* ========================================================================= */}
      {activeMode === "ledger" && (
        <>
          {/* Action Row */}
          <div className="flex items-center justify-end gap-2.5">
            <button
              onClick={handleExportKasCSV}
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#191414] hover:bg-[#F7F5F2] dark:hover:bg-white/[0.05] text-[#181413] dark:text-white/90 text-xs font-bold border border-black/[0.08] dark:border-white/[0.1] transition cursor-pointer"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>Ekspor CSV Kas</span>
            </button>
            <button
              onClick={() => {
                setFormAccount(selectedAccount === "QRIS" ? "QRIS" : "CASH");
                setIsModalOpen(true);
              }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5C110F] hover:bg-[#751714] text-white font-bold text-xs shadow-xs transition cursor-pointer"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Catat Mutasi Kas</span>
            </button>
          </div>

          {/* Account Switcher Tabs (All, Cash, QRIS) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 p-1.5 rounded-[20px] bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08]">
            <button
              onClick={() => setSelectedAccount("all")}
              className={`flex items-center justify-between p-3.5 rounded-[14px] transition cursor-pointer ${
                selectedAccount === "all"
                  ? "bg-[#181413] dark:bg-[#5C110F] text-white shadow-xs"
                  : "hover:bg-black/[0.04] dark:hover:bg-white/[0.04] text-[#6B5D5A] dark:text-white/60"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div className={`p-2 rounded-lg ${selectedAccount === "all" ? "bg-white/15 text-white" : "bg-black/[0.05] dark:bg-white/[0.07] text-[#6B5D5A] dark:text-white/60"}`}>
                  <Building2 className="h-4 w-4" />
                </div>
                <div className="text-left">
                  <span className={`text-xs font-bold block ${selectedAccount === "all" ? "text-white" : "text-[#181413] dark:text-white/90"}`}>Semua Akun (Gabungan)</span>
                  <span className={`text-[11px] ${selectedAccount === "all" ? "text-white/70" : "text-[#6B5D5A] dark:text-white/50"}`}>Kas Tunai + Saldo QRIS</span>
                </div>
              </div>
              <span className={`text-sm font-mono font-bold tabular-nums ${selectedAccount === "all" ? "text-white" : "text-[#181413] dark:text-white"}`}>
                {formatRupiah(summary?.totalLiquidity || 1075216)}
              </span>
            </button>

            <button
              onClick={() => setSelectedAccount("CASH")}
              className={`flex items-center justify-between p-3.5 rounded-[14px] transition cursor-pointer ${
                selectedAccount === "CASH"
                  ? "bg-[#181413] dark:bg-[#5C110F] text-white shadow-xs"
                  : "hover:bg-black/[0.04] dark:hover:bg-white/[0.04] text-[#6B5D5A] dark:text-white/60"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div className={`p-2 rounded-lg ${selectedAccount === "CASH" ? "bg-white/15 text-white" : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"}`}>
                  <Coins className="h-4 w-4" />
                </div>
                <div className="text-left">
                  <span className={`text-xs font-bold block ${selectedAccount === "CASH" ? "text-white" : "text-[#181413] dark:text-white/90"}`}>Kas Tunai (Cash)</span>
                  <span className={`text-[11px] ${selectedAccount === "CASH" ? "text-white/70" : "text-[#6B5D5A] dark:text-white/50"}`}>Saldo Kas Fisik (14/9)</span>
                </div>
              </div>
              <span className={`text-sm font-mono font-bold tabular-nums ${selectedAccount === "CASH" ? "text-white" : "text-emerald-700 dark:text-emerald-400"}`}>
                {formatRupiah(summary?.cashBalance || 55000)}
              </span>
            </button>

            <button
              onClick={() => setSelectedAccount("QRIS")}
              className={`flex items-center justify-between p-3.5 rounded-[14px] transition cursor-pointer ${
                selectedAccount === "QRIS"
                  ? "bg-[#181413] dark:bg-[#5C110F] text-white shadow-xs"
                  : "hover:bg-black/[0.04] dark:hover:bg-white/[0.04] text-[#6B5D5A] dark:text-white/60"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div className={`p-2 rounded-lg ${selectedAccount === "QRIS" ? "bg-white/15 text-white" : "bg-cyan-500/10 text-cyan-700 dark:text-cyan-400"}`}>
                  <QrCode className="h-4 w-4" />
                </div>
                <div className="text-left">
                  <span className={`text-xs font-bold block ${selectedAccount === "QRIS" ? "text-white" : "text-[#181413] dark:text-white/90"}`}>Saldo QRIS (Digital)</span>
                  <span className={`text-[11px] ${selectedAccount === "QRIS" ? "text-white/70" : "text-[#6B5D5A] dark:text-white/50"}`}>Rekening QRIS (15/9)</span>
                </div>
              </div>
              <span className={`text-sm font-mono font-bold tabular-nums ${selectedAccount === "QRIS" ? "text-white" : "text-cyan-700 dark:text-cyan-400"}`}>
                {formatRupiah(summary?.qrisBalance || 1020216)}
              </span>
            </button>
          </div>

          {/* Summary KPI Cards (Tessel Bento Hierarchy) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Primary Hero KPI: Deep Burgundy */}
            <div className="p-5 rounded-[20px] bg-[#340807] text-white relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-white/70">
                  {selectedAccount === "CASH" ? "Saldo Kas Tunai" : selectedAccount === "QRIS" ? "Saldo QRIS" : "Total Likuiditas"}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/15 text-white">
                  {selectedAccount === "CASH" ? "Kas Fisik" : selectedAccount === "QRIS" ? "Rekening" : "Total Kas & Bank"}
                </span>
              </div>
              <div className="mt-3">
                <span className="text-2xl sm:text-3xl font-black text-white tracking-tight tabular-nums">
                  {formatRupiah(summary?.currentBalance || 0)}
                </span>
                <p className="text-xs text-white/70 mt-1">
                  {selectedAccount === "CASH"
                    ? `Posisi kas fisik per ${formatDate(summary?.latestCashDate)}`
                    : selectedAccount === "QRIS"
                    ? `Posisi saldo QRIS per ${formatDate(summary?.latestQrisDate)}`
                    : "Total dana cair tunai + saldo QRIS"}
                </p>
              </div>
            </div>

            <div className="p-5 rounded-[20px] bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B5D5A] dark:text-white/60">Total Masuk</span>
                <div className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
                  <ArrowDownLeft className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3">
                <span className="text-2xl font-black text-emerald-700 dark:text-emerald-400 tracking-tight tabular-nums">
                  {formatRupiah(filteredSubtotals.masuk)}
                </span>
                <p className="text-xs text-[#6B5D5A] dark:text-white/60 mt-1">
                  {selectedMonth === "all" ? "Seluruh pemasukan sesuai filter" : `Pemasukan bulan terpilih`}
                </p>
              </div>
            </div>

            <div className="p-5 rounded-[20px] bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B5D5A] dark:text-white/60">Total Keluar</span>
                <div className="p-1.5 rounded-lg bg-rose-500/15 text-rose-700 dark:text-rose-400">
                  <ArrowUpRight className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3">
                <span className="text-2xl font-black text-rose-700 dark:text-rose-400 tracking-tight tabular-nums">
                  {formatRupiah(filteredSubtotals.keluar)}
                </span>
                <p className="text-xs text-[#6B5D5A] dark:text-white/60 mt-1">
                  {selectedMonth === "all" ? "Belanja bahan, packaging & biaya" : `Pengeluaran bulan terpilih`}
                </p>
              </div>
            </div>

            <div className="p-5 rounded-[20px] bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B5D5A] dark:text-white/60">Jumlah Transaksi</span>
                <div className="p-1.5 rounded-lg bg-black/[0.05] dark:bg-white/[0.07] text-[#181413] dark:text-white/80">
                  <Layers className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3">
                <span className="text-2xl font-black text-[#181413] dark:text-white tracking-tight tabular-nums">
                  {records.length} Baris
                </span>
                <p className="text-xs text-[#6B5D5A] dark:text-white/60 mt-1 tabular-nums">
                  {selectedAccount === "all"
                    ? `${summary?.totalCashCount || 0} Cash + ${summary?.totalQrisCount || 0} QRIS`
                    : `Transaksi akun ${selectedAccount}`}
                </p>
              </div>
            </div>
          </div>

          {/* Month Tabs Bar */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {monthTabs.map((tab: any) => (
              <button
                key={tab.value}
                onClick={() => setSelectedMonth(tab.value)}
                className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                  selectedMonth === tab.value
                    ? "bg-[#181413] text-white dark:bg-[#5C110F] shadow-xs"
                    : "bg-[#F7F5F2] dark:bg-[#221B1A] text-[#6B5D5A] dark:text-white/60 hover:text-[#181413] dark:hover:text-white border border-black/[0.06] dark:border-white/[0.08]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Filters & Search Toolbar */}
          <div className="p-3.5 rounded-[20px] bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08] flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B5D5A] dark:text-white/40" />
              <input
                type="text"
                placeholder="Cari transaksi, keterangan, kasir..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-full bg-white dark:bg-[#191414] border border-black/[0.08] dark:border-white/[0.1] text-xs text-[#181413] dark:text-white placeholder:text-[#6B5D5A]/70 dark:placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F] transition"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="px-3.5 py-2 rounded-full bg-white dark:bg-[#191414] border border-black/[0.08] dark:border-white/[0.1] text-xs text-[#181413] dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
              >
                <option value="all">Semua Tipe (Masuk/Keluar)</option>
                <option value="MASUK">Pemasukan (Masuk)</option>
                <option value="KELUAR">Pengeluaran (Keluar)</option>
              </select>

              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-3.5 py-2 rounded-full bg-white dark:bg-[#191414] border border-black/[0.08] dark:border-white/[0.1] text-xs text-[#181413] dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
              >
                <option value="all">Semua Kategori</option>
                <option value="PENJUALAN">Penjualan Minuman</option>
                <option value="BAHAN_BAKU">Bahan Baku</option>
                <option value="PACKAGING">Packaging / Botol / Stiker</option>
                <option value="OPERASIONAL">Operasional / Parkir / Es</option>
                <option value="PINDAH_SALDO">Pindah Saldo</option>
                <option value="MODAL">Modal & Refund</option>
                <option value="LAINNYA">Lainnya / Tip</option>
              </select>
            </div>
          </div>

          {/* Active Sorting Banner ala SteamDB */}
          {cashSortConfig.key && (
            <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-[#5C110F]/8 dark:bg-[#5C110F]/20 border border-[#5C110F]/20 text-xs">
              <span className="text-[#5C110F] dark:text-[#E89B98] font-semibold flex items-center gap-2">
                <ArrowUpDown className="h-3.5 w-3.5" />
                <span>Diurutkan berdasarkan:</span>
                <strong className="uppercase font-black">{cashSortConfig.key}</strong>
                <span>({cashSortConfig.direction === "asc" ? "Terkecil ke Terbesar / A-Z" : "Terbesar ke Terkecil / Z-A"})</span>
              </span>
              <button
                onClick={() => setCashSortConfig({ key: null, direction: "asc" })}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-[#191414] hover:bg-[#F7F5F2] dark:hover:bg-white/10 text-[#181413] dark:text-white/80 text-[11px] font-bold cursor-pointer transition border border-black/[0.08] dark:border-white/[0.1]"
              >
                <RotateCcw className="h-3 w-3" />
                Reset Urutan Default
              </button>
            </div>
          )}

          {/* Main Table Cash & QRIS */}
          <div className="rounded-[20px] bg-white dark:bg-[#191414] border border-black/[0.07] dark:border-white/[0.08] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F7F5F2] dark:bg-[#221B1A] border-b border-black/[0.07] dark:border-white/[0.08] text-[11px] font-bold uppercase tracking-wider text-[#6B5D5A] dark:text-white/60">
                  <tr>
                    <SortableHeader
                      label="NO"
                      columnKey="seqNo"
                      currentSortKey={cashSortConfig.key}
                      sortDirection={cashSortConfig.direction}
                      onSort={handleCashSort}
                      align="center"
                      className="w-12 text-center"
                    />
                    {selectedAccount === "all" && (
                      <SortableHeader
                        label="AKUN"
                        columnKey="account"
                        currentSortKey={cashSortConfig.key}
                        sortDirection={cashSortConfig.direction}
                        onSort={handleCashSort}
                        align="center"
                        className="w-20 text-center"
                      />
                    )}
                    <SortableHeader
                      label="TANGGAL"
                      columnKey="date"
                      currentSortKey={cashSortConfig.key}
                      sortDirection={cashSortConfig.direction}
                      onSort={handleCashSort}
                      className="w-28"
                    />
                    <SortableHeader
                      label="NAMA / TRANSAKSI"
                      columnKey="name"
                      currentSortKey={cashSortConfig.key}
                      sortDirection={cashSortConfig.direction}
                      onSort={handleCashSort}
                    />
                    <SortableHeader
                      label="KATEGORI"
                      columnKey="category"
                      currentSortKey={cashSortConfig.key}
                      sortDirection={cashSortConfig.direction}
                      onSort={handleCashSort}
                    />
                    <SortableHeader
                      label="MASUK"
                      columnKey="masuk"
                      currentSortKey={cashSortConfig.key}
                      sortDirection={cashSortConfig.direction}
                      onSort={handleCashSort}
                      align="right"
                      className="text-right"
                    />
                    <SortableHeader
                      label="KELUAR"
                      columnKey="keluar"
                      currentSortKey={cashSortConfig.key}
                      sortDirection={cashSortConfig.direction}
                      onSort={handleCashSort}
                      align="right"
                      className="text-right"
                    />
                    <SortableHeader
                      label="TOTAL (SALDO)"
                      columnKey="balance"
                      currentSortKey={cashSortConfig.key}
                      sortDirection={cashSortConfig.direction}
                      onSort={handleCashSort}
                      align="right"
                      className="text-right font-black"
                    />
                    <SortableHeader
                      label="KASIR / KETERANGAN"
                      columnKey="cashier"
                      currentSortKey={cashSortConfig.key}
                      sortDirection={cashSortConfig.direction}
                      onSort={handleCashSort}
                    />
                    <th className="py-3.5 px-4 w-14 text-center">AKSI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.06] dark:divide-white/[0.07] font-medium">
                  {loadingRecords ? (
                    <tr>
                      <td colSpan={selectedAccount === "all" ? 10 : 9} className="py-12 text-center text-[#6B5D5A] dark:text-white/50">
                        <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-[#5C110F] border-t-transparent mb-2" />
                        <p className="text-xs">Memuat catatan pembukuan...</p>
                      </td>
                    </tr>
                  ) : sortedRecords.length === 0 ? (
                    <tr>
                      <td colSpan={selectedAccount === "all" ? 10 : 9} className="py-12 text-center text-[#6B5D5A] dark:text-white/50">
                        <p className="text-xs font-semibold text-[#181413]/70 dark:text-white/70">Tidak ada data transaksi yang sesuai</p>
                      </td>
                    </tr>
                  ) : (
                    sortedRecords.map((r, index) => {
                      const cat = CATEGORY_LABELS[r.category] || CATEGORY_LABELS.LAINNYA;
                      const isMasuk = r.type === "MASUK";

                      return (
                        <tr key={r.id} className="hover:bg-[#F7F5F2]/70 dark:hover:bg-white/[0.03] transition group">
                          <td className="py-3.5 px-4 text-center text-xs font-bold font-mono text-[#6B5D5A] dark:text-white/40 tabular-nums">
                            {r.seqNo ?? index + 1}
                          </td>
                          {selectedAccount === "all" && (
                            <td className="py-3.5 px-3 text-center whitespace-nowrap">
                              {r.account === "CASH" ? (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25">
                                  CASH
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-cyan-500/15 text-cyan-700 dark:text-cyan-400 border border-cyan-500/25">
                                  QRIS
                                </span>
                              )}
                            </td>
                          )}
                          <td className="py-3.5 px-4 whitespace-nowrap text-xs text-[#6B5D5A] dark:text-white/70 tabular-nums">
                            {new Date(r.date).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "numeric",
                              year: "numeric",
                            })}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="font-semibold text-[#181413] dark:text-white group-hover:text-[#5C110F] dark:group-hover:text-[#E89B98] transition">
                              {r.name}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${cat.bg} ${cat.text} ${cat.border}`}>
                              {cat.label}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-bold text-xs">
                            {isMasuk ? formatRupiah(r.amount) : "-"}
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap font-mono tabular-nums text-rose-700 dark:text-rose-400 font-bold text-xs">
                            {!isMasuk ? formatRupiah(r.amount) : "-"}
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap font-mono tabular-nums font-black text-[#181413] dark:text-white bg-[#F7F5F2]/40 dark:bg-white/[0.02] text-xs">
                            {formatRupiah(r.balance)}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[#6B5D5A] dark:text-white/70">
                            <div className="flex flex-col gap-0.5">
                              {r.cashier && (
                                <span className="inline-flex items-center gap-1 font-semibold text-[#5C110F] dark:text-[#E89B98]">
                                  <User className="h-3 w-3" />
                                  {r.cashier}
                                </span>
                              )}
                              {r.notes && <span className="text-[#6B5D5A] dark:text-white/50 italic">{r.notes}</span>}
                              {!r.cashier && !r.notes && <span className="text-[#6B5D5A]/50 dark:text-white/30">-</span>}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <button
                              onClick={() => handleDeleteKas(r.id, r.name)}
                              className="p-1.5 rounded-lg text-[#6B5D5A] dark:text-white/40 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition opacity-0 group-hover:opacity-100 cursor-pointer"
                              title="Hapus Catatan"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {!loadingRecords && records.length > 0 && (
              <div className="p-4 bg-[#F7F5F2]/70 dark:bg-[#221B1A] border-t border-black/[0.07] dark:border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                <span className="text-[#6B5D5A] dark:text-white/60 tabular-nums">
                  Menampilkan <b className="text-[#181413] dark:text-white">{records.length}</b> transaksi pada filter terpilih
                </span>
                <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums">
                  <div>
                    <span className="text-[#6B5D5A] dark:text-white/50 mr-1.5">Subtotal Masuk:</span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">{formatRupiah(filteredSubtotals.masuk)}</span>
                  </div>
                  <div className="h-3 w-px bg-black/[0.1] dark:bg-white/[0.1]" />
                  <div>
                    <span className="text-[#6B5D5A] dark:text-white/50 mr-1.5">Subtotal Keluar:</span>
                    <span className="font-bold text-rose-700 dark:text-rose-400">{formatRupiah(filteredSubtotals.keluar)}</span>
                  </div>
                  <div className="h-3 w-px bg-black/[0.1] dark:bg-white/[0.1]" />
                  <div>
                    <span className="text-[#6B5D5A] dark:text-white/50 mr-1.5">Net:</span>
                    <span className={`font-bold ${filteredSubtotals.net >= 0 ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400"}`}>
                      {formatRupiah(filteredSubtotals.net)}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* ========================================================================= */}
      {/* MODE 2: RENCANA ANGGARAN BIAYA (RAB) */}
      {/* ========================================================================= */}
      {activeMode === "rab" && (
        <>
          {/* Action Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-black text-[#181413] dark:text-white flex items-center gap-2">
                <Calculator className="h-5 w-5 text-[#5C110F] dark:text-[#E89B98]" />
                Rencana Anggaran Biaya (RAB)
              </h2>
              <p className="text-xs text-[#6B5D5A] dark:text-white/60">
                Alokasi rencana belanja bahan baku, operasional, dan perlengkapan Dua Carita Coffee.
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                onClick={handleExportRabCSV}
                className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#191414] hover:bg-[#F7F5F2] dark:hover:bg-white/[0.05] text-[#181413] dark:text-white/90 text-xs font-bold border border-black/[0.08] dark:border-white/[0.1] transition cursor-pointer"
              >
                <FileSpreadsheet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>Ekspor CSV RAB</span>
              </button>
              <button
                onClick={() => setIsRabModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5C110F] hover:bg-[#751714] text-white font-bold text-xs shadow-xs transition cursor-pointer"
              >
                <PlusCircle className="h-4 w-4" />
                <span>Tambah Item RAB</span>
              </button>
            </div>
          </div>

          {/* KPI Cards RAB (Tessel Bento Hierarchy) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-[20px] bg-[#340807] text-white relative overflow-hidden">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-white/70">
                  {selectedRabMonth === "all" ? "Grand Total RAB" : `Total RAB ${selectedRabMonth}`}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/15 text-white">
                  Rencana
                </span>
              </div>
              <div className="mt-3">
                <span className="text-2xl sm:text-3xl font-black text-white tracking-tight tabular-nums">
                  {formatRupiah(rabSummary?.filteredTotal || 0)}
                </span>
                <p className="text-xs text-white/70 mt-1">
                  {selectedRabMonth === "all" ? "Total seluruh anggaran Mei - Agustus" : `Anggaran untuk bulan ${selectedRabMonth}`}
                </p>
              </div>
            </div>

            <div className="p-5 rounded-[20px] bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B5D5A] dark:text-white/60">RAB Mei 2026</span>
                <span className="text-xs text-[#6B5D5A] dark:text-white/50 font-mono tabular-nums">5 Items</span>
              </div>
              <div className="mt-3">
                <span className="text-2xl font-black text-[#181413] dark:text-white tracking-tight tabular-nums">
                  {formatRupiah(rabSummary?.monthTotals?.["MEI 2026"] || 391000)}
                </span>
                <p className="text-xs text-[#6B5D5A] dark:text-white/60 mt-1">Kemasan & Cup Injection</p>
              </div>
            </div>

            <div className="p-5 rounded-[20px] bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B5D5A] dark:text-white/60">RAB Juni 2026</span>
                <span className="text-xs text-[#5C110F] dark:text-[#E89B98] font-mono tabular-nums">4 Items (Estimasi)</span>
              </div>
              <div className="mt-3">
                <span className="text-2xl font-black text-[#181413] dark:text-white tracking-tight tabular-nums">
                  {formatRupiah(rabSummary?.monthTotals?.["JUNI 2026"] || 315000)}
                </span>
                <p className="text-xs text-[#6B5D5A] dark:text-white/60 mt-1">Kopi, Susu Diamond & Creamer</p>
              </div>
            </div>

            <div className="p-5 rounded-[20px] bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B5D5A] dark:text-white/60">RAB Agustus 2026</span>
                <span className="text-xs text-emerald-700 dark:text-emerald-400 font-mono tabular-nums">30 Items</span>
              </div>
              <div className="mt-3">
                <span className="text-2xl font-black text-[#181413] dark:text-white tracking-tight tabular-nums">
                  {formatRupiah(rabSummary?.monthTotals?.["AGUSTUS 2026"] || 2184607)}
                </span>
                <p className="text-xs text-[#6B5D5A] dark:text-white/60 mt-1">Bazaar & Perlengkapan Stand</p>
              </div>
            </div>
          </div>

          {/* Agustus 2026 Funding Breakdown (Cards) */}
          {(selectedRabMonth === "AGUSTUS 2026" || selectedRabMonth === "all") && (
            <div className="p-4 rounded-[20px] bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#6B5D5A] dark:text-white/60 flex items-center gap-1.5">
                  <PieChart className="h-4 w-4 text-[#5C110F] dark:text-[#E89B98]" />
                  Rincian Penanggung Jawab / Sumber Dana (Agustus 2026)
                </span>
                <span className="text-xs font-mono text-[#181413] dark:text-white font-bold tabular-nums">
                  Total: {formatRupiah(2184607)}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div
                  onClick={() => setSelectedFunder(selectedFunder === "DCC" ? "all" : "DCC")}
                  className={`p-3.5 rounded-[16px] border transition cursor-pointer ${
                    selectedFunder === "DCC"
                      ? "bg-white dark:bg-[#191414] border-[#5C110F] ring-2 ring-[#5C110F]/15 shadow-xs"
                      : "bg-white/70 dark:bg-[#191414]/60 border-black/[0.06] dark:border-white/[0.08] hover:border-black/[0.15] dark:hover:border-white/[0.15]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#181413] dark:text-white flex items-center gap-1.5">
                      <Building2 className="h-3.5 w-3.5 text-[#5C110F] dark:text-[#E89B98]" />
                      <span>Uang DCC (Internal)</span>
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#5C110F]/10 dark:bg-[#5C110F]/25 text-[#5C110F] dark:text-[#E89B98] font-bold tabular-nums">12 Item</span>
                  </div>
                  <span className="text-lg font-black font-mono text-[#5C110F] dark:text-[#E89B98] mt-1.5 block tabular-nums">
                    {formatRupiah(794107)}
                  </span>
                  <span className="text-[10px] text-[#6B5D5A] dark:text-white/50 block mt-0.5">Cup, Plastik, Stand, Bar Mate, dll</span>
                </div>

                <div
                  onClick={() => setSelectedFunder(selectedFunder === "Revan" ? "all" : "Revan")}
                  className={`p-3.5 rounded-[16px] border transition cursor-pointer ${
                    selectedFunder === "Revan"
                      ? "bg-white dark:bg-[#191414] border-[#5C110F] ring-2 ring-[#5C110F]/15 shadow-xs"
                      : "bg-white/70 dark:bg-[#191414]/60 border-black/[0.06] dark:border-white/[0.08] hover:border-black/[0.15] dark:hover:border-white/[0.15]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#181413] dark:text-white flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>Uang Revan</span>
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 font-bold tabular-nums">9 Item</span>
                  </div>
                  <span className="text-lg font-black font-mono text-emerald-700 dark:text-emerald-400 mt-1.5 block tabular-nums">
                    {formatRupiah(638000)}
                  </span>
                  <span className="text-[10px] text-[#6B5D5A] dark:text-white/50 block mt-0.5">Susu Diamond, Creamer, Denali, dll</span>
                </div>

                <div
                  onClick={() => setSelectedFunder(selectedFunder === "Febri" ? "all" : "Febri")}
                  className={`p-3.5 rounded-[16px] border transition cursor-pointer ${
                    selectedFunder === "Febri"
                      ? "bg-white dark:bg-[#191414] border-[#5C110F] ring-2 ring-[#5C110F]/15 shadow-xs"
                      : "bg-white/70 dark:bg-[#191414]/60 border-black/[0.06] dark:border-white/[0.08] hover:border-black/[0.15] dark:hover:border-white/[0.15]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#181413] dark:text-white flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
                      <span>Uang Febri</span>
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-700 dark:text-cyan-400 font-bold tabular-nums">5 Item</span>
                  </div>
                  <span className="text-lg font-black font-mono text-cyan-700 dark:text-cyan-400 mt-1.5 block tabular-nums">
                    {formatRupiah(529500)}
                  </span>
                  <span className="text-[10px] text-[#6B5D5A] dark:text-white/50 block mt-0.5">Kopi Eclipse, Trieste, Taplak, dll</span>
                </div>

                <div
                  onClick={() => setSelectedFunder(selectedFunder === "Raihan" ? "all" : "Raihan")}
                  className={`p-3.5 rounded-[16px] border transition cursor-pointer ${
                    selectedFunder === "Raihan"
                      ? "bg-white dark:bg-[#191414] border-[#5C110F] ring-2 ring-[#5C110F]/15 shadow-xs"
                      : "bg-white/70 dark:bg-[#191414]/60 border-black/[0.06] dark:border-white/[0.08] hover:border-black/[0.15] dark:hover:border-white/[0.15]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#181413] dark:text-white flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
                      <span>Uang Raihan</span>
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-700 dark:text-purple-400 font-bold tabular-nums">4 Item</span>
                  </div>
                  <span className="text-lg font-black font-mono text-purple-700 dark:text-purple-400 mt-1.5 block tabular-nums">
                    {formatRupiah(223000)}
                  </span>
                  <span className="text-[10px] text-[#6B5D5A] dark:text-white/50 block mt-0.5">Set Matcha, Iphone XR, Gas, Es</span>
                </div>
              </div>
            </div>
          )}

          {/* Month Tabs Bar for RAB */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {rabMonthTabs.map((tab: any) => (
              <button
                key={tab.value}
                onClick={() => setSelectedRabMonth(tab.value)}
                className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                  selectedRabMonth === tab.value
                    ? "bg-[#181413] text-white dark:bg-[#5C110F] shadow-xs"
                    : "bg-[#F7F5F2] dark:bg-[#221B1A] text-[#6B5D5A] dark:text-white/60 hover:text-[#181413] dark:hover:text-white border border-black/[0.06] dark:border-white/[0.08]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Filters & Search Toolbar RAB */}
          <div className="p-3.5 rounded-[20px] bg-[#F7F5F2] dark:bg-[#221B1A] border border-black/[0.06] dark:border-white/[0.08] flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B5D5A] dark:text-white/40" />
              <input
                type="text"
                placeholder="Cari item RAB, keterangan..."
                value={rabSearchQuery}
                onChange={(e) => setRabSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-full bg-white dark:bg-[#191414] border border-black/[0.08] dark:border-white/[0.1] text-xs text-[#181413] dark:text-white placeholder:text-[#6B5D5A]/70 dark:placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F] transition"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              <select
                value={selectedFunder}
                onChange={(e) => setSelectedFunder(e.target.value)}
                className="px-3.5 py-2 rounded-full bg-white dark:bg-[#191414] border border-black/[0.08] dark:border-white/[0.1] text-xs text-[#181413] dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
              >
                <option value="all">Semua Sumber Dana</option>
                <option value="DCC">DCC (Kas Internal)</option>
                <option value="Revan">Uang Revan</option>
                <option value="Febri">Uang Febri</option>
                <option value="Raihan">Uang Raihan</option>
              </select>
            </div>
          </div>

          {/* Active Sorting Banner RAB ala SteamDB */}
          {rabSortConfig.key && (
            <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-[#5C110F]/8 dark:bg-[#5C110F]/20 border border-[#5C110F]/20 text-xs">
              <span className="text-[#5C110F] dark:text-[#E89B98] font-semibold flex items-center gap-2">
                <ArrowUpDown className="h-3.5 w-3.5" />
                <span>Diurutkan berdasarkan:</span>
                <strong className="uppercase font-black">{rabSortConfig.key}</strong>
                <span>({rabSortConfig.direction === "asc" ? "Terkecil ke Terbesar / A-Z" : "Terbesar ke Terkecil / Z-A"})</span>
              </span>
              <button
                onClick={() => setRabSortConfig({ key: null, direction: "asc" })}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-[#191414] hover:bg-[#F7F5F2] dark:hover:bg-white/10 text-[#181413] dark:text-white/80 text-[11px] font-bold cursor-pointer transition border border-black/[0.08] dark:border-white/[0.1]"
              >
                <RotateCcw className="h-3 w-3" />
                Reset Urutan Default
              </button>
            </div>
          )}

          {/* Main Table RAB */}
          <div className="rounded-[20px] bg-white dark:bg-[#191414] border border-black/[0.07] dark:border-white/[0.08] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F7F5F2] dark:bg-[#221B1A] border-b border-black/[0.07] dark:border-white/[0.08] text-[11px] font-bold uppercase tracking-wider text-[#6B5D5A] dark:text-white/60">
                  <tr>
                    <SortableHeader
                      label="NO"
                      columnKey="seqNo"
                      currentSortKey={rabSortConfig.key}
                      sortDirection={rabSortConfig.direction}
                      onSort={handleRabSort}
                      align="center"
                      className="w-12 text-center"
                    />
                    {selectedRabMonth === "all" && (
                      <SortableHeader
                        label="BULAN"
                        columnKey="month"
                        currentSortKey={rabSortConfig.key}
                        sortDirection={rabSortConfig.direction}
                        onSort={handleRabSort}
                        className="w-28"
                      />
                    )}
                    <SortableHeader
                      label="NAMA BARANG / KEBUTUHAN"
                      columnKey="name"
                      currentSortKey={rabSortConfig.key}
                      sortDirection={rabSortConfig.direction}
                      onSort={handleRabSort}
                    />
                    <SortableHeader
                      label="QTY"
                      columnKey="qty"
                      currentSortKey={rabSortConfig.key}
                      sortDirection={rabSortConfig.direction}
                      onSort={handleRabSort}
                      align="center"
                      className="text-center w-16"
                    />
                    <SortableHeader
                      label="SATUAN"
                      columnKey="unit"
                      currentSortKey={rabSortConfig.key}
                      sortDirection={rabSortConfig.direction}
                      onSort={handleRabSort}
                      align="center"
                      className="text-center w-20"
                    />
                    <SortableHeader
                      label="HARGA SATUAN"
                      columnKey="unitPrice"
                      currentSortKey={rabSortConfig.key}
                      sortDirection={rabSortConfig.direction}
                      onSort={handleRabSort}
                      align="right"
                      className="text-right"
                    />
                    <SortableHeader
                      label="JUMLAH TOTAL"
                      columnKey="totalPrice"
                      currentSortKey={rabSortConfig.key}
                      sortDirection={rabSortConfig.direction}
                      onSort={handleRabSort}
                      align="right"
                      className="text-right font-black"
                    />
                    <SortableHeader
                      label="SUMBER DANA"
                      columnKey="fundedBy"
                      currentSortKey={rabSortConfig.key}
                      sortDirection={rabSortConfig.direction}
                      onSort={handleRabSort}
                      align="center"
                      className="text-center"
                    />
                    <th className="py-3.5 px-4">KETERANGAN</th>
                    <th className="py-3.5 px-4 w-14 text-center">AKSI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.06] dark:divide-white/[0.07] font-medium">
                  {loadingRab ? (
                    <tr>
                      <td colSpan={10} className="py-12 text-center text-[#6B5D5A] dark:text-white/50">
                        <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-[#5C110F] border-t-transparent mb-2" />
                        <p className="text-xs">Memuat rencana anggaran biaya...</p>
                      </td>
                    </tr>
                  ) : sortedRabItems.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-12 text-center text-[#6B5D5A] dark:text-white/50">
                        <p className="text-xs font-semibold text-[#181413]/70 dark:text-white/70">Tidak ada item RAB yang sesuai</p>
                      </td>
                    </tr>
                  ) : (
                    sortedRabItems.map((r, index) => (
                      <tr key={r.id} className="hover:bg-[#F7F5F2]/70 dark:hover:bg-white/[0.03] transition group">
                        <td className="py-3.5 px-4 text-center text-xs font-mono text-[#6B5D5A] dark:text-white/40 tabular-nums">
                          {r.seqNo ?? index + 1}
                        </td>
                        {selectedRabMonth === "all" && (
                          <td className="py-3.5 px-3 whitespace-nowrap text-xs font-bold text-[#6B5D5A] dark:text-white/70">
                            {r.month}
                          </td>
                        )}
                        <td className="py-3.5 px-4">
                          <span className="font-semibold text-[#181413] dark:text-white group-hover:text-[#5C110F] dark:group-hover:text-[#E89B98] transition">
                            {r.name}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono text-[#6B5D5A] dark:text-white/70 text-xs tabular-nums">
                          {r.qty}
                        </td>
                        <td className="py-3.5 px-4 text-center text-xs text-[#6B5D5A] dark:text-white/60">
                          {r.unit || "-"}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-[#6B5D5A] dark:text-white/70 text-xs tabular-nums">
                          {formatRupiah(r.unitPrice)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-black text-[#5C110F] dark:text-[#E89B98] bg-[#F7F5F2]/40 dark:bg-white/[0.02] text-xs tabular-nums">
                          {formatRupiah(r.totalPrice)}
                        </td>
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                              r.fundedBy === "Febri"
                                ? "bg-cyan-500/15 text-cyan-700 dark:text-cyan-400 border-cyan-500/25"
                                : r.fundedBy === "Revan"
                                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/25"
                                : r.fundedBy === "Raihan"
                                ? "bg-purple-500/15 text-purple-700 dark:text-purple-400 border-purple-500/25"
                                : "bg-[#5C110F]/10 dark:bg-[#5C110F]/25 text-[#5C110F] dark:text-[#E89B98] border-[#5C110F]/20"
                            }`}
                          >
                            {r.fundedBy || "DCC"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#6B5D5A] dark:text-white/60 italic">
                          {r.notes || "-"}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <button
                            onClick={() => handleDeleteRab(r.id, r.name)}
                            className="p-1.5 rounded-lg text-[#6B5D5A] dark:text-white/40 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition opacity-0 group-hover:opacity-100 cursor-pointer"
                            title="Hapus Item RAB"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {!loadingRab && rabItems.length > 0 && (
              <div className="p-4 bg-[#F7F5F2]/70 dark:bg-[#221B1A] border-t border-black/[0.07] dark:border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                <span className="text-[#6B5D5A] dark:text-white/60 tabular-nums">
                  Menampilkan <b className="text-[#181413] dark:text-white">{rabItems.length}</b> kebutuhan anggaran terpilih
                </span>
                <div className="flex items-center gap-2 font-mono tabular-nums">
                  <span className="text-[#6B5D5A] dark:text-white/50 mr-1">Total Anggaran:</span>
                  <span className="font-black text-[#5C110F] dark:text-[#E89B98] text-sm">
                    {formatRupiah(rabItems.reduce((acc, i) => acc + i.totalPrice, 0))}
                  </span>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* ========================================================================= */}
      {/* MODAL TAMBAH KAS */}
      {/* ========================================================================= */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white dark:bg-[#191414] border border-black/[0.08] dark:border-white/[0.1] rounded-[24px] shadow-2xl p-6 relative">
            <div className="flex items-center justify-between pb-4 border-b border-black/[0.07] dark:border-white/[0.08]">
              <h3 className="text-base font-black text-[#181413] dark:text-white flex items-center gap-2">
                <PlusCircle className="h-5 w-5 text-[#5C110F] dark:text-[#E89B98]" />
                Catat Transaksi Keuangan
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-full text-[#6B5D5A] dark:text-white/50 hover:text-[#181413] dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitKas} className="mt-4 space-y-4">
              <div>
                <label className="text-xs font-bold text-[#181413]/80 dark:text-white/80 block mb-1.5">Pilih Akun / Dompet</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormAccount("CASH")}
                    className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border transition cursor-pointer ${
                      formAccount === "CASH"
                        ? "bg-[#181413] dark:bg-[#5C110F] text-white border-transparent shadow-xs"
                        : "bg-[#F7F5F2] dark:bg-[#221B1A] text-[#6B5D5A] dark:text-white/60 border-black/[0.08] dark:border-white/[0.1]"
                    }`}
                  >
                    <Coins className="h-4 w-4" />
                    Kas Tunai (Cash)
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormAccount("QRIS")}
                    className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border transition cursor-pointer ${
                      formAccount === "QRIS"
                        ? "bg-[#181413] dark:bg-[#5C110F] text-white border-transparent shadow-xs"
                        : "bg-[#F7F5F2] dark:bg-[#221B1A] text-[#6B5D5A] dark:text-white/60 border-black/[0.08] dark:border-white/[0.1]"
                    }`}
                  >
                    <QrCode className="h-4 w-4" />
                    Saldo QRIS
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#181413]/80 dark:text-white/80 block mb-1.5">Tipe Mutasi</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormType("MASUK")}
                    className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border transition cursor-pointer ${
                      formType === "MASUK"
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40"
                        : "bg-[#F7F5F2] dark:bg-[#221B1A] text-[#6B5D5A] dark:text-white/60 border-black/[0.08] dark:border-white/[0.1]"
                    }`}
                  >
                    <ArrowDownLeft className="h-4 w-4" />
                    Pemasukan (Masuk)
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormType("KELUAR")}
                    className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border transition cursor-pointer ${
                      formType === "KELUAR"
                        ? "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/40"
                        : "bg-[#F7F5F2] dark:bg-[#221B1A] text-[#6B5D5A] dark:text-white/60 border-black/[0.08] dark:border-white/[0.1]"
                    }`}
                  >
                    <ArrowUpRight className="h-4 w-4" />
                    Pengeluaran (Keluar)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#181413]/80 dark:text-white/80 block mb-1.5">Tanggal</label>
                  <input
                    type="date"
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#221B1A] border border-black/[0.1] dark:border-white/[0.12] text-xs text-[#181413] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#181413]/80 dark:text-white/80 block mb-1.5">Kategori</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#221B1A] border border-black/[0.1] dark:border-white/[0.12] text-xs text-[#181413] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                  >
                    <option value="PENJUALAN">Penjualan Minuman</option>
                    <option value="BAHAN_BAKU">Bahan Baku</option>
                    <option value="PACKAGING">Packaging & Botol</option>
                    <option value="OPERASIONAL">Operasional</option>
                    <option value="PINDAH_SALDO">Pindah Saldo</option>
                    <option value="MODAL">Modal / Refund</option>
                    <option value="LAINNYA">Lainnya / Tip</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#181413]/80 dark:text-white/80 block mb-1.5">Nama Transaksi / Barang</label>
                <input
                  type="text"
                  placeholder="Misal: Susu Diamond, Lets Brew, Pendapatan, dll."
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#221B1A] border border-black/[0.1] dark:border-white/[0.12] text-xs text-[#181413] dark:text-white placeholder:text-[#6B5D5A]/60 dark:placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#181413]/80 dark:text-white/80 block mb-1.5">Nominal (Rp)</label>
                <input
                  type="number"
                  placeholder="0"
                  value={formAmount}
                  onChange={(e) => setFormAmount(e.target.value)}
                  required
                  min="1"
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#221B1A] border border-black/[0.1] dark:border-white/[0.12] text-sm text-[#181413] dark:text-white placeholder:text-[#6B5D5A]/60 dark:placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F] font-mono tabular-nums"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#181413]/80 dark:text-white/80 block mb-1.5">Kasir / Penanggung Jawab</label>
                <input
                  type="text"
                  placeholder="Misal: Revan, Raihan, Febri"
                  value={formCashier}
                  onChange={(e) => setFormCashier(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#221B1A] border border-black/[0.1] dark:border-white/[0.12] text-xs text-[#181413] dark:text-white placeholder:text-[#6B5D5A]/60 dark:placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#181413]/80 dark:text-white/80 block mb-1.5">Keterangan Tambahan (Opsional)</label>
                <input
                  type="text"
                  placeholder="Misal: MOKAKU 2026, Pindah ke Cash, Restock"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#221B1A] border border-black/[0.1] dark:border-white/[0.12] text-xs text-[#181413] dark:text-white placeholder:text-[#6B5D5A]/60 dark:placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                />
              </div>

              <div className="pt-3 border-t border-black/[0.07] dark:border-white/[0.08] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-[#F7F5F2] dark:bg-[#221B1A] hover:bg-[#EFECE8] dark:hover:bg-white/10 text-[#181413] dark:text-white/80 text-xs font-bold transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-[#5C110F] hover:bg-[#751714] text-white font-bold text-xs shadow-xs transition disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? "Menyimpan..." : "Simpan Mutasi"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL TAMBAH RAB */}
      {/* ========================================================================= */}
      {isRabModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white dark:bg-[#191414] border border-black/[0.08] dark:border-white/[0.1] rounded-[24px] shadow-2xl p-6 relative">
            <div className="flex items-center justify-between pb-4 border-b border-black/[0.07] dark:border-white/[0.08]">
              <h3 className="text-base font-black text-[#181413] dark:text-white flex items-center gap-2">
                <PlusCircle className="h-5 w-5 text-[#5C110F] dark:text-[#E89B98]" />
                Tambah Rencana Anggaran (RAB)
              </h3>
              <button
                onClick={() => setIsRabModalOpen(false)}
                className="p-1.5 rounded-full text-[#6B5D5A] dark:text-white/50 hover:text-[#181413] dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitRab} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#181413]/80 dark:text-white/80 block mb-1.5">Bulan Anggaran</label>
                  <select
                    value={formRabMonth}
                    onChange={(e) => setFormRabMonth(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#221B1A] border border-black/[0.1] dark:border-white/[0.12] text-xs text-[#181413] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                  >
                    <option value="MEI 2026">MEI 2026</option>
                    <option value="JUNI 2026">JUNI 2026</option>
                    <option value="JULI 2026">JULI 2026</option>
                    <option value="AGUSTUS 2026">AGUSTUS 2026</option>
                    <option value="SEPTEMBER 2026">SEPTEMBER 2026</option>
                    <option value="OKTOBER 2026">OKTOBER 2026</option>
                    <option value="NOVEMBER 2026">NOVEMBER 2026</option>
                    <option value="DESEMBER 2026">DESEMBER 2026</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-[#181413]/80 dark:text-white/80 block mb-1.5">Sumber Dana / Uang</label>
                  <select
                    value={formRabFundedBy}
                    onChange={(e) => setFormRabFundedBy(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#221B1A] border border-black/[0.1] dark:border-white/[0.12] text-xs text-[#181413] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                  >
                    <option value="DCC">DCC (Kas Internal)</option>
                    <option value="Revan">Revan</option>
                    <option value="Febri">Febri</option>
                    <option value="Raihan">Raihan</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#181413]/80 dark:text-white/80 block mb-1.5">Nama Barang / Kebutuhan</label>
                <input
                  type="text"
                  placeholder="Misal: Cup Injection, Kopi Eclipse, Stand Akrilik"
                  value={formRabName}
                  onChange={(e) => setFormRabName(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#221B1A] border border-black/[0.1] dark:border-white/[0.12] text-xs text-[#181413] dark:text-white placeholder:text-[#6B5D5A]/60 dark:placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#181413]/80 dark:text-white/80 block mb-1.5">Qty (Jumlah)</label>
                  <input
                    type="number"
                    step="any"
                    value={formRabQty}
                    onChange={(e) => setFormRabQty(e.target.value)}
                    required
                    min="0.1"
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#221B1A] border border-black/[0.1] dark:border-white/[0.12] text-sm text-[#181413] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F] font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#181413]/80 dark:text-white/80 block mb-1.5">Satuan</label>
                  <input
                    type="text"
                    placeholder="Pcs, Pack, Kg, L, Roll"
                    value={formRabUnit}
                    onChange={(e) => setFormRabUnit(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#221B1A] border border-black/[0.1] dark:border-white/[0.12] text-xs text-[#181413] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#181413]/80 dark:text-white/80 block mb-1.5">Harga Satuan (Rp)</label>
                <input
                  type="number"
                  placeholder="0"
                  value={formRabUnitPrice}
                  onChange={(e) => setFormRabUnitPrice(e.target.value)}
                  required
                  min="1"
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#221B1A] border border-black/[0.1] dark:border-white/[0.12] text-sm text-[#181413] dark:text-white placeholder:text-[#6B5D5A]/60 dark:placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F] font-mono tabular-nums"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#181413]/80 dark:text-white/80 block mb-1.5">Keterangan / Spesifikasi</label>
                <input
                  type="text"
                  placeholder="Misal: Per Pack 25 Pcs, Ukuran 120x60x70"
                  value={formRabNotes}
                  onChange={(e) => setFormRabNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#221B1A] border border-black/[0.1] dark:border-white/[0.12] text-xs text-[#181413] dark:text-white placeholder:text-[#6B5D5A]/60 dark:placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F]"
                />
              </div>

              <div className="pt-3 border-t border-black/[0.07] dark:border-white/[0.08] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsRabModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-[#F7F5F2] dark:bg-[#221B1A] hover:bg-[#EFECE8] dark:hover:bg-white/10 text-[#181413] dark:text-white/80 text-xs font-bold transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingRab}
                  className="px-4 py-2 rounded-xl bg-[#5C110F] hover:bg-[#751714] text-white font-bold text-xs shadow-xs transition disabled:opacity-50 cursor-pointer"
                >
                  {submittingRab ? "Menyimpan..." : "Simpan Item RAB"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
