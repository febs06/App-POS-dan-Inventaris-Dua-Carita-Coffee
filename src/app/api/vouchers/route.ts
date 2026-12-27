import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const ALLOWED_TYPES = ["percentage", "nominal"] as const;

function parseDate(value: unknown): Date | null {
  if (typeof value !== "string" && !(value instanceof Date) && typeof value !== "number") {
    return null;
  }
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function parseNonNegativeNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return NaN;
  return num;
}

// GET /api/vouchers
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const validateCode = searchParams.get("validate");

    // Endpoint khusus validasi voucher saat kasir checkout
    if (validateCode) {
      const rawAmount = searchParams.get("amount");
      const amount = rawAmount === null || rawAmount === "" ? 0 : Number(rawAmount);
      if (!Number.isFinite(amount) || amount < 0) {
        return NextResponse.json(
          { valid: false, message: "Nominal belanja tidak valid" },
          { status: 400, headers: { "Cache-Control": "no-store" } }
        );
      }

      const voucher = await prisma.voucher.findUnique({
        where: { code: validateCode.trim().toUpperCase() },
      });

      if (!voucher) {
        return NextResponse.json(
          { valid: false, message: "Kode voucher tidak ditemukan" },
          { status: 404, headers: { "Cache-Control": "no-store" } }
        );
      }

      if (!voucher.isActive) {
        return NextResponse.json(
          { valid: false, message: "Voucher sedang dinonaktifkan" },
          { status: 400, headers: { "Cache-Control": "no-store" } }
        );
      }

      const now = new Date();
      if (now < new Date(voucher.startDate)) {
        return NextResponse.json(
          { valid: false, message: "Voucher belum mulai berlaku" },
          { status: 400, headers: { "Cache-Control": "no-store" } }
        );
      }
      if (now > new Date(voucher.endDate)) {
        return NextResponse.json(
          { valid: false, message: "Voucher sudah kedaluwarsa" },
          { status: 400, headers: { "Cache-Control": "no-store" } }
        );
      }

      if (voucher.usageLimit !== null && voucher.usedCount >= voucher.usageLimit) {
        return NextResponse.json(
          { valid: false, message: "Kuota pemakaian voucher telah habis" },
          { status: 400, headers: { "Cache-Control": "no-store" } }
        );
      }

      if (voucher.minPurchase !== null && amount < voucher.minPurchase) {
        return NextResponse.json(
          {
            valid: false,
            message: `Minimal pembelian Rp ${voucher.minPurchase.toLocaleString("id-ID")}`,
          },
          { status: 400, headers: { "Cache-Control": "no-store" } }
        );
      }

      // Hitung nominal diskon
      let discount = 0;
      if (voucher.type === "percentage") {
        discount = (amount * voucher.value) / 100;
        if (voucher.maxDiscount !== null && discount > voucher.maxDiscount) {
          discount = voucher.maxDiscount;
        }
      } else {
        discount = Math.min(voucher.value, amount);
      }

      return NextResponse.json(
        {
          valid: true,
          voucher,
          calculatedDiscount: discount,
          message: "Voucher berhasil digunakan!",
        },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const vouchers = await prisma.voucher.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: { orders: true },
        },
      },
    });

    return NextResponse.json(vouchers, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Failed to fetch vouchers:", error);
    return NextResponse.json({ error: "Gagal mengambil data voucher" }, { status: 500 });
  }
}

