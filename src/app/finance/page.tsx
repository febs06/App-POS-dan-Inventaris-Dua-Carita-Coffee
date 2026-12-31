"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { formatRupiah, formatDate } from "@/lib/format";
import {
  Lock,
  PlusCircle,
  Search,
  Trash2,
  FileSpreadsheet,
  Coins,
  QrCode,
  ArrowDownLeft,
  ArrowUpRight,
  ChevronDown,
  X,
  User,
} from "lucide-react";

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

const DARK_OPTION_STYLE = { backgroundColor: "#2B0707", color: "#FBF7F4" };

const CATEGORY_LABELS: Record<string, { label: string; cls: string }> = {
  PENJUALAN: { label: "Penjualan", cls: "bg-emerald-500/20 text-emerald-200 border-emerald-400/30" },
  BAHAN_BAKU: { label: "Bahan Baku", cls: "bg-amber-500/20 text-amber-200 border-amber-400/30" },
  PACKAGING: { label: "Packaging", cls: "bg-purple-500/20 text-purple-200 border-purple-400/30" },
  OPERASIONAL: { label: "Operasional", cls: "bg-sky-500/20 text-sky-200 border-sky-400/30" },
  PINDAH_SALDO: { label: "Pindah Saldo", cls: "bg-cyan-500/20 text-cyan-200 border-cyan-400/30" },
  MODAL: { label: "Modal / Refund", cls: "bg-rose-500/20 text-rose-200 border-rose-400/30" },
  LAINNYA: { label: "Lainnya", cls: "bg-white/10 text-white/80 border-white/15" },
};

const MONTH_NAMES_UPPER = [
  "JANUARI", "FEBRUARI", "MARET", "APRIL", "MEI", "JUNI",
  "JULI", "AGUSTUS", "SEPTEMBER", "OKTOBER", "NOVEMBER", "DESEMBER",
];

