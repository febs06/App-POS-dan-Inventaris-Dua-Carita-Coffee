import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { hashPin, verifySessionToken } from "@/lib/auth";

async function requireOwnerOrManager() {
  const cookieStore = await cookies();
  const token = cookieStore.get("session_token")?.value;
  const sessionUser = verifySessionToken(token);

  if (!sessionUser) {
    return {
      error: NextResponse.json(
        { error: "Sesi tidak valid. Silakan login kembali." },
        { status: 401 }
      ),
    };
  }

  if (sessionUser.role !== "OWNER" && sessionUser.role !== "MANAGER") {
    return {
      error: NextResponse.json(
        { error: "Akses ditolak: Hanya Owner/Manager yang diizinkan." },
        { status: 403 }
      ),
    };
  }

  return { sessionUser };
}

export async function GET() {
  try {
    const auth = await requireOwnerOrManager();
    if ("error" in auth) return auth.error;

    const employees = await prisma.employee.findMany({
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        name: true,
        email: true,
        username: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    return NextResponse.json(employees, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error: any) {
    console.error("GET /api/employees error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const auth = await requireOwnerOrManager();
    if ("error" in auth) return auth.error;

    const body = await req.json();
    const { name, email, username, pin, role } = body;

    const inputEmail = (email || username || "").toLowerCase().trim();

    if (!name || !inputEmail || !pin) {
      return NextResponse.json(
        { error: "Nama, email, dan password wajib diisi" },
        { status: 400 }
      );
    }

    const cleanEmail = inputEmail.includes("@") ? inputEmail : `${inputEmail}@duacarita.com`;
    const cleanUsername = username ? username.toLowerCase().trim() : inputEmail.split("@")[0];

    const existing = await prisma.employee.findFirst({
      where: {
        OR: [
          { email: cleanEmail },
          { username: cleanUsername },
        ],
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Email atau username sudah terdaftar untuk staf lain" },
        { status: 400 }
      );
    }

    const cleanPin = String(pin).trim();
    if (cleanPin.length < 6) {
      return NextResponse.json(
        { error: "Password / PIN minimal 6 karakter (disarankan 8 karakter kombinasi huruf & angka)" },
        { status: 400 }
      );
    }

    if (/^(\d)\1+$/.test(cleanPin) || ["123456", "654321", "12345678", "password"].includes(cleanPin.toLowerCase())) {
      return NextResponse.json(
        { error: "Password terlalu sederhana. Gunakan kombinasi huruf dan angka yang unik" },
        { status: 400 }
      );
    }

    const hashedPin = hashPin(cleanPin);

    const employee = await prisma.employee.create({
      data: {
        name: name.trim(),
        email: cleanEmail,
        username: cleanUsername,
        pinHash: hashedPin,
        pin: null, // Do not store plaintext
        role: role || "KASIR",
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        username: true,
        role: true,
        isActive: true,
      },
    });

    return NextResponse.json(employee, { status: 201 });
  } catch (error: any) {
    if (error?.code === "P2002") {
      return NextResponse.json(
        { error: "Email atau username sudah terdaftar untuk staf lain" },
        { status: 409 }
      );
    }
    console.error("POST /api/employees error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const auth = await requireOwnerOrManager();
    if ("error" in auth) return auth.error;

    const body = await req.json();
    const { id, name, email, username, pin, role, isActive } = body;

    if (!id) {
      return NextResponse.json({ error: "ID karyawan dibutuhkan" }, { status: 400 });
    }

    // Safety check: Pastikan tidak menonaktifkan atau mengubah role satu-satunya Owner aktif di sistem
    if (isActive === false || role === "KASIR") {
      const targetEmp = await prisma.employee.findUnique({ where: { id } });
      if (targetEmp?.role === "OWNER") {
        const otherActiveOwners = await prisma.employee.count({
          where: { role: "OWNER", isActive: true, NOT: { id } },
        });
        if (otherActiveOwners === 0) {
          return NextResponse.json(
            { error: "Satu-satunya akun Owner aktif tidak dapat dinonaktifkan atau diubah role-nya." },
            { status: 400 }
          );
        }
      }
    }

    const updateData: any = {};
    if (name !== undefined) updateData.name = name.trim();
    if (email !== undefined) {
      const cleanEmail = String(email).toLowerCase().trim();
      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return NextResponse.json({ error: "Format email tidak valid" }, { status: 400 });
      }
      const existingEmail = await prisma.employee.findFirst({
        where: { email: cleanEmail, NOT: { id } },
      });
      if (existingEmail) {
        return NextResponse.json({ error: "Email sudah digunakan oleh staf lain" }, { status: 400 });
      }
      updateData.email = cleanEmail;
    }
    if (username !== undefined) {
      const cleanUsername = username.toLowerCase().trim();
      const existingUser = await prisma.employee.findFirst({
        where: { username: cleanUsername, NOT: { id } },
      });
      if (existingUser) {
        return NextResponse.json({ error: "Username sudah digunakan karyawan lain" }, { status: 400 });
      }
      updateData.username = cleanUsername;
    }
    if (pin !== undefined && pin.trim() !== "") {
      const cleanPin = String(pin).trim();
      if (cleanPin.length < 6) {
        return NextResponse.json(
          { error: "Password / PIN minimal 6 karakter (disarankan 8 karakter kombinasi huruf & angka)" },
          { status: 400 }
        );
      }
      if (/^(\d)\1+$/.test(cleanPin) || ["123456", "654321", "12345678", "password"].includes(cleanPin.toLowerCase())) {
        return NextResponse.json(
          { error: "Password terlalu sederhana. Gunakan kombinasi huruf dan angka yang unik" },
          { status: 400 }
        );
      }
      updateData.pinHash = hashPin(cleanPin);
      updateData.pin = null;
    }
    if (role !== undefined) updateData.role = role;
    if (isActive !== undefined) updateData.isActive = isActive;

    const updated = await prisma.employee.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        username: true,
        role: true,
        isActive: true,
      },
    });

    return NextResponse.json(updated);
  } catch (error: any) {
    if (error?.code === "P2025") {
      return NextResponse.json({ error: "Data karyawan tidak ditemukan" }, { status: 404 });
    }
    if (error?.code === "P2002") {
      return NextResponse.json({ error: "Email atau username sudah digunakan oleh staf lain" }, { status: 409 });
    }
    console.error("PUT /api/employees error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
