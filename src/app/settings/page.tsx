"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Store,
  Upload,
  Trash2,
  Save,
  CheckCircle2,
  AlertCircle,
  Users,
  UserPlus,
  Building2,
  Phone,
  MapPin,
  FileText,
  Lock,
  Eye,
  EyeOff,
  X,
  FileSpreadsheet,
} from "lucide-react";

const DARK_OPTION_STYLE = { backgroundColor: "#2B0707", color: "#FBF7F4" };
const OXBLOOD_BG = {
  background:
    "radial-gradient(ellipse 90% 70% at 22% 12%, #5E1210 0%, #340908 48%, #210505 100%)",
};

export default function SettingsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"profile" | "employees">("profile");
  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    try {
      const saved =
        sessionStorage.getItem("active_cashier") ||
        localStorage.getItem("active_cashier");
      if (saved) {
        const parsed = JSON.parse(saved);
        setCurrentUser(parsed);
        if (parsed.role === "KASIR") {
          router.replace("/pos");
        }
      }
    } catch {}
  }, [router]);

  // Store Profile State
  const [storeName, setStoreName] = useState("");
  const [tagline, setTagline] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [address, setAddress] = useState("");
  const [receiptFooter, setReceiptFooter] = useState("");

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSuccessMsg, setProfileSuccessMsg] = useState("");
  const [profileErrorMsg, setProfileErrorMsg] = useState("");

  // Logo upload state
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Employees State
  const [employees, setEmployees] = useState<any[]>([]);
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [employeesError, setEmployeesError] = useState("");
  const [isEmployeeModalOpen, setIsEmployeeModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<any>(null);

  // Employee Form
  const [empName, setEmpName] = useState("");
  const [empEmail, setEmpEmail] = useState("");
  const [empPin, setEmpPin] = useState("");
  const [empRole, setEmpRole] = useState("KASIR");
  const [empActive, setEmpActive] = useState(true);
  const [showEmpPin, setShowEmpPin] = useState(false);
  const [submittingEmp, setSubmittingEmp] = useState(false);
  const [empError, setEmpError] = useState("");
  const [downloadingBackup, setDownloadingBackup] = useState(false);

  const handleDownloadExcelBackup = async () => {
    setDownloadingBackup(true);
    try {
      const res = await fetch("/api/backup/excel", { cache: "no-store" });
      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.error || "Gagal mengunduh backup Excel.");
      }
      const blob = await res.blob();
      const cd = res.headers.get("content-disposition") || "";
      const match = cd.match(/filename="([^"]+)"/);
      const filename = match?.[1] || "Dua-Carita-Coffee-Backup.xlsx";

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : "Gagal mengunduh backup Excel.");
    } finally {
      setDownloadingBackup(false);
    }
  };

  useEffect(() => {
    loadSettings();
    loadEmployees();
  }, []);

  const loadSettings = async () => {
    try {
      const res = await fetch("/api/settings", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data) {
        setStoreName(data.storeName || "Dua Carita Coffee");
        setTagline(data.tagline || "");
        setLogoUrl(data.logoUrl || "");
        setPhoneNumber(data.phoneNumber || "");
        setAddress(data.address || "");
        setReceiptFooter(data.receiptFooter || "");
      }
    } catch (err) {
      console.error("Gagal memuat pengaturan toko:", err);
    }
  };

  const loadEmployees = async () => {
    setLoadingEmployees(true);
    setEmployeesError("");
    try {
      const res = await fetch("/api/employees", { cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setEmployees([]);
        setEmployeesError(
          data?.error ||
            (res.status === 401
              ? "Sesi tidak valid. Silakan login kembali."
              : res.status === 403
              ? "Akses ditolak: Hanya Owner/Manager yang dapat melihat daftar staf."
              : "Gagal memuat daftar staf dari server.")
        );
        return;
      }
      if (Array.isArray(data)) setEmployees(data);
    } catch (err) {
      console.error("Gagal memuat karyawan:", err);
      setEmployeesError("Gagal terhubung ke server saat memuat daftar staf.");
    } finally {
      setLoadingEmployees(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setProfileErrorMsg("File harus berupa gambar (PNG, JPG, JPEG, WEBP)");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setProfileErrorMsg("Ukuran file gambar maksimal 5MB");
      return;
    }

    setUploadingLogo(true);
    setProfileErrorMsg("");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setProfileErrorMsg(data.error || "Gagal mengunggah logo");
        return;
      }

      setLogoUrl(data.url);
      setProfileSuccessMsg(
        "Foto logo berhasil diunggah! Jangan lupa klik Simpan Pengaturan."
      );
      setTimeout(() => setProfileSuccessMsg(""), 4000);
    } catch {
      setProfileErrorMsg("Terjadi kesalahan saat mengunggah file");
    } finally {
      setUploadingLogo(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileSuccessMsg("");
    setProfileErrorMsg("");

    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeName,
          tagline,
          logoUrl,
          phoneNumber,
          address,
          receiptFooter,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setProfileErrorMsg(data.error || "Gagal menyimpan pengaturan");
        return;
      }

      setProfileSuccessMsg("Pengaturan identitas toko & logo berhasil disimpan!");
      window.dispatchEvent(new Event("settings-updated"));
      setTimeout(() => setProfileSuccessMsg(""), 4000);
    } catch {
      setProfileErrorMsg("Terjadi kesalahan saat menyimpan pengaturan");
    } finally {
      setSavingProfile(false);
    }
  };

  const openAddEmployee = () => {
    setEditingEmployee(null);
    setEmpName("");
    setEmpEmail("");
    setEmpPin("");
    setShowEmpPin(false);
    setEmpRole("KASIR");
    setEmpActive(true);
    setEmpError("");
    setIsEmployeeModalOpen(true);
  };

  const openEditEmployee = (emp: any) => {
    setEditingEmployee(emp);
    setEmpName(emp.name);
    setEmpEmail(emp.email || emp.username || "");
    setEmpPin("");
    setShowEmpPin(false);
    setEmpRole(emp.role);
    setEmpActive(emp.isActive);
    setEmpError("");
    setIsEmployeeModalOpen(true);
  };

  const handleSaveEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingEmp(true);
    setEmpError("");

    try {
      let res;
      if (editingEmployee) {
        if (empPin && empPin.trim().length < 6) {
          setEmpError("Password / PIN minimal 6 karakter (disarankan 8 karakter)");
          setSubmittingEmp(false);
          return;
        }
        res = await fetch("/api/employees", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: editingEmployee.id,
            name: empName,
            email: empEmail.trim().toLowerCase(),
            pin: empPin.trim() || undefined,
            role: empRole,
            isActive: empActive,
          }),
        });
      } else {
        if (!empPin || empPin.trim().length < 6) {
          setEmpError(
            "Password / PIN minimal 6 karakter (disarankan 8 karakter kombinasi huruf & angka)"
          );
          setSubmittingEmp(false);
          return;
        }
        res = await fetch("/api/employees", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: empName,
            email: empEmail.trim().toLowerCase(),
            pin: empPin.trim(),
            role: empRole,
          }),
        });
      }

      const data = await res.json();
      if (!res.ok) {
        setEmpError(data.error || "Gagal menyimpan data karyawan");
        return;
      }

      setIsEmployeeModalOpen(false);
      loadEmployees();
    } catch {
      setEmpError("Gagal terhubung ke server");
    } finally {
      setSubmittingEmp(false);
    }
  };

  if (currentUser?.role === "KASIR") {
    return (
      <div
        className="-mx-4 -mt-6 -mb-20 px-4 pt-12 pb-28 sm:-mx-6 sm:px-6 md:-mx-8 md:-mt-7 md:-mb-8 md:px-7 md:pt-16 md:pb-10 min-h-[calc(100vh-56px)] text-[#FBF7F4]"
        style={OXBLOOD_BG}
      >
        <div className="p-8 sm:p-10 text-center bg-[#1C0505]/65 backdrop-blur-sm rounded-xl border border-white/15 space-y-4 max-w-lg mx-auto">
          <div className="h-14 w-14 rounded-lg bg-rose-500/20 text-rose-200 flex items-center justify-center mx-auto border border-rose-400/30">
            <Lock className="h-7 w-7" />
          </div>
          <h2 className="text-xl font-black text-[#FBF7F4] tracking-tight">
            Akses Terbatas: Khusus Owner / Admin
          </h2>
          <p className="text-xs text-white/70 leading-relaxed">
            Akun kasir tidak diizinkan mengakses pengaturan identitas toko, data
            karyawan, atau mengganti password owner.
          </p>
          <button
            onClick={() => router.push("/pos")}
            className="px-5 py-2.5 rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] font-bold text-xs transition cursor-pointer"
          >
            Kembali ke Layar Kasir POS
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="-mx-4 -mt-6 -mb-20 px-4 pt-5 pb-28 sm:-mx-6 sm:px-6 md:-mx-8 md:-mt-7 md:-mb-8 md:px-7 md:pt-6 md:pb-10 min-h-[calc(100vh-56px)] text-[#FBF7F4] space-y-5"
      style={OXBLOOD_BG}
    >
      {/* Slim 1-row Toolbar */}
      <div className="flex items-center justify-between gap-3 border-b border-white/15 pb-3.5">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#FBF7F4] truncate">
            Pengaturan Toko
          </h1>
          <p className="text-[11px] sm:text-xs text-white/65 truncate mt-0.5">
            Identitas brand, logo struk, kontak booth, dan akun staf
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleDownloadExcelBackup}
            disabled={downloadingBackup}
            className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-[#FBF7F4] font-semibold text-xs flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60"
            title="Unduh backup lengkap (.xlsx) dengan format Dua Carita Coffee"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-[#E8C58E]" />
            <span className="hidden sm:inline">
              {downloadingBackup ? "Menyiapkan..." : "Backup Excel"}
            </span>
            <span className="sm:hidden">{downloadingBackup ? "..." : "Excel"}</span>
          </button>

          {activeTab === "employees" && (
            <button
              type="button"
              onClick={openAddEmployee}
              className="shrink-0 px-3.5 py-2 rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Tambah Staf</span>
            </button>
          )}
        </div>
      </div>

      {/* Editorial Underline Tabs */}
      <div className="grid grid-cols-2 sm:flex sm:w-fit border-b border-white/15">
        <button
          type="button"
          onClick={() => setActiveTab("profile")}
          className={`flex items-center justify-center sm:justify-start gap-2 px-4 py-2.5 text-xs font-bold whitespace-nowrap transition cursor-pointer border-b-2 -mb-px ${
            activeTab === "profile"
              ? "border-white text-[#FBF7F4]"
              : "border-transparent text-white/60 hover:text-white/90"
          }`}
        >
          <Building2 className="h-3.5 w-3.5 shrink-0" />
          <span className="sm:hidden">Profil Toko</span>
          <span className="hidden sm:inline">Profil Brand &amp; Logo Toko</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("employees")}
          className={`flex items-center justify-center sm:justify-start gap-2 px-4 py-2.5 text-xs font-bold whitespace-nowrap transition cursor-pointer border-b-2 -mb-px ${
            activeTab === "employees"
              ? "border-white text-[#FBF7F4]"
              : "border-transparent text-white/60 hover:text-white/90"
          }`}
        >
          <Users className="h-3.5 w-3.5 shrink-0" />
          <span className="sm:hidden">Staf ({employees.length})</span>
          <span className="hidden sm:inline">
            Manajemen Staf &amp; Kasir ({employees.length})
          </span>
        </button>
      </div>

      {/* Tab 1: Profile & Logo */}
      {activeTab === "profile" && (
        <form onSubmit={handleSaveProfile} className="space-y-4">
          {profileSuccessMsg && (
            <div className="p-3.5 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-100 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0" />
              <span>{profileSuccessMsg}</span>
            </div>
          )}

          {profileErrorMsg && (
            <div className="p-3.5 rounded-lg bg-rose-500/15 border border-rose-400/30 text-rose-100 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-rose-300 shrink-0" />
              <span>{profileErrorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Logo Card */}
            <div className="bg-[#1C0505]/65 backdrop-blur-sm rounded-xl border border-white/15 p-5 flex flex-col items-center text-center space-y-4">
              <h2 className="text-sm font-bold text-[#FBF7F4] w-full text-left">
                Logo Usaha / Booth
              </h2>

              <div className="relative">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt="Logo Toko"
                    className="h-32 w-32 rounded-lg object-cover border border-white/25 bg-white"
                  />
                ) : (
                  <div className="h-32 w-32 rounded-lg bg-white/[0.08] text-white/90 flex flex-col items-center justify-center border border-white/15">
                    <Store className="h-11 w-11 text-white/75" />
                    <span className="text-[10px] font-bold mt-1.5 text-white/60">
                      Belum ada logo
                    </span>
                  </div>
                )}
              </div>

              <div className="w-full space-y-2">
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingLogo}
                  className="w-full py-2.5 rounded-lg bg-white/[0.1] hover:bg-white/[0.16] border border-white/20 text-[#FBF7F4] font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>
                    {uploadingLogo
                      ? "Mengunggah..."
                      : logoUrl
                      ? "Ganti File Logo"
                      : "Unggah Logo Anda"}
                  </span>
                </button>

                {logoUrl && (
                  <button
                    type="button"
                    onClick={() => setLogoUrl("")}
                    className="w-full py-2 rounded-lg border border-rose-400/30 bg-rose-500/15 hover:bg-rose-500/25 text-rose-100 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Hapus Logo</span>
                  </button>
                )}
              </div>

              <p className="text-[11px] text-white/55 leading-relaxed">
                Format PNG, JPG, JPEG, WEBP (maks. 5MB). Otomatis tampil pada
                Sidebar, Struk Kasir, dan Laporan.
              </p>
            </div>

            {/* Store Info Card */}
            <div className="lg:col-span-2 bg-[#1C0505]/65 backdrop-blur-sm rounded-xl border border-white/15 p-5 space-y-4">
              <h2 className="text-sm font-bold text-[#FBF7F4]">
                Informasi &amp; Identitas Bisnis
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-white/80 block mb-1.5">
                    Nama Usaha / Booth <span className="text-rose-300">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    placeholder="Contoh: Dua Carita Coffee"
                    className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] border border-white/15 text-[#FBF7F4] placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40 font-semibold"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-white/80 block mb-1.5">
                    Tagline / Subtitle
                  </label>
                  <input
                    type="text"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    placeholder="Contoh: Bazaar & Pre-Order System"
                    className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] border border-white/15 text-[#FBF7F4] placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40 font-medium"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-white/80 block mb-1.5">
                    Nomor WhatsApp / CS
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-2.5 h-3.5 w-3.5 text-white/45" />
                    <input
                      type="text"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="08123456789"
                      className="w-full text-xs pl-9 pr-3 py-2.5 rounded-lg bg-white/[0.08] border border-white/15 text-[#FBF7F4] placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-white/80 block mb-1.5">
                    Lokasi / Alamat Markas
                  </label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-2.5 h-3.5 w-3.5 text-white/45" />
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Jakarta, Indonesia"
                      className="w-full text-xs pl-9 pr-3 py-2.5 rounded-lg bg-white/[0.08] border border-white/15 text-[#FBF7F4] placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-white/80 block mb-1.5">
                  Pesan Kaki Struk (Receipt Footer)
                </label>
                <div className="relative">
                  <FileText className="absolute left-3 top-2.5 h-3.5 w-3.5 text-white/45" />
                  <textarea
                    rows={2}
                    value={receiptFooter}
                    onChange={(e) => setReceiptFooter(e.target.value)}
                    placeholder="Terima kasih atas pesanan Anda! Follow kami di Instagram..."
                    className="w-full text-xs pl-9 pr-3 py-2 rounded-lg bg-white/[0.08] border border-white/15 text-[#FBF7F4] placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end border-t border-white/10">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-5 py-2.5 rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] font-bold text-xs transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  <span>
                    {savingProfile ? "Menyimpan..." : "Simpan Pengaturan"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* Tab 2: Employees */}
      {activeTab === "employees" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#FBF7F4]">
                Daftar Akun Staf &amp; Hak Akses
              </h2>
              <p className="text-xs text-white/60">
                Login menggunakan email akun dan Password / PIN minimal 6–8 karakter
              </p>
            </div>
          </div>

          {employeesError && (
            <div className="p-3.5 rounded-lg bg-rose-500/15 border border-rose-400/30 text-rose-100 text-xs font-semibold flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <AlertCircle className="h-4 w-4 text-rose-300 shrink-0" />
                <span>{employeesError}</span>
              </div>
              <button
                type="button"
                onClick={loadEmployees}
                className="shrink-0 px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-[#FBF7F4] text-[11px] font-bold transition cursor-pointer"
              >
                Coba Lagi
              </button>
            </div>
          )}

          <div className="bg-[#1C0505]/65 backdrop-blur-sm rounded-xl border border-white/15 overflow-hidden">
            {loadingEmployees ? (
              <div className="py-12 text-center text-xs text-white/55">
                Memuat daftar staf...
              </div>
            ) : employees.length === 0 ? (
              <div className="py-12 text-center text-xs text-white/55">
                {employeesError
                  ? "Data staf tidak dapat ditampilkan."
                  : "Belum ada staf terdaftar."}
              </div>
            ) : (
              <div className="divide-y divide-white/10">
                {employees.map((emp) => (
                  <div
                    key={emp.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center gap-3 hover:bg-white/[0.04] transition"
                  >
                    {/* Left: Name + Email/Username */}
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-[#FBF7F4] truncate">
                        {emp.name}
                      </div>
                      <div className="text-xs text-white/60 font-mono truncate mt-0.5">
                        {emp.email || `${emp.username}@duacarita.com`}
                      </div>
                    </div>

                    {/* Middle: Role & Status Badges */}
                    <div className="flex flex-wrap items-center gap-2 sm:w-56 sm:justify-start shrink-0">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                          emp.role === "OWNER"
                            ? "bg-amber-400/20 text-amber-100 border-amber-300/35"
                            : emp.role === "MANAGER"
                            ? "bg-purple-400/20 text-purple-100 border-purple-300/35"
                            : emp.role === "BARISTA"
                            ? "bg-emerald-400/20 text-emerald-100 border-emerald-300/35"
                            : "bg-white/10 text-white/85 border-white/20"
                        }`}
                      >
                        {emp.role}
                      </span>

                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                          emp.isActive
                            ? "bg-emerald-500/15 text-emerald-200 border-emerald-400/30"
                            : "bg-rose-500/15 text-rose-200 border-rose-400/30"
                        }`}
                      >
                        {emp.isActive ? "Aktif" : "Nonaktif"}
                      </span>

                      <span className="hidden md:inline-flex items-center gap-1 text-[10px] text-white/45 font-mono">
                        <Lock className="h-3 w-3" />
                        ••••••
                      </span>
                    </div>

                    {/* Right: Edit / PIN Action */}
                    <div className="sm:w-28 sm:flex sm:justify-end shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditEmployee(emp)}
                        className="w-full sm:w-auto px-3 py-1.5 rounded-lg border border-white/20 bg-white/[0.08] hover:bg-white/[0.15] text-[#FBF7F4] font-semibold text-xs transition cursor-pointer whitespace-nowrap"
                      >
                        Edit / PIN
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Tambah / Edit Karyawan */}
      {isEmployeeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="bg-[#3f0e0b] text-[#FBF7F4] rounded-xl border border-white/15 shadow-2xl max-w-md w-full max-h-[90vh] flex flex-col overflow-hidden">
            {/* Sticky Header */}
            <div className="px-5 py-4 border-b border-white/15 flex items-center justify-between bg-black/20 shrink-0">
              <h3 className="text-base font-black text-[#FBF7F4]">
                {editingEmployee ? "Edit Data Karyawan" : "Tambah Karyawan Baru"}
              </h3>
              <button
                type="button"
                onClick={() => setIsEmployeeModalOpen(false)}
                className="p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              id="employee-form"
              onSubmit={handleSaveEmployee}
              className="p-5 space-y-4 overflow-y-auto flex-1"
            >
              {empError && (
                <div className="p-3 rounded-lg bg-rose-500/20 text-rose-100 text-xs font-semibold flex items-center gap-2 border border-rose-400/35">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-300" />
                  <span>{empError}</span>
                </div>
              )}

              <div>
                <label className="text-xs font-bold text-white/80 block mb-1.5">
                  Nama Lengkap <span className="text-rose-300">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={empName}
                  onChange={(e) => setEmpName(e.target.value)}
                  placeholder="Contoh: Rian Pratama"
                  className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] border border-white/15 text-[#FBF7F4] placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40 font-semibold"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-white/80 block mb-1.5">
                  Email Akun <span className="text-rose-300">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={empEmail}
                  onChange={(e) => setEmpEmail(e.target.value)}
                  placeholder="rian@duacarita.com"
                  className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] border border-white/15 text-[#FBF7F4] placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40 font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-white/80 block mb-1.5">
                  Role / Posisi
                </label>
                <select
                  value={empRole}
                  onChange={(e) => setEmpRole(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg bg-white/[0.08] border border-white/15 text-[#FBF7F4] focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40 font-bold"
                >
                  <option value="KASIR" style={DARK_OPTION_STYLE}>
                    Kasir Booth
                  </option>
                  <option value="BARISTA" style={DARK_OPTION_STYLE}>
                    Barista / Kitchen
                  </option>
                  <option value="MANAGER" style={DARK_OPTION_STYLE}>
                    Manager Shift
                  </option>
                  <option value="OWNER" style={DARK_OPTION_STYLE}>
                    Owner / Administrator
                  </option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-white/80 block mb-1.5">
                  {editingEmployee
                    ? "Ganti Password / PIN (Kosongkan bila tidak diubah)"
                    : "Password / PIN Akses (Min. 6–8 Karakter)"}
                </label>
                <div className="relative">
                  <input
                    type={showEmpPin ? "text" : "password"}
                    maxLength={32}
                    value={empPin}
                    onChange={(e) => setEmpPin(e.target.value)}
                    placeholder="Contoh: Febri889 / SandiUnik26"
                    className="w-full text-xs p-2.5 pr-10 rounded-lg bg-white/[0.08] border border-white/15 text-[#FBF7F4] placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-white/25 focus:border-white/40 font-mono tracking-wider"
                  />
                  <button
                    type="button"
                    onClick={() => setShowEmpPin(!showEmpPin)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white cursor-pointer"
                    title={showEmpPin ? "Sembunyikan" : "Tampilkan"}
                  >
                    {showEmpPin ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                <p className="text-[11px] text-white/50 mt-1">
                  Mendukung kombinasi angka dan huruf untuk keamanan maksimal.
                </p>
              </div>

              {editingEmployee && (
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="active-toggle"
                    checked={empActive}
                    onChange={(e) => setEmpActive(e.target.checked)}
                    className="h-4 w-4 rounded border-white/30 accent-white"
                  />
                  <label
                    htmlFor="active-toggle"
                    className="text-xs font-bold text-white/85 cursor-pointer"
                  >
                    Akun Karyawan Aktif
                  </label>
                </div>
              )}
            </form>

            {/* Sticky Footer */}
            <div className="px-5 py-3.5 border-t border-white/15 bg-black/20 flex gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsEmployeeModalOpen(false)}
                className="flex-1 py-2.5 text-xs font-bold rounded-lg border border-white/20 bg-white/[0.08] hover:bg-white/[0.15] text-[#FBF7F4] transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                form="employee-form"
                disabled={submittingEmp}
                className="flex-1 py-2.5 text-xs font-bold rounded-lg bg-white hover:bg-[#F5EDE8] text-[#4C0908] transition cursor-pointer disabled:opacity-50"
              >
                {submittingEmp ? "Menyimpan..." : "Simpan Karyawan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
