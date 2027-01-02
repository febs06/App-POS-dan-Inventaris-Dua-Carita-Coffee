import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getBatchMethod } from "@/lib/stock-batch";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const rawCategory = searchParams.get("category");
    const status = searchParams.get("status"); // 'critical', 'safe'
    const search = searchParams.get("search");

    const where: any = {};

    if (rawCategory && rawCategory !== "all") {
      const decoded = rawCategory.trim();

      // Normalisasi kategori multi-kata / variasi penulisan
      if (
        decoded === "Kemasan & Packaging" ||
        decoded.startsWith("Kemasan") ||
        decoded.startsWith("Packaging")
      ) {
        where.category = { in: ["Kemasan & Packaging", "Kemasan", "Packaging"] };
      } else if (
        decoded === "Topping & Tambahan" ||
        decoded.startsWith("Topping") ||
        decoded.startsWith("Tambahan")
      ) {
        where.category = { in: ["Topping & Tambahan", "Topping", "Tambahan"] };
      } else if (
        decoded === "Syrup/Flavor" ||
        decoded === "Sirup & Flavour" ||
        decoded.toLowerCase().includes("syrup") ||
        decoded.toLowerCase().includes("sirup")
      ) {
        where.category = { in: ["Syrup/Flavor", "Sirup & Flavour"] };
      } else if (
        decoded === "Sweatener/Gula" ||
        decoded === "Sweetener / Gula / Pemanis" ||
        decoded.toLowerCase().includes("gula") ||
        decoded.toLowerCase().includes("sweatener") ||
        decoded.toLowerCase().includes("sweetener") ||
        decoded.toLowerCase().includes("pemanis")
      ) {
        where.category = {
          in: ["Sweetener / Gula / Pemanis", "Sweatener/Gula", "Gula", "Sweetener", "Pemanis"],
        };
      } else if (decoded === "Dairy/Susu" || decoded.toLowerCase().includes("susu")) {
        where.category = { in: ["Dairy/Susu", "Dairy / Susu", "Susu"] };
      } else {
        where.category = { equals: decoded, mode: "insensitive" };
      }
    }

    if (search && search.trim()) {
      const q = search.trim();
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { supplier: { contains: q, mode: "insensitive" } },
        { category: { contains: q, mode: "insensitive" } },
      ];
    }

    // Compute global KPI stats BEFORE applying search/category/status filters
    const allMaterials = await prisma.rawMaterial.findMany({
      select: {
        id: true,
        name: true,
        stock: true,
        minStock: true,
        unit: true,
        costPerUnit: true,
        supplier: true,
        category: true,
        buyUnit: true,
        packSize: true,
        lastPackPrice: true,
      },
      orderBy: [{ category: "asc" }, { name: "asc" }],
    });
    const lowStockMaterials = allMaterials.filter((m) => m.stock <= m.minStock);
    const totalCount = allMaterials.length;
    const lowStockCount = lowStockMaterials.length;
    const totalInventoryValue = allMaterials.reduce(
      (sum, m) => sum + m.stock * m.costPerUnit,
      0
    );

    let materials = await prisma.rawMaterial.findMany({
      where,
      orderBy: [{ category: "asc" }, { name: "asc" }],
      include: {
        logs: {
          orderBy: { createdAt: "desc" },
          take: 5,
        },
        stockBatches: {
          where: { qtyRemaining: { gt: 0 } },
          orderBy: [{ expiryDate: { sort: "asc", nulls: "last" } }, { receivedAt: "asc" }],
          select: {
            id: true,
            qtyRemaining: true,
            method: true,
            receivedAt: true,
            expiryDate: true,
          },
        },
      },
    });

    if (status === "critical") {
      materials = materials.filter((m) => m.stock <= m.minStock);
    } else if (status === "safe") {
      materials = materials.filter((m) => m.stock > m.minStock);
    }

    const enrichedMaterials = materials.map((m) => {
      const batchMethod = getBatchMethod(m.category, m.name);
      const nearestExpiry = m.stockBatches.find((b) => b.expiryDate !== null)?.expiryDate ?? null;
      return {
        ...m,
        batchMethod,
        nearestExpiryDate: nearestExpiry ? nearestExpiry.toISOString() : null,
        activeBatchCount: m.stockBatches.length,
      };
    });

    return NextResponse.json(
      {
        materials: enrichedMaterials,
        allMaterials,
        lowStockMaterials,
        totalCount,
        lowStockCount,
        totalInventoryValue,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error: any) {
    console.error("GET /api/raw-materials error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, category, stock, unit, minStock, costPerUnit, supplier, buyUnit, packSize, lastPackPrice } = body;

    if (!name || !unit) {
      return NextResponse.json(
        { error: "Nama bahan baku dan satuan wajib diisi" },
        { status: 400 }
      );
    }

    const initialStock = stock !== undefined && stock !== null && stock !== "" ? parseFloat(stock) : 0;
    const parsedMinStock = minStock !== undefined && minStock !== null && minStock !== "" ? parseFloat(minStock) : 10;
    const parsedPackSize =
      packSize !== undefined && packSize !== null && packSize !== ""
        ? parseFloat(packSize)
        : unit === "gram" || unit === "ml"
        ? 1000
        : 1;
    const parsedPackPrice =
      lastPackPrice !== undefined && lastPackPrice !== null && lastPackPrice !== ""
        ? parseFloat(lastPackPrice)
        : null;
    let initialCostPerUnit =
      costPerUnit !== undefined && costPerUnit !== null && costPerUnit !== ""
        ? parseFloat(String(costPerUnit).replace(",", "."))
        : 0;

    if (
      !Number.isFinite(initialStock) ||
      initialStock < 0 ||
      !Number.isFinite(parsedMinStock) ||
      parsedMinStock < 0 ||
      !Number.isFinite(parsedPackSize) ||
      parsedPackSize <= 0 ||
      (parsedPackPrice !== null && (!Number.isFinite(parsedPackPrice) || parsedPackPrice < 0)) ||
      !Number.isFinite(initialCostPerUnit) ||
      initialCostPerUnit < 0
    ) {
      return NextResponse.json(
        { error: "Nilai numerik stok, batas minimum, isi kemasan, dan harga harus valid dan tidak negatif" },
        { status: 400 }
      );
    }

    if (initialCostPerUnit === 0 && parsedPackPrice && parsedPackSize > 0) {
      initialCostPerUnit = Math.round((parsedPackPrice / parsedPackSize) * 10000) / 10000;
    }

    const rawCat = category?.trim() || "Bahan Minuman";
    const normalizedCategory = rawCat.toLowerCase().replace(/\s+/g, "") === "dairy/susu" ? "Dairy/Susu" : rawCat;

    const material = await prisma.rawMaterial.create({
      data: {
        name: name.trim(),
        category: normalizedCategory,
        stock: initialStock,
        unit: unit.trim(),
        minStock: parsedMinStock,
        costPerUnit: initialCostPerUnit,
        lastPurchasePrice: initialCostPerUnit > 0 ? initialCostPerUnit : null,
        buyUnit: buyUnit?.trim() || "pack",
        packSize: parsedPackSize,
        lastPackPrice: parsedPackPrice,
        supplier: supplier?.trim() || "",
      },
    });

    if (initialStock > 0) {
      await prisma.rawMaterialLog.create({
        data: {
          rawMaterialId: material.id,
          changeQty: initialStock,
          type: "restock",
          notes: "Saldo stok awal pendaftaran bahan",
          purchasePrice: initialCostPerUnit > 0 ? initialCostPerUnit : null,
          totalCost: initialCostPerUnit > 0 ? Math.round(initialStock * initialCostPerUnit) : null,
        },
      });
    }

    return NextResponse.json(material, { status: 201 });
  } catch (error: any) {
    console.error("POST /api/raw-materials error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const { id, name, category, unit, minStock, costPerUnit, supplier, buyUnit, packSize, lastPackPrice } = body;

    if (!id) {
      return NextResponse.json({ error: "ID bahan baku diperlukan" }, { status: 400 });
    }

    const parsedMinStock =
      minStock !== undefined && minStock !== null && minStock !== ""
        ? parseFloat(minStock)
        : undefined;
    const parsedPackSize =
      packSize !== undefined && packSize !== null && packSize !== ""
        ? parseFloat(packSize)
        : undefined;
    const parsedPackPrice =
      lastPackPrice !== undefined
        ? lastPackPrice !== null && lastPackPrice !== ""
          ? parseFloat(lastPackPrice)
          : null
        : undefined;
    let computedCostPerUnit =
      costPerUnit !== undefined && costPerUnit !== null && costPerUnit !== ""
        ? parseFloat(String(costPerUnit).replace(",", "."))
        : undefined;

    if (
      (parsedMinStock !== undefined && (!Number.isFinite(parsedMinStock) || parsedMinStock < 0)) ||
      (parsedPackSize !== undefined && (!Number.isFinite(parsedPackSize) || parsedPackSize <= 0)) ||
      (parsedPackPrice !== undefined &&
        parsedPackPrice !== null &&
        (!Number.isFinite(parsedPackPrice) || parsedPackPrice < 0)) ||
      (computedCostPerUnit !== undefined &&
        (!Number.isFinite(computedCostPerUnit) || computedCostPerUnit < 0))
    ) {
      return NextResponse.json(
        { error: "Nilai numerik batas minimum, isi kemasan, HPP, atau harga tidak valid" },
        { status: 400 }
      );
    }

    if ((computedCostPerUnit === undefined || computedCostPerUnit === 0) && parsedPackPrice && parsedPackSize && parsedPackSize > 0) {
      computedCostPerUnit = Math.round((parsedPackPrice / parsedPackSize) * 10000) / 10000;
    }

    const normalizedPutCategory =
      category !== undefined
        ? category.trim().toLowerCase().replace(/\s+/g, "") === "dairy/susu"
          ? "Dairy/Susu"
          : category.trim()
        : undefined;

    const updated = await prisma.rawMaterial.update({
      where: { id },
      data: {
        name: name !== undefined ? name.trim() : undefined,
        category: normalizedPutCategory,
        unit: unit !== undefined ? unit.trim() : undefined,
        minStock: parsedMinStock,
        costPerUnit: computedCostPerUnit !== undefined ? computedCostPerUnit : undefined,
        supplier: supplier !== undefined ? supplier.trim() : undefined,
        buyUnit: buyUnit !== undefined ? buyUnit.trim() : undefined,
        packSize: parsedPackSize,
        lastPackPrice: parsedPackPrice,
      },
    });

    return NextResponse.json(updated);
  } catch (error: any) {
    console.error("PUT /api/raw-materials error:", error);
    if (error?.code === "P2025") {
      return NextResponse.json({ error: "Bahan baku tidak ditemukan" }, { status: 404 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID bahan baku diperlukan" }, { status: 400 });
    }

    await prisma.rawMaterial.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("DELETE /api/raw-materials error:", error);
    if (error?.code === "P2003") {
      return NextResponse.json(
        {
          error:
            "Bahan baku tidak dapat dihapus karena masih digunakan pada resep menu atau riwayat.",
        },
        { status: 409 }
      );
    }
    if (error?.code === "P2025") {
      return NextResponse.json({ error: "Bahan baku tidak ditemukan" }, { status: 404 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