// POST /api/vouchers
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      code,
      type,
      value,
      minPurchase,
      maxDiscount,
      startDate,
      endDate,
      usageLimit,
      isActive,
    } = body;

    if (!code?.trim() || !type || value === undefined || value === "" || !startDate || !endDate) {
      return NextResponse.json(
        { error: "Kode, tipe, nilai, dan periode tanggal wajib diisi" },
        { status: 400 }
      );
    }

    if (!ALLOWED_TYPES.includes(type)) {
      return NextResponse.json(
        { error: "Tipe voucher tidak valid (harus percentage atau nominal)" },
        { status: 400 }
      );
    }

    const numValue = Number(value);
    if (!Number.isFinite(numValue) || numValue < 0) {
      return NextResponse.json({ error: "Nilai diskon harus angka >= 0" }, { status: 400 });
    }
    if (type === "percentage" && numValue > 100) {
      return NextResponse.json(
        { error: "Persentase diskon tidak boleh lebih dari 100%" },
        { status: 400 }
      );
    }

    const parsedMinPurchase = parseNonNegativeNumber(minPurchase);
    if (Number.isNaN(parsedMinPurchase)) {
      return NextResponse.json(
        { error: "Minimal pembelian harus angka >= 0" },
        { status: 400 }
      );
    }

    const parsedMaxDiscount = parseNonNegativeNumber(maxDiscount);
    if (Number.isNaN(parsedMaxDiscount)) {
      return NextResponse.json(
        { error: "Maksimal diskon harus angka >= 0" },
        { status: 400 }
      );
    }

    const parsedUsageLimit = parseNonNegativeNumber(usageLimit);
    if (Number.isNaN(parsedUsageLimit)) {
      return NextResponse.json(
        { error: "Batas kuota harus angka >= 0" },
        { status: 400 }
      );
    }

    const parsedStart = parseDate(startDate);
    const parsedEnd = parseDate(endDate);
    if (!parsedStart || !parsedEnd) {
      return NextResponse.json({ error: "Format tanggal tidak valid" }, { status: 400 });
    }
    if (parsedEnd < parsedStart) {
      return NextResponse.json(
        { error: "Tanggal berakhir tidak boleh sebelum tanggal mulai" },
        { status: 400 }
      );
    }

    const voucher = await prisma.voucher.create({
      data: {
        code: code.trim().toUpperCase(),
        type,
        value: numValue,
        minPurchase: parsedMinPurchase,
        maxDiscount: parsedMaxDiscount,
        startDate: parsedStart,
        endDate: parsedEnd,
        usageLimit: parsedUsageLimit !== null ? Math.floor(parsedUsageLimit) : null,
        isActive: isActive !== undefined ? Boolean(isActive) : true,
      },
    });

    return NextResponse.json(voucher, { status: 201 });
  } catch (error: any) {
    console.error("Failed to create voucher:", error);
    if (error?.code === "P2002") {
      return NextResponse.json(
        { error: "Kode voucher tersebut sudah terdaftar" },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: "Gagal membuat voucher" }, { status: 500 });
  }
}

