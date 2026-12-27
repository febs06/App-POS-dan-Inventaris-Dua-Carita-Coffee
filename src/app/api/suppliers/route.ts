import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function parseNonNegativeFloat(value: unknown): number | null {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return null;
  return num;
}

// GET /api/suppliers
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type");

    const where: any = {};
    if (type && type !== "all") {
      where.type = type;
    }

    const suppliers = await prisma.supplier.findMany({
      where,
      orderBy: { code: "asc" },
      include: {
        items: {
          orderBy: { name: "asc" },
        },
        priceHistories: {
          orderBy: { date: "desc" },
          take: 20,
        },
      },
    });

    const allItems = await prisma.supplierItem.findMany({
      orderBy: { name: "asc" },
      include: {
        supplier: {
          select: { id: true, code: true, name: true, phone: true, city: true },
        },
      },
    });

    const allHistories = await prisma.supplierPriceHistory.findMany({
      orderBy: { date: "desc" },
      include: {
        supplier: {
          select: { id: true, code: true, name: true },
        },
      },
    });

    return NextResponse.json(
      {
        suppliers,
        items: allItems,
        histories: allHistories,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error: any) {
    console.error("GET /api/suppliers error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST /api/suppliers
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action } = body;

    // Aksi 1: Buat Supplier Baru
    if (action === "create_supplier" || !action) {
      const { code, name, pic, phone, city, type, mapsUrl, notes } = body;
      if (!code?.trim() || !name?.trim()) {
        return NextResponse.json(
          { error: "Kode supplier dan nama supplier wajib diisi" },
          { status: 400 }
        );
      }

      const normalizedCode = String(code).trim().toUpperCase();
      const existing = await prisma.supplier.findUnique({
        where: { code: normalizedCode },
      });
      if (existing) {
        return NextResponse.json(
          { error: `Supplier dengan kode ${normalizedCode} sudah terdaftar` },
          { status: 409 }
        );
      }

      const supplier = await prisma.supplier.create({
        data: {
          code: normalizedCode,
          name: name.trim(),
          pic: pic?.trim() || null,
          phone: phone?.trim() || null,
          city: city?.trim() || "Bandung",
          type: type?.trim() || "Bahan Baku",
          mapsUrl: mapsUrl?.trim() || null,
          status: "Aktif",
          notes: notes?.trim() || null,
        },
      });

      return NextResponse.json(supplier, { status: 201 });
    }

    // Aksi 2: Buat Item Supplier Baru (atomic transaction)
    if (action === "create_item") {
      const { supplierId, category, name, qty, unit, price, notes } = body;
      if (!supplierId || !name?.trim() || price === undefined || price === "") {
        return NextResponse.json(
          { error: "Supplier, nama item, dan harga wajib diisi" },
          { status: 400 }
        );
      }

      const parsedQty =
        qty === undefined || qty === "" ? 1 : parseNonNegativeFloat(qty);
      if (parsedQty === null) {
        return NextResponse.json(
          { error: "Qty harus angka >= 0" },
          { status: 400 }
        );
      }

      const parsedPrice = parseNonNegativeFloat(price);
      if (parsedPrice === null) {
        return NextResponse.json(
          { error: "Harga harus angka >= 0" },
          { status: 400 }
        );
      }

      const item = await prisma.$transaction(async (tx) => {
        const created = await tx.supplierItem.create({
          data: {
            supplierId,
            category: category || "Bahan Baku",
            name: name.trim(),
            qty: parsedQty,
            unit: unit || "Pcs",
            price: parsedPrice,
            priceDate: new Date(),
            status: "Aktif",
            notes: notes?.trim() || null,
          },
        });

        await tx.supplierPriceHistory.create({
          data: {
            supplierId,
            supplierItemId: created.id,
            itemName: created.name,
            qty: created.qty,
            unit: created.unit,
            price: created.price,
            priceDiff: 0,
            date: new Date(),
            notes: "Harga Awal",
          },
        });

        return created;
      });

      return NextResponse.json(item, { status: 201 });
    }

    // Aksi 3: Update Harga Item & Catat History (atomic transaction)
    if (action === "update_price") {
      const { itemId, newPrice, notes } = body;
      if (!itemId || newPrice === undefined || newPrice === "") {
        return NextResponse.json(
          { error: "Item ID dan harga baru wajib disertakan" },
          { status: 400 }
        );
      }

      const parsedPrice = parseNonNegativeFloat(newPrice);
      if (parsedPrice === null) {
        return NextResponse.json(
          { error: "Harga baru harus angka >= 0" },
          { status: 400 }
        );
      }

      const updatedItem = await prisma.$transaction(async (tx) => {
        const currentItem = await tx.supplierItem.findUnique({
          where: { id: itemId },
        });

        if (!currentItem) {
          throw new Error("NOT_FOUND");
        }

        const priceDiff = parsedPrice - currentItem.price;

        const updated = await tx.supplierItem.update({
          where: { id: itemId },
          data: {
            price: parsedPrice,
            priceDate: new Date(),
          },
        });

        await tx.supplierPriceHistory.create({
          data: {
            supplierId: currentItem.supplierId,
            supplierItemId: currentItem.id,
            itemName: currentItem.name,
            qty: currentItem.qty,
            unit: currentItem.unit,
            price: parsedPrice,
            priceDiff,
            date: new Date(),
            notes:
              notes?.trim() ||
              (priceDiff > 0 ? "Kenaikan harga" : "Penurunan harga"),
          },
        });

        return updated;
      });

      return NextResponse.json(updatedItem);
    }

    return NextResponse.json({ error: "Action tidak valid" }, { status: 400 });
  } catch (error: any) {
    if (error?.message === "NOT_FOUND" || error?.code === "P2025") {
      return NextResponse.json({ error: "Item tidak ditemukan" }, { status: 404 });
    }
    if (error?.code === "P2002") {
      return NextResponse.json(
        { error: "Kode supplier sudah terdaftar" },
        { status: 409 }
      );
    }
    if (error?.code === "P2003") {
      return NextResponse.json(
        { error: "Referensi supplier tidak ditemukan" },
        { status: 409 }
      );
    }
    console.error("POST /api/suppliers error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
