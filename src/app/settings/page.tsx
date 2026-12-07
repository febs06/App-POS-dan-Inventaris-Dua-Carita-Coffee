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
  KeyRound,
  ShieldCheck,
  Building2,
  Phone,
  MapPin,
  FileText,
  Lock,
  Edit2,
  RefreshCw,
  Eye,
  EyeOff,
  X,
} from "lucide-react";

export default function SettingsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"profile" | "employees">("profile");
  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("active_cashier") || localStorage.getItem("active_cashier");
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

  useEffect(() => {
    loadSettings();
    loadEmployees();
  }, []);

  const loadSettings = async () => {
    try {
      const res = await fetch("/api/settings");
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
    try {
      const res = await fetch("/api/employees");
      const data = await res.json();
      if (Array.isArray(data)) setEmployees(data);
    } catch (err) {
      console.error("Gagal memuat karyawan:", err);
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
      setProfileSuccessMsg("Foto logo berhasil diunggah! Jangan lupa klik Simpan Pengaturan.");
      setTimeout(() => setProfileSuccessMsg(""), 4000);
    } catch (err) {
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
    } catch (err: any) {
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
    setEmpPin(""); // Reset PIN to blank unless user wants to change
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
          setEmpError("Password / PIN minimal 6 karakter (disarankan 8 karakter kombinasi huruf & angka)");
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
    } catch (err) {
      setEmpError("Gagal terhubung ke server");
    } finally {
      setSubmittingEmp(false);
    }
  };

  if (currentUser?.role === "KASIR") {
    return (
      <div className="p-8 sm:p-12 text-center bg-white dark:bg-[#191414] rounded-[24px] border border-black/[0.08] dark:border-white/[0.1] shadow-sm space-y-4 max-w-lg mx-auto mt-10">
        <div className="h-14 w-14 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto border border-rose-500/20">
          <Lock className="h-7 w-7" />
        </div>
        <h2 className="text-xl font-black text-[#181413] dark:text-[#F5F2EE] tracking-tight">Akses Terbatas: Khusus Owner / Admin</h2>
        <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
          Akun kasir tidak diizinkan mengakses pengaturan identitas toko, data karyawan, atau mengganti password owner.
        </p>
        <button
          onClick={() => router.push("/pos")}
          className="px-5 py-2.5 rounded-xl bg-[#5C110F] hover:bg-[#751714] text-white font-bold text-xs transition shadow-sm cursor-pointer"
        >
          Kembali ke Layar Kasir POS
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-[#181413] dark:text-[#F5F2EE] tracking-tight">Pengaturan & Identitas Toko</h1>
        <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
          Ubah logo brand bisnis, nama usaha, kontak booth, serta kelola akun kasir dan staf shift
        </p>
      </div>

      {/* Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1.5 bg-[#F7F5F2] dark:bg-[#221B1A] p-1.5 rounded-2xl border border-black/[0.06] dark:border-white/[0.08]">
        <button
          onClick={() => setActiveTab("profile")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
            activeTab === "profile"
              ? "bg-[#181413] text-white dark:bg-[#5C110F] shadow-xs"
              : "text-stone-600 dark:text-stone-300 hover:bg-white/70 dark:hover:bg-white/[0.06]"
          }`}
        >
          <Building2 className="h-3.5 w-3.5" />
          <span>Profil Brand & Logo Toko</span>
        </button>

        <button
          onClick={() => setActiveTab("employees")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
            activeTab === "employees"
              ? "bg-[#181413] text-white dark:bg-[#5C110F] shadow-xs"
              : "text-stone-600 dark:text-stone-300 hover:bg-white/70 dark:hover:bg-white/[0.06]"
          }`}
        >
          <Users className="h-3.5 w-3.5" />
          <span>Manajemen Staf & Kasir</span>
          <span
            className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold tabular-nums ${
              activeTab === "employees"
                ? "bg-white/20 text-white"
                : "bg-black/[0.06] dark:bg-white/[0.08] text-stone-700 dark:text-stone-200"
            }`}
          >
            {employees.length}
          </span>
        </button>
      </div>

      {/* Tab 1: Profile & Logo */}
      {activeTab === "profile" && (
        <form onSubmit={handleSaveProfile} className="space-y-6">
          {/* Notification Banners */}
          {profileSuccessMsg && (
            <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{profileSuccessMsg}</span>
            </div>
          )}

          {profileErrorMsg && (
            <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-800 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0" />
              <span>{profileErrorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Card Logo Upload */}
            <div className="bg-white dark:bg-[#191414] rounded-[20px] border border-black/[0.07] dark:border-white/[0.08] p-6 flex flex-col items-center text-center space-y-4">
              <h2 className="text-sm font-bold text-[#181413] dark:text-[#F5F2EE] w-full text-left">Logo Usaha / Booth</h2>
              
              <div className="relative group">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt="Logo Toko"
                    className="h-32 w-32 rounded-2xl object-cover border-2 border-[#5C110F]/25 shadow-md bg-white"
                  />
                ) : (
                  <div className="h-32 w-32 rounded-2xl bg-[#340807] text-white flex flex-col items-center justify-center shadow-md border border-[#5C110F]/40">
                    <Store className="h-12 w-12" />
                    <span className="text-[10px] font-bold mt-1 text-white/80">Belum ada logo</span>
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
                  className="w-full py-2.5 rounded-xl bg-[#181413] hover:bg-[#2c2523] dark:bg-[#221B1A] dark:hover:bg-white/[0.1] border border-black/[0.08] dark:border-white/[0.1] text-white font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer shadow-xs"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>{uploadingLogo ? "Mengunggah..." : logoUrl ? "Ganti File Logo" : "Unggah Logo Anda"}</span>
                </button>

                {logoUrl && (
                  <button
                    type="button"
                    onClick={() => setLogoUrl("")}
                    className="w-full py-2 rounded-xl border border-rose-500/20 bg-rose-500/10 hover:bg-rose-500/15 text-rose-700 dark:text-rose-400 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Hapus Logo (Kembali ke Ikon Default)</span>
                  </button>
                )}
              </div>

              <p className="text-[11px] text-stone-500 dark:text-stone-400">
                Format didukung: PNG, JPG, JPEG, WEBP. Maks 5MB. Logo akan otomatis tampil pada Navbar, Sidebar, Struk Kasir, dan Laporan.
              </p>
            </div>

            {/* Card Information Fields */}
            <div className="lg:col-span-2 bg-white dark:bg-[#191414] rounded-[20px] border border-black/[0.07] dark:border-white/[0.08] p-6 space-y-4">
              <h2 className="text-sm font-bold text-[#181413] dark:text-[#F5F2EE]">Informasi & Identitas Bisnis</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">
                    Nama Usaha / Booth <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    placeholder="Contoh: Dua Carita Coffee"
                    className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-[#221B1A] border border-black/[0.12] dark:border-white/[0.12] focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F] font-semibold text-[#181413] dark:text-[#F5F2EE]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">
                    Tagline / Subtitle
                  </label>
                  <input
                    type="text"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    placeholder="Contoh: Bazaar & Pre-Order System"
                    className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-[#221B1A] border border-black/[0.12] dark:border-white/[0.12] focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F] font-medium text-[#181413] dark:text-[#F5F2EE]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">
                    Nomor WhatsApp / CS
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-3 h-3.5 w-3.5 text-stone-400" />
                    <input
                      type="text"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="08123456789"
                      className="w-full text-xs pl-9 pr-3 py-2.5 rounded-xl bg-white dark:bg-[#221B1A] border border-black/[0.12] dark:border-white/[0.12] focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F] text-[#181413] dark:text-[#F5F2EE]"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">
                    Lokasi / Alamat Markas
                  </label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3 h-3.5 w-3.5 text-stone-400" />
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Jakarta, Indonesia"
                      className="w-full text-xs pl-9 pr-3 py-2.5 rounded-xl bg-white dark:bg-[#221B1A] border border-black/[0.12] dark:border-white/[0.12] focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F] text-[#181413] dark:text-[#F5F2EE]"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">
                  Pesan Kaki Struk (Receipt Footer)
                </label>
                <div className="relative">
                  <FileText className="absolute left-3 top-3 h-3.5 w-3.5 text-stone-400" />
                  <textarea
                    rows={2}
                    value={receiptFooter}
                    onChange={(e) => setReceiptFooter(e.target.value)}
                    placeholder="Terima kasih atas pesanan Anda! Follow kami di Instagram..."
                    className="w-full text-xs pl-9 pr-3 py-2 rounded-xl bg-white dark:bg-[#221B1A] border border-black/[0.12] dark:border-white/[0.12] focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F] text-[#181413] dark:text-[#F5F2EE]"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-6 py-2.5 rounded-xl bg-[#5C110F] hover:bg-[#751714] text-white font-bold text-xs shadow-sm transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  <span>{savingProfile ? "Menyimpan..." : "Simpan Pengaturan"}</span>
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* Tab 2: Employees */}
      {activeTab === "employees" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#181413] dark:text-[#F5F2EE]">Daftar Akun Staf & Hak Akses</h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Staf dapat masuk ke sistem POS kasir menggunakan Password / PIN (Min. 6-8 Karakter)
              </p>
            </div>

            <button
              type="button"
              onClick={openAddEmployee}
              className="px-4 py-2.5 rounded-xl bg-[#5C110F] hover:bg-[#751714] text-white font-bold text-xs flex items-center gap-2 shadow-sm transition cursor-pointer self-start sm:self-auto"
            >
              <UserPlus className="h-4 w-4" />
              <span>Tambah Staf Baru</span>
            </button>
          </div>

          <div className="bg-white dark:bg-[#191414] rounded-[20px] border border-black/[0.07] dark:border-white/[0.08] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F7F5F2] dark:bg-[#221B1A] text-stone-600 dark:text-stone-300 font-bold border-b border-black/[0.07] dark:border-white/[0.08]">
                  <tr>
                    <th className="py-3.5 px-4">Nama Staf</th>
                    <th className="py-3.5 px-4">Email Akun</th>
                    <th className="py-3.5 px-4">Role / Jabatan</th>
                    <th className="py-3.5 px-4">Status Password</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                  {loadingEmployees ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-stone-400">
                        Memuat daftar staf...
                      </td>
                    </tr>
                  ) : employees.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-stone-400">
                        Belum ada staf terdaftar.
                      </td>
                    </tr>
                  ) : (
                    employees.map((emp) => (
                      <tr key={emp.id} className="hover:bg-[#F7F5F2]/70 dark:hover:bg-white/[0.03] transition">
                        <td className="py-3.5 px-4 font-bold text-[#181413] dark:text-[#F5F2EE]">
                          {emp.name}
                        </td>
                        <td className="py-3.5 px-4 text-stone-500 dark:text-stone-400 font-mono">
                          {emp.email || `${emp.username}@duacarita.com`}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                              emp.role === "OWNER"
                                ? "bg-[#5C110F]/10 text-[#5C110F] dark:bg-[#5C110F]/25 dark:text-[#F09A97] border-[#5C110F]/20"
                                : emp.role === "MANAGER"
                                ? "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/20"
                                : emp.role === "BARISTA"
                                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                                : "bg-stone-500/10 text-stone-700 dark:text-stone-300 border-stone-500/20"
                            }`}
                          >
                            {emp.role}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-stone-500 dark:text-stone-400 flex items-center gap-1.5">
                          <Lock className="h-3.5 w-3.5 text-stone-400" />
                          <span className="font-mono text-xs">•••••• (Tersedia)</span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                              emp.isActive
                                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                                : "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20"
                            }`}
                          >
                            {emp.isActive ? "Aktif" : "Nonaktif"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => openEditEmployee(emp)}
                            className="px-3 py-1.5 rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-[#F7F5F2] dark:bg-[#221B1A] hover:bg-stone-200 dark:hover:bg-white/[0.08] text-stone-700 dark:text-stone-200 font-semibold text-xs transition cursor-pointer"
                          >
                            Edit / Ganti PIN
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal Tambah / Edit Karyawan */}
      {isEmployeeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#191414] rounded-[24px] border border-black/[0.08] dark:border-white/[0.1] shadow-2xl max-w-md w-full overflow-hidden">
            <div className="px-6 py-4 border-b border-black/[0.07] dark:border-white/[0.08] flex items-center justify-between bg-[#F7F5F2]/60 dark:bg-[#221B1A]/60">
              <h3 className="text-base font-black text-[#181413] dark:text-[#F5F2EE]">
                {editingEmployee ? "Edit Data Karyawan" : "Tambah Karyawan Baru"}
              </h3>
              <button
                type="button"
                onClick={() => setIsEmployeeModalOpen(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.06] transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEmployee} className="p-6 space-y-4">
              {empError && (
                <div className="p-3 rounded-xl bg-rose-500/10 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2 border border-rose-500/20">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{empError}</span>
                </div>
              )}

              <div>
                <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">
                  Nama Lengkap <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={empName}
                  onChange={(e) => setEmpName(e.target.value)}
                  placeholder="Contoh: Rian Pratama"
                  className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-[#221B1A] border border-black/[0.12] dark:border-white/[0.12] focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F] font-semibold text-[#181413] dark:text-[#F5F2EE]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">
                  Email Akun <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={empEmail}
                  onChange={(e) => setEmpEmail(e.target.value)}
                  placeholder="rian@duacarita.com"
                  className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-[#221B1A] border border-black/[0.12] dark:border-white/[0.12] focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F] font-mono text-[#181413] dark:text-[#F5F2EE]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">
                  Role / Posisi
                </label>
                <select
                  value={empRole}
                  onChange={(e) => setEmpRole(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-[#221B1A] border border-black/[0.12] dark:border-white/[0.12] focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F] font-bold text-[#181413] dark:text-[#F5F2EE]"
                >
                  <option value="KASIR">Kasir Booth</option>
                  <option value="BARISTA">Barista / Kitchen</option>
                  <option value="MANAGER">Manager Shift</option>
                  <option value="OWNER">Owner / Administrator</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-stone-700 dark:text-stone-300 block mb-1">
                  {editingEmployee ? "Ganti Password / PIN (Kosongkan bila tidak diubah)" : "Password / PIN Akses (Min. 6-8 Karakter)"}
                </label>
                <div className="relative">
                  <input
                    type={showEmpPin ? "text" : "password"}
                    maxLength={32}
                    value={empPin}
                    onChange={(e) => setEmpPin(e.target.value)}
                    placeholder="Contoh: Febri889 / SandiUnik26"
                    className="w-full text-xs p-2.5 pr-10 rounded-xl bg-white dark:bg-[#221B1A] border border-black/[0.12] dark:border-white/[0.12] focus:outline-none focus:ring-2 focus:ring-[#5C110F]/20 focus:border-[#5C110F] font-mono text-[#181413] dark:text-[#F5F2EE] tracking-wider"
                  />
                  <button
                    type="button"
                    onClick={() => setShowEmpPin(!showEmpPin)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 cursor-pointer"
                    title={showEmpPin ? "Sembunyikan" : "Tampilkan"}
                  >
                    {showEmpPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <p className="text-[11px] text-stone-400 mt-1">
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
                    className="h-4 w-4 rounded border-stone-300 accent-[#5C110F] focus:ring-[#5C110F]/20"
                  />
                  <label htmlFor="active-toggle" className="text-xs font-bold text-stone-700 dark:text-stone-300 cursor-pointer">
                    Akun Karyawan Aktif
                  </label>
                </div>
              )}

              <div className="flex gap-2.5 pt-3">
                <button
                  type="button"
                  onClick={() => setIsEmployeeModalOpen(false)}
                  className="flex-1 py-2.5 text-xs font-bold rounded-xl border border-black/[0.1] dark:border-white/[0.12] bg-[#F7F5F2] dark:bg-[#221B1A] hover:bg-stone-200 dark:hover:bg-white/[0.08] text-stone-700 dark:text-stone-200 transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingEmp}
                  className="flex-1 py-2.5 text-xs font-bold rounded-xl bg-[#5C110F] hover:bg-[#751714] text-white transition shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {submittingEmp ? "Menyimpan..." : "Simpan Karyawan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