// PUT /api/vouchers
export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      id,
      code,
      type,
      value,
      minPurchase,
      maxDiscount,
      startDate,
      endDate,
      usageLimit,
      isActive,
    } = body;

    if (!id) {
      return NextResponse.json({ error: "ID voucher wajib disertakan" }, { status: 400 });
    }

    if (type !== undefined && !ALLOWED_TYPES.includes(type)) {
      return NextResponse.json(
        { error: "Tipe voucher tidak valid (harus percentage atau nominal)" },
        { status: 400 }
      );
    }

    const needsExisting =
      (value !== undefined && type === undefined) ||
      (type === "percentage" && value === undefined) ||
      startDate !== undefined ||
      endDate !== undefined;

    const existing = needsExisting
      ? await prisma.voucher.findUnique({ where: { id } })
      : null;

    if (needsExisting && !existing) {
      return NextResponse.json({ error: "Voucher tidak ditemukan" }, { status: 404 });
    }

    const effectiveType = type ?? existing?.type;

    let numValue: number | undefined;
    if (value !== undefined) {
      const parsed = Number(value);
      if (!Number.isFinite(parsed) || parsed < 0) {
        return NextResponse.json({ error: "Nilai diskon harus angka >= 0" }, { status: 400 });
      }
      numValue = parsed;
    }

    const effectiveValue = numValue ?? existing?.value;
    if (
      effectiveType === "percentage" &&
      effectiveValue !== undefined &&
      effectiveValue > 100
    ) {
      return NextResponse.json(
        { error: "Persentase diskon tidak boleh lebih dari 100%" },
        { status: 400 }
      );
    }

    let parsedMinPurchase: number | null | undefined;
    if (minPurchase !== undefined) {
      const parsed = parseNonNegativeNumber(minPurchase);
      if (Number.isNaN(parsed)) {
        return NextResponse.json(
          { error: "Minimal pembelian harus angka >= 0" },
          { status: 400 }
        );
      }
      parsedMinPurchase = parsed;
    }

    let parsedMaxDiscount: number | null | undefined;
    if (maxDiscount !== undefined) {
      const parsed = parseNonNegativeNumber(maxDiscount);
      if (Number.isNaN(parsed)) {
        return NextResponse.json(
          { error: "Maksimal diskon harus angka >= 0" },
          { status: 400 }
        );
      }
      parsedMaxDiscount = parsed;
    }

    let parsedUsageLimit: number | null | undefined;
    if (usageLimit !== undefined) {
      const parsed = parseNonNegativeNumber(usageLimit);
      if (Number.isNaN(parsed)) {
        return NextResponse.json(
          { error: "Batas kuota harus angka >= 0" },
          { status: 400 }
        );
      }
      parsedUsageLimit = parsed !== null ? Math.floor(parsed) : null;
    }

    let parsedStart: Date | undefined;
    if (startDate !== undefined) {
      const d = parseDate(startDate);
      if (!d) {
        return NextResponse.json({ error: "Format tanggal mulai tidak valid" }, { status: 400 });
      }
      parsedStart = d;
    }

    let parsedEnd: Date | undefined;
    if (endDate !== undefined) {
      const d = parseDate(endDate);
      if (!d) {
        return NextResponse.json({ error: "Format tanggal berakhir tidak valid" }, { status: 400 });
      }
      parsedEnd = d;
    }

    if ((parsedStart || parsedEnd) && existing) {
      const effectiveStart = parsedStart ?? existing.startDate;
      const effectiveEnd = parsedEnd ?? existing.endDate;
      if (effectiveEnd < effectiveStart) {
        return NextResponse.json(
          { error: "Tanggal berakhir tidak boleh sebelum tanggal mulai" },
          { status: 400 }
        );
      }
    }

    const updated = await prisma.voucher.update({
      where: { id },
      data: {
        ...(code !== undefined && { code: String(code).trim().toUpperCase() }),
        ...(type !== undefined && { type }),
        ...(numValue !== undefined && { value: numValue }),
        ...(parsedMinPurchase !== undefined && { minPurchase: parsedMinPurchase }),
        ...(parsedMaxDiscount !== undefined && { maxDiscount: parsedMaxDiscount }),
        ...(parsedStart && { startDate: parsedStart }),
        ...(parsedEnd && { endDate: parsedEnd }),
        ...(parsedUsageLimit !== undefined && { usageLimit: parsedUsageLimit }),
        ...(isActive !== undefined && { isActive: Boolean(isActive) }),
      },
    });

    return NextResponse.json(updated);
  } catch (error: any) {
    console.error("Failed to update voucher:", error);
    if (error?.code === "P2025") {
      return NextResponse.json({ error: "Voucher tidak ditemukan" }, { status: 404 });
    }
    if (error?.code === "P2002") {
      return NextResponse.json(
        { error: "Kode voucher tersebut sudah digunakan" },
        { status: 409 }
      );
    }
    if (error?.code === "P2003") {
      return NextResponse.json(
        { error: "Voucher tidak dapat diubah karena masih terhubung dengan data lain" },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: "Gagal memperbarui voucher" }, { status: 500 });
  }
}

// DELETE /api/vouchers
export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID voucher wajib disertakan" }, { status: 400 });
    }

    await prisma.voucher.delete({
      where: { id },
    });

    return NextResponse.json({ message: "Voucher berhasil dihapus" });
  } catch (error: any) {
    if (error?.code === "P2025") {
      return NextResponse.json({ error: "Voucher tidak ditemukan" }, { status: 404 });
    }
    if (error?.code === "P2003") {
      return NextResponse.json(
        { error: "Voucher tidak dapat dihapus karena sudah dipakai pada transaksi" },
        { status: 409 }
      );
    }
    console.error("Failed to delete voucher:", error);
    return NextResponse.json({ error: "Gagal menghapus voucher" }, { status: 500 });
  }
}
