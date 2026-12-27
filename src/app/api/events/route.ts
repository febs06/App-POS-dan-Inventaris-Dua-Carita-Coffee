import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const ALLOWED_STATUSES = ["upcoming", "ongoing", "selesai"] as const;

function parseDate(value: unknown): Date | null {
  if (typeof value !== "string" && !(value instanceof Date) && typeof value !== "number") {
    return null;
  }
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

// GET /api/events
export async function GET() {
  try {
    const events = await prisma.event.findMany({
      orderBy: { startDate: "desc" },
      include: {
        _count: {
          select: { orders: true },
        },
        orders: {
          select: {
            totalAmount: true,
            isVoided: true,
          },
        },
      },
    });

    const enriched = events.map((ev) => {
      const activeOrders = ev.orders.filter((o) => !o.isVoided);
      const totalRevenue = activeOrders.reduce((sum, o) => sum + o.totalAmount, 0);
      const { orders, ...rest } = ev;
      return {
        ...rest,
        orderCount: activeOrders.length,
        totalRevenue,
      };
    });

    return NextResponse.json(enriched, {
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Failed to fetch events:", error);
    return NextResponse.json({ error: "Gagal mengambil data event" }, { status: 500 });
  }
}

// POST /api/events
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, location, startDate, endDate, notes, status } = body;

    if (!name?.trim() || !location?.trim() || !startDate || !endDate) {
      return NextResponse.json(
        { error: "Nama, lokasi, dan tanggal wajib diisi" },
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
        { error: "Tanggal selesai tidak boleh sebelum tanggal mulai" },
        { status: 400 }
      );
    }

    const finalStatus = status ?? "upcoming";
    if (!ALLOWED_STATUSES.includes(finalStatus)) {
      return NextResponse.json(
        { error: "Status event tidak valid (harus upcoming, ongoing, atau selesai)" },
        { status: 400 }
      );
    }

    const event = await prisma.event.create({
      data: {
        name: name.trim(),
        location: location.trim(),
        startDate: parsedStart,
        endDate: parsedEnd,
        notes: notes?.trim() || null,
        status: finalStatus,
      },
    });

    return NextResponse.json(event, { status: 201 });
  } catch (error: any) {
    console.error("Failed to create event:", error);
    return NextResponse.json({ error: "Gagal membuat event" }, { status: 500 });
  }
}

// PUT /api/events
export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, name, location, startDate, endDate, notes, status } = body;

    if (!id) {
      return NextResponse.json({ error: "ID event wajib disertakan" }, { status: 400 });
    }

    if (status !== undefined && !ALLOWED_STATUSES.includes(status)) {
      return NextResponse.json(
        { error: "Status event tidak valid (harus upcoming, ongoing, atau selesai)" },
        { status: 400 }
      );
    }

    let parsedStart: Date | undefined;
    let parsedEnd: Date | undefined;

    if (startDate !== undefined) {
      const d = parseDate(startDate);
      if (!d) {
        return NextResponse.json({ error: "Format tanggal mulai tidak valid" }, { status: 400 });
      }
      parsedStart = d;
    }

    if (endDate !== undefined) {
      const d = parseDate(endDate);
      if (!d) {
        return NextResponse.json({ error: "Format tanggal selesai tidak valid" }, { status: 400 });
      }
      parsedEnd = d;
    }

    if (parsedStart || parsedEnd) {
      const existing = await prisma.event.findUnique({
        where: { id },
        select: { startDate: true, endDate: true },
      });
      if (!existing) {
        return NextResponse.json({ error: "Event tidak ditemukan" }, { status: 404 });
      }
      const effectiveStart = parsedStart ?? existing.startDate;
      const effectiveEnd = parsedEnd ?? existing.endDate;
      if (effectiveEnd < effectiveStart) {
        return NextResponse.json(
          { error: "Tanggal selesai tidak boleh sebelum tanggal mulai" },
          { status: 400 }
        );
      }
    }

    const updated = await prisma.event.update({
      where: { id },
      data: {
        ...(name !== undefined && { name: String(name).trim() }),
        ...(location !== undefined && { location: String(location).trim() }),
        ...(parsedStart && { startDate: parsedStart }),
        ...(parsedEnd && { endDate: parsedEnd }),
        ...(notes !== undefined && { notes: notes ? String(notes).trim() : null }),
        ...(status !== undefined && { status }),
      },
    });

    return NextResponse.json(updated);
  } catch (error: any) {
    if (error?.code === "P2025") {
      return NextResponse.json({ error: "Event tidak ditemukan" }, { status: 404 });
    }
    if (error?.code === "P2003") {
      return NextResponse.json(
        { error: "Event tidak dapat diubah karena masih terhubung dengan data lain" },
        { status: 409 }
      );
    }
    console.error("Failed to update event:", error);
    return NextResponse.json({ error: "Gagal memperbarui event" }, { status: 500 });
  }
}

// DELETE /api/events
export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID event wajib disertakan" }, { status: 400 });
    }

    await prisma.event.delete({
      where: { id },
    });

    return NextResponse.json({ message: "Event berhasil dihapus" });
  } catch (error: any) {
    if (error?.code === "P2025") {
      return NextResponse.json({ error: "Event tidak ditemukan" }, { status: 404 });
    }
    if (error?.code === "P2003") {
      return NextResponse.json(
        { error: "Event tidak dapat dihapus karena masih memiliki transaksi terkait" },
        { status: 409 }
      );
    }
    console.error("Failed to delete event:", error);
    return NextResponse.json({ error: "Gagal menghapus event" }, { status: 500 });
  }
}