function getLocalDateString(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getCurrentRabMonth(): string {
  const d = new Date();
  return `${MONTH_NAMES_UPPER[d.getMonth()]} ${d.getFullYear()}`;
}

function downloadCsvBlob(filename: string, headers: string[], rows: (string | number)[][]) {
  const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function FinancePage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);

  // In-page RBAC authorization guard
  useEffect(() => {
    try {
      const saved =
        sessionStorage.getItem("active_cashier") ||
        localStorage.getItem("active_cashier");
      if (saved) {
        const parsed = JSON.parse(saved);
        setCurrentUser(parsed);
        const role = parsed?.role?.trim().toUpperCase();
        if (role !== "OWNER" && role !== "MANAGER") {
          setIsAuthorized(false);
          router.replace("/pos");
          return;
        }
        if (parsed?.name) setFormCashier(parsed.name);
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

  const [activeMode, setActiveMode] = useState<"ledger" | "rab">("ledger");

  // --- ARUS KAS STATE ---
  const [records, setRecords] = useState<CashRecord[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loadingRecords, setLoadingRecords] = useState(true);
  const [loadingMoreRecords, setLoadingMoreRecords] = useState(false);
  const [hasMoreRecords, setHasMoreRecords] = useState(false);
  const [totalFilteredRecords, setTotalFilteredRecords] = useState(0);
  const [selectedAccount, setSelectedAccount] = useState<"all" | "CASH" | "QRIS">("all");
  const [selectedMonth, setSelectedMonth] = useState("all");
  const [selectedType, setSelectedType] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedCashId, setExpandedCashId] = useState<string | null>(null);

  const monthTabs = summary?.availableMonths?.length
    ? summary.availableMonths
    : [{ label: "Semua Bulan", value: "all" }];

  // Modal Kas State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formAccount, setFormAccount] = useState<"CASH" | "QRIS">("CASH");
  const [formDate, setFormDate] = useState(() => getLocalDateString());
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
  const [expandedRabId, setExpandedRabId] = useState<string | null>(null);

  const rabMonthTabs = rabSummary?.availableMonths?.length
    ? rabSummary.availableMonths
    : [{ label: "Semua Bulan", value: "all" }];

  // Modal RAB State
  const [isRabModalOpen, setIsRabModalOpen] = useState(false);
  const [formRabMonth, setFormRabMonth] = useState(() => getCurrentRabMonth());
  const [formRabName, setFormRabName] = useState("");
  const [formRabQty, setFormRabQty] = useState("1");
  const [formRabUnit, setFormRabUnit] = useState("Pcs");
  const [formRabUnitPrice, setFormRabUnitPrice] = useState("");
  const [formRabFundedBy, setFormRabFundedBy] = useState("DCC");
  const [formRabNotes, setFormRabNotes] = useState("");
  const [submittingRab, setSubmittingRab] = useState(false);

  // Build filter query params helper
  const buildCashFilterParams = () => {
    const params = new URLSearchParams();
    if (selectedAccount !== "all") params.append("account", selectedAccount);
    if (selectedMonth !== "all") params.append("month", selectedMonth);
    if (selectedType !== "all") params.append("type", selectedType);
    if (selectedCategory !== "all") params.append("category", selectedCategory);
    if (searchQuery.trim()) params.append("search", searchQuery.trim());
    return params;
  };

  // Load cashflow records (server-side paginated: 50 newest rows first)
  const fetchRecords = async (options?: { append?: boolean; loadAll?: boolean }) => {
    const isAppend = Boolean(options?.append);
    const loadAll = Boolean(options?.loadAll);
    try {
      if (isAppend || loadAll) setLoadingMoreRecords(true);
      else setLoadingRecords(true);

      const params = buildCashFilterParams();
      params.append("order", "desc");
      if (!loadAll) {
        params.append("limit", "50");
        params.append("offset", String(isAppend ? records.length : 0));
      }

      const res = await fetch(`/api/cashflow?${params.toString()}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Gagal memuat arus kas");
      const data = await res.json();
      if (data && data.records) {
        if (isAppend) {
          setRecords((prev) => {
            const seen = new Set(prev.map((r) => r.id));
            const next = data.records.filter((r: CashRecord) => !seen.has(r.id));
            return [...prev, ...next];
          });
        } else {
          setRecords(data.records);
        }
        setSummary(data.summary);
        setTotalFilteredRecords(data.pagination?.total ?? data.summary?.totalTransactions ?? data.records.length);
        setHasMoreRecords(Boolean(data.pagination?.hasMore));
      }
    } catch (err) {
      console.error("Failed to load cashflow records:", err);
    } finally {
      setLoadingRecords(false);
      setLoadingMoreRecords(false);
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

      const res = await fetch(`/api/rab?${params.toString()}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Gagal memuat RAB");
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
    if (isAuthorized) fetchRecords();
  }, [isAuthorized, selectedAccount, selectedMonth, selectedType, selectedCategory, searchQuery]);

  useEffect(() => {
    if (isAuthorized) fetchRabItems();
  }, [isAuthorized, selectedRabMonth, selectedFunder, rabSearchQuery]);

  // Server already sends newest-first batch (50 rows per page)
  const displayRecords = records;

  // Filtered subtotals (accurate from server groupBy even when paginated)
  const filteredSubtotals = useMemo(() => {
    return {
      masuk: summary?.totalMasuk ?? 0,
      keluar: summary?.totalKeluar ?? 0,
      net: summary?.netCashFlow ?? 0,
    };
  }, [summary]);

  // Dynamic funder options from DB + standard names
  const funderEntries = useMemo(() => {
    const totals: Record<string, number> = rabSummary?.funderTotals || {};
    const counts: Record<string, number> = rabSummary?.funderCounts || {};
    return Object.entries(totals).map(([name, total]) => ({
      name,
      total: Number(total) || 0,
      count: Number(counts[name]) || 0,
    }));
  }, [rabSummary]);

  const rabMonthOptions = useMemo(() => {
    return rabMonthTabs.filter((t: any) => t.value !== "all");
  }, [rabMonthTabs]);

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
        const err = await res.json().catch(() => ({}));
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
        const err = await res.json().catch(() => ({}));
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

  // Handle Delete Kas (shows error on !res.ok)
  const handleDeleteKas = async (id: string, name: string) => {
    if (!confirm(`Hapus catatan: "${name}"?`)) return;
    try {
      const res = await fetch(`/api/cashflow?id=${id}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.error || "Gagal menghapus catatan kas.");
        return;
      }
      fetchRecords();
    } catch (err) {
      console.error(err);
      alert("Terjadi kesalahan jaringan saat menghapus catatan kas.");
    }
  };

  // Handle Delete RAB (shows error on !res.ok)
  const handleDeleteRab = async (id: string, name: string) => {
    if (!confirm(`Hapus item RAB: "${name}"?`)) return;
    try {
      const res = await fetch(`/api/rab?id=${id}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.error || "Gagal menghapus item RAB.");
        return;
      }
      fetchRabItems();
    } catch (err) {
      console.error(err);
      alert("Terjadi kesalahan jaringan saat menghapus item RAB.");
    }
  };

  // Export Kas to CSV (fetch all filtered rows from server, safe Blob download)
  const handleExportKasCSV = async () => {
    try {
      const params = buildCashFilterParams();
      params.append("order", "asc");
      const res = await fetch(`/api/cashflow?${params.toString()}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Gagal mengambil data lengkap untuk ekspor CSV.");
      const data = await res.json();
      const exportRows: CashRecord[] = Array.isArray(data?.records) ? data.records : [];
      if (!exportRows.length) return alert("Tidak ada data untuk diekspor");

      const headers = [
        "No",
        "Akun",
        "Tanggal",
        "Nama Transaksi",
        "Kategori",
        "Kas Masuk",
        "Kas Keluar",
        "Saldo Berjalan",
        "Kasir / PJ",
        "Keterangan",
      ];
      const rows = exportRows.map((r) => [
        r.seqNo ?? "-",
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
      const accountName =
        selectedAccount === "CASH"
          ? "Kas_Tunai"
          : selectedAccount === "QRIS"
          ? "Saldo_QRIS"
          : "Semua_Akun";
      const periodLabel = selectedMonth !== "all" ? selectedMonth : "Lengkap";
      downloadCsvBlob(`Buku_Keuangan_${accountName}_${periodLabel}.csv`, headers, rows);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Gagal mengekspor CSV.");
    }
  };

  // Export RAB to CSV (safe Blob download)
  const handleExportRabCSV = () => {
    if (!rabItems.length) return alert("Tidak ada data RAB untuk diekspor");
    const headers = [
      "No",
      "Bulan",
      "Nama Barang / Kebutuhan",
      "Qty",
      "Satuan",
      "Harga Satuan",
      "Jumlah Total",
      "Sumber Dana",
      "Status",
      "Keterangan",
    ];
    const rows = rabItems.map((r) => [
      r.seqNo ?? "-",
      r.month,
      `"${r.name.replace(/"/g, '""')}"`,
      r.qty,
      r.unit || "-",
      r.unitPrice,
      r.totalPrice,
      `"${(r.fundedBy || "DCC").replace(/"/g, '""')}"`,
      r.status || "PLANNED",
      `"${(r.notes || "").replace(/"/g, '""')}"`,
    ]);
    const periodLabel =
      selectedRabMonth !== "all" ? selectedRabMonth.replace(/\s+/g, "_") : "Lengkap";
    downloadCsvBlob(`RAB_Dua_Carita_${periodLabel}.csv`, headers, rows);
  };

  // RBAC denied state
  if (isAuthorized === false || currentUser?.role === "KASIR") {
    return (
      <div
        className="-mx-4 -mt-6 -mb-20 px-4 pt-12 pb-28 sm:-mx-6 md:-mx-8 md:-mt-7 md:-mb-8 min-h-[calc(100vh-56px)] flex items-start justify-center text-[#FBF7F4]"
        style={{
          background:
            "radial-gradient(ellipse 90% 70% at 22% 12%, #5E1210 0%, #340908 48%, #210505 100%)",
        }}
      >
        <div className="p-8 text-center bg-[#1C0505]/75 backdrop-blur-md rounded-xl border border-white/15 space-y-4 max-w-md w-full">
          <div className="h-12 w-12 rounded-lg bg-rose-500/20 text-rose-200 flex items-center justify-center mx-auto border border-rose-400/30">
            <Lock className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-bold text-[#FBF7F4]">
            Akses Terbatas: Khusus Owner / Admin
          </h2>
          <p className="text-xs text-white/65 leading-relaxed">
            Akun kasir tidak diizinkan mengakses buku kas, keuangan, dan rencana anggaran biaya.
          </p>
          <button
            type="button"
            onClick={() => router.push("/pos")}
            className="px-5 py-2.5 rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] font-bold text-xs transition cursor-pointer"
          >
            Kembali ke Kasir POS
          </button>
        </div>
      </div>
    );
  }

  if (isAuthorized === null) return null;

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
        <h1 className="font-bold text-lg sm:text-xl text-[#FBF7F4] tracking-tight whitespace-nowrap">
          Buku Kas &amp; Keuangan
        </h1>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={activeMode === "ledger" ? handleExportKasCSV : handleExportRabCSV}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-[#FBF7F4] font-semibold text-xs transition cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-300" />
            <span>CSV</span>
          </button>

          {activeMode === "ledger" ? (
            <button
              type="button"
              onClick={() => {
                setFormAccount(selectedAccount === "QRIS" ? "QRIS" : "CASH");
                setFormDate(getLocalDateString());
                setIsModalOpen(true);
              }}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-[#F5EDE8] active:scale-95 text-[#4C0908] font-bold text-xs transition cursor-pointer whitespace-nowrap"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span>Catat Kas</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsRabModalOpen(true)}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-[#F5EDE8] active:scale-95 text-[#4C0908] font-bold text-xs transition cursor-pointer whitespace-nowrap"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span>Item RAB</span>
            </button>
          )}
        </div>
      </div>

      {/* Unified Hairline Stat Strip */}
      {activeMode === "ledger" ? (
        <div className="grid grid-cols-3 py-3 border-b border-white/15 divide-x divide-white/10">
          <div className="pr-3 min-w-0">
            <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider">
              Total Likuiditas
            </div>
            <div className="text-sm sm:text-base font-bold text-[#FFFFFF] mt-0.5 tabular-nums truncate">
              {formatRupiah(summary?.totalLiquidity ?? 0)}
            </div>
          </div>

          <div className="px-3 sm:px-4 min-w-0">
            <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider">
              Kas Tunai
            </div>
            <div className="text-sm sm:text-base font-bold text-emerald-300 mt-0.5 tabular-nums truncate">
              {formatRupiah(summary?.cashBalance ?? 0)}
            </div>
          </div>

          <div className="pl-3 sm:pl-4 min-w-0">
            <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider">
              Saldo QRIS
            </div>
            <div className="text-sm sm:text-base font-bold text-cyan-300 mt-0.5 tabular-nums truncate">
              {formatRupiah(summary?.qrisBalance ?? 0)}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-3 py-3 border-b border-white/15 divide-x divide-white/10">
          <div className="pr-3 min-w-0">
            <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider">
              Total Anggaran
            </div>
            <div className="text-sm sm:text-base font-bold text-[#FFFFFF] mt-0.5 tabular-nums truncate">
              {formatRupiah(rabSummary?.grandTotal ?? 0)}
            </div>
          </div>

          <div className="px-3 sm:px-4 min-w-0">
            <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider">
              Realisasi
            </div>
            <div className="text-sm sm:text-base font-bold text-emerald-300 mt-0.5 tabular-nums truncate">
              {formatRupiah(rabSummary?.realizedTotal ?? 0)}
            </div>
          </div>

          <div className="pl-3 sm:pl-4 min-w-0">
            <div className="text-[10px] font-semibold text-white/55 uppercase tracking-wider">
              Rencana
            </div>
            <div className="text-sm sm:text-base font-bold text-[#F5C6C0] mt-0.5 tabular-nums truncate">
              {formatRupiah(rabSummary?.plannedTotal ?? 0)}
            </div>
          </div>
        </div>
      )}

      {/* Editorial Underline Tabs */}
      <div className="grid grid-cols-2 sm:flex sm:w-fit items-center gap-4 sm:gap-6 border-b border-white/15">
        <button
          type="button"
          onClick={() => setActiveMode("ledger")}
          className={`pb-2.5 text-xs border-b-2 transition flex items-center justify-center whitespace-nowrap cursor-pointer ${
            activeMode === "ledger"
              ? "border-white text-white font-bold"
              : "border-transparent text-white/60 hover:text-white font-medium"
          }`}
        >
          <span className="sm:hidden">Arus Kas</span>
          <span className="hidden sm:inline">Arus Kas (Cash &amp; QRIS)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveMode("rab")}
          className={`pb-2.5 text-xs border-b-2 transition flex items-center justify-center whitespace-nowrap cursor-pointer ${
            activeMode === "rab"
              ? "border-white text-white font-bold"
              : "border-transparent text-white/60 hover:text-white font-medium"
          }`}
        >
          <span className="sm:hidden">RAB</span>
          <span className="hidden sm:inline">Rencana Anggaran (RAB)</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* MODE 1: ARUS KAS */}
      {/* ========================================================================= */}
      {activeMode === "ledger" && (
        <div className="space-y-4">
          {/* Account Switcher & Filters */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="grid grid-cols-3 sm:flex items-center gap-1 p-0.5 rounded-lg bg-black/25 border border-white/15">
                {(["all", "CASH", "QRIS"] as const).map((acct) => (
                  <button
                    key={acct}
                    type="button"
                    onClick={() => setSelectedAccount(acct)}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                      selectedAccount === acct
                        ? "bg-white text-[#4C0908] font-bold"
                        : "text-white/70 hover:text-white"
                    }`}
                  >
                    {acct === "all" ? "Semua" : acct}
                  </button>
                ))}
              </div>

              <select
                aria-label="Pilih bulan arus kas"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-white/[0.08] border border-white/20 text-xs text-[#FBF7F4] font-semibold focus:outline-none focus:ring-2 focus:ring-white/25 cursor-pointer"
              >
                {monthTabs.map((tab: any) => (
                  <option key={tab.value} value={tab.value} style={DARK_OPTION_STYLE}>
                    {tab.label}
                  </option>
                ))}
              </select>

              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-white/[0.08] border border-white/20 text-xs text-[#FBF7F4] font-semibold focus:outline-none focus:ring-2 focus:ring-white/25 cursor-pointer"
              >
                <option value="all" style={DARK_OPTION_STYLE}>Masuk/Keluar</option>
                <option value="MASUK" style={DARK_OPTION_STYLE}>Pemasukan</option>
                <option value="KELUAR" style={DARK_OPTION_STYLE}>Pengeluaran</option>
              </select>

              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-white/[0.08] border border-white/20 text-xs text-[#FBF7F4] font-semibold focus:outline-none focus:ring-2 focus:ring-white/25 cursor-pointer"
              >
                <option value="all" style={DARK_OPTION_STYLE}>Semua Kategori</option>
                <option value="PENJUALAN" style={DARK_OPTION_STYLE}>Penjualan</option>
                <option value="BAHAN_BAKU" style={DARK_OPTION_STYLE}>Bahan Baku</option>
                <option value="PACKAGING" style={DARK_OPTION_STYLE}>Packaging</option>
                <option value="OPERASIONAL" style={DARK_OPTION_STYLE}>Operasional</option>
                <option value="PINDAH_SALDO" style={DARK_OPTION_STYLE}>Pindah Saldo</option>
                <option value="MODAL" style={DARK_OPTION_STYLE}>Modal / Refund</option>
                <option value="LAINNYA" style={DARK_OPTION_STYLE}>Lainnya</option>
              </select>
            </div>

            <div className="relative w-full lg:w-64">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-white/45" />
              <input
                type="text"
                placeholder="Cari transaksi, kasir..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-white/[0.06] border border-white/15 text-xs text-[#FBF7F4] placeholder:text-white/45 focus:outline-none focus:ring-2 focus:ring-white/25"
              />
            </div>
          </div>

          {/* Filtered Subtotal Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/65 tabular-nums px-1">
            <span>
              Menampilkan <strong className="text-white">{displayRecords.length}</strong> dari{" "}
              <strong className="text-white">{totalFilteredRecords}</strong> transaksi (terbaru di atas)
            </span>
            <div className="flex flex-wrap items-center gap-3 font-mono">
              <span>
                Masuk: <strong className="text-emerald-300">{formatRupiah(filteredSubtotals.masuk)}</strong>
              </span>
              <span>
                Keluar: <strong className="text-rose-300">{formatRupiah(filteredSubtotals.keluar)}</strong>
              </span>
              <span>
                Net:{" "}
                <strong className={filteredSubtotals.net >= 0 ? "text-emerald-300" : "text-rose-300"}>
                  {formatRupiah(filteredSubtotals.net)}
                </strong>
              </span>
            </div>
          </div>

          {/* Compact Per-Row List */}
          {loadingRecords ? (
            <div className="py-12 text-center text-xs text-white/65">
              Memuat catatan pembukuan...
            </div>
          ) : records.length === 0 ? (
            <div className="py-12 px-4 text-center text-xs text-white/65 bg-[#1C0505]/50 rounded-xl border border-dashed border-white/20">
              Tidak ada transaksi yang sesuai filter.
            </div>
          ) : (
            <>
              <div className="bg-[#1C0505]/65 backdrop-blur-sm border border-white/15 rounded-xl divide-y divide-white/10 overflow-hidden">
                {displayRecords.map((r) => {
                  const cat = CATEGORY_LABELS[r.category] || CATEGORY_LABELS.LAINNYA;
                  const isMasuk = r.type === "MASUK";
                  const isExpanded = expandedCashId === r.id;

                  return (
                    <div key={r.id} className="hover:bg-white/[0.02] transition">
                      <div className="px-4 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-2 md:gap-3">
                        {/* Left: Name + Date + Category */}
                        <div className="flex items-start justify-between gap-2 min-w-0 flex-1">
                          <div className="min-w-0">
                            <div className="font-semibold text-xs md:text-sm text-[#FBF7F4] truncate">
                              {r.name}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-white/55 mt-0.5 tabular-nums">
                              <span>{formatDate(r.date)}</span>
                              <span className="text-white/30">&bull;</span>
                              <span
                                className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold border ${
                                  r.account === "CASH"
                                    ? "bg-emerald-500/15 text-emerald-200 border-emerald-400/25"
                                    : "bg-cyan-500/15 text-cyan-200 border-cyan-400/25"
                                }`}
                              >
                                {r.account}
                              </span>
                              <span
                                className={`hidden sm:inline-flex px-1.5 py-0.5 rounded-md text-[10px] font-semibold border ${cat.cls}`}
                              >
                                {cat.label}
                              </span>
                            </div>
                          </div>

                          {/* Mobile amount */}
                          <div className="md:hidden text-right shrink-0 tabular-nums">
                            <div
                              className={`text-xs font-bold font-mono ${
                                isMasuk ? "text-emerald-300" : "text-rose-300"
                              }`}
                            >
                              {isMasuk ? "+" : "-"}
                              {formatRupiah(r.amount)}
                            </div>
                            <div className="text-[10px] text-white/55 font-mono">
                              Saldo {formatRupiah(r.balance)}
                            </div>
                          </div>
                        </div>

                        {/* Desktop Middle (fixed widths for crisp alignment) */}
                        <div className="hidden md:flex items-center gap-4 shrink-0 font-mono tabular-nums text-xs">
                          <span
                            className={`w-28 text-right font-bold whitespace-nowrap ${
                              isMasuk ? "text-emerald-300" : "text-rose-300"
                            }`}
                          >
                            {isMasuk ? "+" : "-"}
                            {formatRupiah(r.amount)}
                          </span>
                          <span className="w-28 text-right font-bold text-[#FFFFFF] whitespace-nowrap">
                            {formatRupiah(r.balance)}
                          </span>
                        </div>

                        {/* Right / Mobile bottom actions */}
                        <div className="flex items-center justify-between md:justify-end gap-1.5 shrink-0">
                          <span
                            className={`sm:hidden inline-flex px-1.5 py-0.5 rounded-md text-[10px] font-semibold border ${cat.cls}`}
                          >
                            {cat.label}
                          </span>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => setExpandedCashId(isExpanded ? null : r.id)}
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
                              onClick={() => handleDeleteKas(r.id, r.name)}
                              className="p-1.5 rounded-lg bg-white/[0.08] hover:bg-rose-500/20 text-white/75 hover:text-rose-200 transition cursor-pointer"
                              title="Hapus Catatan"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="bg-black/25 border-t border-white/10 px-4 py-3 text-xs flex flex-wrap gap-x-6 gap-y-1.5 text-white/75">
                          <div>
                            No. Urut: <strong className="text-white font-mono">#{r.seqNo ?? "-"}</strong>
                          </div>
                          <div>
                            Tipe:{" "}
                            <strong className={isMasuk ? "text-emerald-300" : "text-rose-300"}>
                              {r.type}
                            </strong>
                          </div>
                          <div>
                            Kategori: <strong className="text-white">{cat.label}</strong>
                          </div>
                          {r.cashier && (
                            <div className="inline-flex items-center gap-1">
                              <User className="h-3 w-3 text-[#F5C6C0]" />
                              <span>{r.cashier}</span>
                            </div>
                          )}
                          {r.notes && (
                            <div className="w-full text-[#F5C6C0] italic">
                              Catatan: {r.notes}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Server-Side Pagination Controls */}
              {hasMoreRecords && (
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={loadingMoreRecords}
                    onClick={() => fetchRecords({ append: true })}
                    className="px-4 py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-[#FBF7F4] text-xs font-semibold transition cursor-pointer disabled:opacity-60"
                  >
                    {loadingMoreRecords ? "Memuat..." : "Muat 50 lagi"}
                  </button>
                  <button
                    type="button"
                    disabled={loadingMoreRecords}
                    onClick={() => fetchRecords({ loadAll: true })}
                    className="px-4 py-2 rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] text-xs font-bold transition cursor-pointer disabled:opacity-60"
                  >
                    Semua ({totalFilteredRecords})
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODE 2: RENCANA ANGGARAN BIAYA (RAB) */}
      {/* ========================================================================= */}
      {activeMode === "rab" && (
        <div className="space-y-4">
          {/* Dynamic Funder Summary Strip (only when data exists) */}
          {funderEntries.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedFunder("all")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer whitespace-nowrap ${
                  selectedFunder === "all"
                    ? "bg-white text-[#4C0908] font-bold border-white"
                    : "bg-black/25 text-white/75 border-white/15 hover:text-white"
                }`}
              >
                Semua Dana
              </button>
              {funderEntries.map((f) => (
                <button
                  key={f.name}
                  type="button"
                  onClick={() => setSelectedFunder(selectedFunder === f.name ? "all" : f.name)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer whitespace-nowrap tabular-nums ${
                    selectedFunder === f.name
                      ? "bg-white text-[#4C0908] font-bold border-white"
                      : "bg-black/25 text-white/80 border-white/15 hover:text-white"
                  }`}
                >
                  {f.name}: {formatRupiah(f.total)} ({f.count})
                </button>
              ))}
            </div>
          )}

          {/* Slim Filter & Search */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Pilih bulan RAB"
                value={selectedRabMonth}
                onChange={(e) => setSelectedRabMonth(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-white/[0.08] border border-white/20 text-xs text-[#FBF7F4] font-semibold focus:outline-none focus:ring-2 focus:ring-white/25 cursor-pointer"
              >
                {rabMonthTabs.map((tab: any) => (
                  <option key={tab.value} value={tab.value} style={DARK_OPTION_STYLE}>
                    {tab.label}
                  </option>
                ))}
              </select>

              <span className="text-xs text-white/65 tabular-nums">
                Subtotal filter:{" "}
                <strong className="text-white font-mono">
                  {formatRupiah(rabSummary?.filteredTotal ?? 0)}
                </strong>{" "}
                ({rabItems.length} item)
              </span>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-white/45" />
              <input
                type="text"
                placeholder="Cari item RAB..."
                value={rabSearchQuery}
                onChange={(e) => setRabSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-white/[0.06] border border-white/15 text-xs text-[#FBF7F4] placeholder:text-white/45 focus:outline-none focus:ring-2 focus:ring-white/25"
              />
            </div>
          </div>

          {/* Compact Per-Row RAB List */}
          {loadingRab ? (
            <div className="py-12 text-center text-xs text-white/65">
              Memuat rencana anggaran biaya...
            </div>
          ) : rabItems.length === 0 ? (
            <div className="py-12 px-4 text-center text-xs text-white/65 bg-[#1C0505]/50 rounded-xl border border-dashed border-white/20">
              Tidak ada item RAB yang sesuai filter.
            </div>
          ) : (
            <div className="bg-[#1C0505]/65 backdrop-blur-sm border border-white/15 rounded-xl divide-y divide-white/10 overflow-hidden">
              {rabItems.map((r) => {
                const isExpanded = expandedRabId === r.id;
                const isRealized = r.status === "REALIZED";

                return (
                  <div key={r.id} className="hover:bg-white/[0.02] transition">
                    <div className="px-4 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-2 md:gap-3">
                      <div className="flex items-start justify-between gap-2 min-w-0 flex-1">
                        <div className="min-w-0">
                          <div className="font-semibold text-xs md:text-sm text-[#FBF7F4] truncate">
                            {r.name}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-white/55 mt-0.5 tabular-nums">
                            <span>{r.month}</span>
                            <span className="text-white/30">&bull;</span>
                            <span>
                              {r.qty} {r.unit || "Pcs"} × {formatRupiah(r.unitPrice)}
                            </span>
                            <span className="text-white/30">&bull;</span>
                            <span className="text-[#F5C6C0]">{r.fundedBy || "DCC"}</span>
                          </div>
                        </div>

                        <div className="md:hidden text-right shrink-0 tabular-nums">
                          <div className="text-xs font-bold font-mono text-[#FFFFFF]">
                            {formatRupiah(r.totalPrice)}
                          </div>
                        </div>
                      </div>

                      <div className="hidden md:flex items-center gap-3 shrink-0 text-xs tabular-nums">
                        <span
                          className={`w-[78px] text-center px-2 py-0.5 rounded-md text-[10px] font-semibold border whitespace-nowrap ${
                            isRealized
                              ? "bg-emerald-500/20 text-emerald-200 border-emerald-400/30"
                              : "bg-white/10 text-white/80 border-white/15"
                          }`}
                        >
                          {isRealized ? "Realisasi" : "Rencana"}
                        </span>
                        <span className="w-28 text-right font-mono font-bold text-[#FFFFFF] whitespace-nowrap">
                          {formatRupiah(r.totalPrice)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between md:justify-end gap-1.5 shrink-0">
                        <span
                          className={`md:hidden inline-flex px-1.5 py-0.5 rounded-md text-[10px] font-semibold border ${
                            isRealized
                              ? "bg-emerald-500/20 text-emerald-200 border-emerald-400/30"
                              : "bg-white/10 text-white/80 border-white/15"
                          }`}
                        >
                          {isRealized ? "Realisasi" : "Rencana"}
                        </span>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setExpandedRabId(isExpanded ? null : r.id)}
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
                            onClick={() => handleDeleteRab(r.id, r.name)}
                            className="p-1.5 rounded-lg bg-white/[0.08] hover:bg-rose-500/20 text-white/75 hover:text-rose-200 transition cursor-pointer"
                            title="Hapus Item RAB"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="bg-black/25 border-t border-white/10 px-4 py-3 text-xs flex flex-wrap gap-x-6 gap-y-1.5 text-white/75">
                        <div>
                          Bulan: <strong className="text-white">{r.month}</strong>
                        </div>
                        <div>
                          Sumber Dana: <strong className="text-[#F5C6C0]">{r.fundedBy || "DCC"}</strong>
                        </div>
                        <div className="tabular-nums">
                          Harga Satuan: <strong className="text-white">{formatRupiah(r.unitPrice)}</strong>
                        </div>
                        {r.notes && (
                          <div className="w-full text-[#F5C6C0] italic">
                            Keterangan: {r.notes}
                          </div>
                        )}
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
      {/* MODAL TAMBAH KAS (Oxblood #3f0e0b with sticky header & footer) */}
      {/* ========================================================================= */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="w-full max-w-md bg-[#3f0e0b] text-[#FBF7F4] border border-white/15 rounded-xl shadow-[0_30px_80px_rgba(0,0,0,0.6)] max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/15 bg-black/20 shrink-0">
              <h3 className="text-base font-bold text-[#FBF7F4] flex items-center gap-2">
                <PlusCircle className="h-4 w-4 text-[#F5C6C0]" />
                Catat Transaksi Keuangan
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-white/65 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitKas} className="flex flex-col flex-1 min-h-0">
              <div className="p-5 overflow-y-auto flex-1 space-y-4">
                <div>
                  <label className="text-[11px] font-semibold text-white/75 block mb-1.5">
                    Pilih Akun / Dompet
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setFormAccount("CASH")}
                      className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border transition cursor-pointer whitespace-nowrap ${
                        formAccount === "CASH"
                          ? "bg-white text-[#4C0908] border-white"
                          : "bg-white/[0.06] text-white/70 border-white/15 hover:text-white"
                      }`}
                    >
                      <Coins className="h-3.5 w-3.5" />
                      Kas Tunai
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormAccount("QRIS")}
                      className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border transition cursor-pointer whitespace-nowrap ${
                        formAccount === "QRIS"
                          ? "bg-white text-[#4C0908] border-white"
                          : "bg-white/[0.06] text-white/70 border-white/15 hover:text-white"
                      }`}
                    >
                      <QrCode className="h-3.5 w-3.5" />
                      Saldo QRIS
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-white/75 block mb-1.5">
                    Tipe Mutasi
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setFormType("MASUK")}
                      className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border transition cursor-pointer whitespace-nowrap ${
                        formType === "MASUK"
                          ? "bg-emerald-600 text-white border-emerald-500"
                          : "bg-white/[0.06] text-white/70 border-white/15 hover:text-white"
                      }`}
                    >
                      <ArrowDownLeft className="h-3.5 w-3.5" />
                      Pemasukan
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormType("KELUAR")}
                      className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border transition cursor-pointer whitespace-nowrap ${
                        formType === "KELUAR"
                          ? "bg-rose-600 text-white border-rose-500"
                          : "bg-white/[0.06] text-white/70 border-white/15 hover:text-white"
                      }`}
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" />
                      Pengeluaran
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-white/75 block mb-1">
                      Tanggal
                    </label>
                    <input
                      type="date"
                      value={formDate}
                      onChange={(e) => setFormDate(e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-lg bg-white/[0.08] border border-white/15 text-xs text-[#FBF7F4] [color-scheme:dark] focus:outline-none focus:ring-2 focus:ring-white/25"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-white/75 block mb-1">
                      Kategori
                    </label>
                    <select
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-white/[0.08] border border-white/15 text-xs text-[#FBF7F4] focus:outline-none focus:ring-2 focus:ring-white/25"
                    >
                      <option value="PENJUALAN" style={DARK_OPTION_STYLE}>Penjualan</option>
                      <option value="BAHAN_BAKU" style={DARK_OPTION_STYLE}>Bahan Baku</option>
                      <option value="PACKAGING" style={DARK_OPTION_STYLE}>Packaging</option>
                      <option value="OPERASIONAL" style={DARK_OPTION_STYLE}>Operasional</option>
                      <option value="PINDAH_SALDO" style={DARK_OPTION_STYLE}>Pindah Saldo</option>
                      <option value="MODAL" style={DARK_OPTION_STYLE}>Modal / Refund</option>
                      <option value="LAINNYA" style={DARK_OPTION_STYLE}>Lainnya</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-white/75 block mb-1">
                    Nama Transaksi *
                  </label>
                  <input
                    type="text"
                    placeholder="Misal: Susu Diamond, Pendapatan Booth"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-lg bg-white/[0.08] border border-white/15 text-xs text-[#FBF7F4] placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-white/25"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-white/75 block mb-1">
                      Nominal (Rp) *
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="any"
                      placeholder="0"
                      value={formAmount}
                      onChange={(e) => setFormAmount(e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-lg bg-white/[0.08] border border-white/15 text-xs font-bold font-mono text-[#FBF7F4] placeholder:text-white/40 tabular-nums focus:outline-none focus:ring-2 focus:ring-white/25"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-white/75 block mb-1">
                      Kasir / PJ
                    </label>
                    <input
                      type="text"
                      placeholder="Nama kasir"
                      value={formCashier}
                      onChange={(e) => setFormCashier(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-white/[0.08] border border-white/15 text-xs text-[#FBF7F4] placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-white/25"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-white/75 block mb-1">
                    Catatan (Opsional)
                  </label>
                  <input
                    type="text"
                    placeholder="Keterangan tambahan..."
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white/[0.08] border border-white/15 text-xs text-[#FBF7F4] placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-white/25"
                  />
                </div>
              </div>

              <div className="px-5 py-3.5 border-t border-white/15 bg-black/20 shrink-0 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-[#FBF7F4] text-xs font-semibold transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] font-bold text-xs transition disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? "Menyimpan..." : "Simpan Mutasi"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL TAMBAH RAB (Oxblood #3f0e0b with sticky header & footer) */}
      {/* ========================================================================= */}
      {isRabModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="w-full max-w-md bg-[#3f0e0b] text-[#FBF7F4] border border-white/15 rounded-xl shadow-[0_30px_80px_rgba(0,0,0,0.6)] max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/15 bg-black/20 shrink-0">
              <h3 className="text-base font-bold text-[#FBF7F4] flex items-center gap-2">
                <PlusCircle className="h-4 w-4 text-[#F5C6C0]" />
                Tambah Rencana Anggaran (RAB)
              </h3>
              <button
                type="button"
                onClick={() => setIsRabModalOpen(false)}
                className="p-1.5 rounded-lg text-white/65 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitRab} className="flex flex-col flex-1 min-h-0">
              <div className="p-5 overflow-y-auto flex-1 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-white/75 block mb-1">
                      Bulan Anggaran
                    </label>
                    <select
                      value={formRabMonth}
                      onChange={(e) => setFormRabMonth(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-white/[0.08] border border-white/15 text-xs text-[#FBF7F4] focus:outline-none focus:ring-2 focus:ring-white/25"
                    >
                      {rabMonthOptions.map((opt: any) => (
                        <option key={opt.value} value={opt.value} style={DARK_OPTION_STYLE}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-white/75 block mb-1">
                      Sumber Dana
                    </label>
                    <select
                      value={formRabFundedBy}
                      onChange={(e) => setFormRabFundedBy(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-white/[0.08] border border-white/15 text-xs text-[#FBF7F4] focus:outline-none focus:ring-2 focus:ring-white/25"
                    >
                      <option value="DCC" style={DARK_OPTION_STYLE}>DCC (Kas Internal)</option>
                      <option value="Revan" style={DARK_OPTION_STYLE}>Revan</option>
                      <option value="Febri" style={DARK_OPTION_STYLE}>Febri</option>
                      <option value="Raihan" style={DARK_OPTION_STYLE}>Raihan</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-white/75 block mb-1">
                    Nama Barang / Kebutuhan *
                  </label>
                  <input
                    type="text"
                    placeholder="Misal: Cup Injection, Kopi Eclipse"
                    value={formRabName}
                    onChange={(e) => setFormRabName(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-lg bg-white/[0.08] border border-white/15 text-xs text-[#FBF7F4] placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-white/25"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-white/75 block mb-1">
                      Qty *
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0.1"
                      value={formRabQty}
                      onChange={(e) => setFormRabQty(e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-lg bg-white/[0.08] border border-white/15 text-xs font-mono font-bold text-[#FBF7F4] tabular-nums focus:outline-none focus:ring-2 focus:ring-white/25"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-white/75 block mb-1">
                      Satuan
                    </label>
                    <input
                      type="text"
                      placeholder="Pcs, Pack, Kg"
                      value={formRabUnit}
                      onChange={(e) => setFormRabUnit(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-white/[0.08] border border-white/15 text-xs text-[#FBF7F4] placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-white/25"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-white/75 block mb-1">
                    Harga Satuan (Rp) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    placeholder="0"
                    value={formRabUnitPrice}
                    onChange={(e) => setFormRabUnitPrice(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-lg bg-white/[0.08] border border-white/15 text-xs font-mono font-bold text-[#FBF7F4] placeholder:text-white/40 tabular-nums focus:outline-none focus:ring-2 focus:ring-white/25"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-white/75 block mb-1">
                    Keterangan / Spesifikasi
                  </label>
                  <input
                    type="text"
                    placeholder="Opsional"
                    value={formRabNotes}
                    onChange={(e) => setFormRabNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white/[0.08] border border-white/15 text-xs text-[#FBF7F4] placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-white/25"
                  />
                </div>
              </div>

              <div className="px-5 py-3.5 border-t border-white/15 bg-black/20 shrink-0 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsRabModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-[#FBF7F4] text-xs font-semibold transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingRab}
                  className="px-5 py-2 rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] font-bold text-xs transition disabled:opacity-50 cursor-pointer"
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
