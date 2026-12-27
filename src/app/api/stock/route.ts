import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/stock
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const productId = searchParams.get("productId");
    const eventId = searchParams.get("eventId");
    const reason = searchParams.get("reason");

    // Ambil produk beserta varian & resep bahan baku untuk menghitung kesiapan otomatis
    const rawProducts = await prisma.product.findMany({
      orderBy: { name: "asc" },
      include: {
        category: true,
        variants: {
          where: { isActive: true },
          orderBy: [{ packaging: "asc" }, { size: "asc" }],
          include: {
            ingredients: {
              include: { rawMaterial: true },
            },
          },
        },
      },
    });

    const products = rawProducts.map((p) => {
      let productAvailable = false;
      let productMaxProducible = 0;
      let hasLowVariant = false;

      const enrichedVariants = p.variants.map((v) => {
        let isAvailableByIngredients = true;
        let maxProducible = v.stock;
        let limitingIngredient: { name: string; stock: number; unit: string; required: number } | null = null;

        if (v.ingredients && v.ingredients.length > 0) {
          let minCap = Infinity;
          let hasInvalidOrMissing = false;

          for (const ing of v.ingredients) {
            const raw = ing.rawMaterial;
            if (!raw || ing.amount <= 0) {
              hasInvalidOrMissing = true;
              isAvailableByIngredients = false;
              continue;
            }
            if (raw.stock < ing.amount) {
              isAvailableByIngredients = false;
            }
            const cap = Math.floor(raw.stock / ing.amount);
            if (cap < minCap) {
              minCap = cap;
              limitingIngredient = {
                name: raw.name,
                stock: raw.stock,
                unit: raw.unit,
                required: ing.amount,
              };
            }
          }
          maxProducible = hasInvalidOrMissing || minCap === Infinity ? 0 : Math.max(0, minCap);
        }

        if (isAvailableByIngredients && maxProducible > 0) {
          productAvailable = true;
        }
        if (maxProducible > productMaxProducible) {
          productMaxProducible = maxProducible;
        }
        if (!isAvailableByIngredients || maxProducible <= 3) {
          hasLowVariant = true;
        }

        return {
          id: v.id,
          packaging: v.packaging,
          size: v.size,
          price: v.price,
          stock: v.stock,
          isActive: v.isActive,
          hasRecipe: v.ingredients.length > 0,
          maxProducible,
          isAvailableByIngredients,
          limitingIngredient,
        };
      });

      if (p.variants.length === 0) {
        productAvailable = p.stock > 0;
        productMaxProducible = p.stock;
        hasLowVariant = p.stock <= 10;
      }

      return {
        ...p,
        variants: enrichedVariants,
        isAvailableByIngredients: productAvailable,
        maxProducible: productMaxProducible,
        isLowStock: !productAvailable || hasLowVariant,
      };
    });

    const lowStockProducts = products.filter((p) => p.isLowStock && p.isActive);

    // Ambil StockLog dengan filter
    const logWhere: any = {};
    if (productId && productId !== "all") {
      logWhere.productId = productId;
    }
    if (eventId && eventId !== "all") {
      logWhere.eventId = eventId;
    }
    if (reason && reason !== "all") {
      logWhere.reason = reason;
    }

    const logs = await prisma.stockLog.findMany({
      where: logWhere,
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        product: { select: { id: true, name: true, unit: true } },
        event: { select: { id: true, name: true, location: true } },
      },
    });

    // Ringkasan alokasi stok ke event (berapa banyak stok dibawa per event)
    const eventAllocations = await prisma.stockLog.findMany({
      where: {
        reason: "dibawa ke event",
        eventId: { not: null },
      },
      include: {
        product: true,
        event: true,
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return NextResponse.json(
      {
        products,
        lowStockProducts,
        lowStockCount: lowStockProducts.length,
        logs,
        eventAllocations,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Failed to fetch stock info:", error);
    return NextResponse.json({ error: "Gagal mengambil data stok" }, { status: 500 });
  }
}

// POST /api/stock
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, productId, variantId, changeQty, reason, eventId, allocations } = body;

    // Aksi 1: Alokasi stok ke event (Bawa stok ke booth bazaar)
    if (action === "allocate_event") {
      if (!eventId || !allocations || !Array.isArray(allocations) || allocations.length === 0) {
        return NextResponse.json({ error: "Event dan daftar item alokasi wajib diisi" }, { status: 400 });
      }

      const validAllocations = allocations
        .map((item: any) => ({
          productId: item.productId,
          variantId: item.variantId || null,
          qty: Number(item.qty),
        }))
        .filter((item: any) => item.productId && Number.isFinite(item.qty) && item.qty > 0);

      if (validAllocations.length === 0) {
        return NextResponse.json(
          { error: "Tentukan minimal 1 produk dengan jumlah alokasi lebih dari 0" },
          { status: 400 }
        );
      }

      await prisma.$transaction(async (tx) => {
        for (const item of validAllocations) {
          // Floor stock safely at 0 (handles legacy negative stock gracefully without crashing)
          if (item.variantId) {
            const v = await tx.productVariant.findUnique({ where: { id: item.variantId } });
            if (v) {
              await tx.productVariant.update({
                where: { id: item.variantId },
                data: { stock: Math.max(0, v.stock - item.qty) },
              });
            }
          }

          const prod = await tx.product.findUnique({ where: { id: item.productId } });
          if (prod) {
            await tx.product.update({
              where: { id: item.productId },
              data: { stock: Math.max(0, prod.stock - item.qty) },
            });
          }

          // Catat log alokasi dibawa ke event
          await tx.stockLog.create({
            data: {
              productId: item.productId,
              changeQty: -item.qty, // Berkurang dari stok induk / gudang persiapan
              reason: "dibawa ke event",
              eventId,
            },
          });
        }
      });

      return NextResponse.json({ message: "Alokasi stok ke event berhasil dicatat!" });
    }

    // Aksi 2: Restock / Penyesuaian stok per produk
    if (!productId || changeQty === undefined) {
      return NextResponse.json({ error: "ID produk dan jumlah perubahan stok wajib diisi" }, { status: 400 });
    }

    const qty = Number(changeQty);
    if (!Number.isFinite(qty) || qty === 0) {
      return NextResponse.json(
        { error: "Jumlah perubahan stok harus berupa angka valid dan tidak boleh 0" },
        { status: 400 }
      );
    }

    const validReason = reason || (qty >= 0 ? "restock" : "koreksi");
    if (validReason === "restock" && qty < 0) {
      return NextResponse.json(
        { error: "Jumlah restock tidak boleh bernilai negatif" },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (variantId) {
        const existingVar = await tx.productVariant.findUnique({ where: { id: variantId } });
        if (!existingVar) {
          const err: any = new Error("Varian produk tidak ditemukan");
          err.code = "P2025";
          throw err;
        }
        await tx.productVariant.update({
          where: { id: variantId },
          data: { stock: Math.max(0, existingVar.stock + qty) },
        });
      }

      const existingProd = await tx.product.findUnique({ where: { id: productId } });
      if (!existingProd) {
        const err: any = new Error("Produk tidak ditemukan");
        err.code = "P2025";
        throw err;
      }

      const product = await tx.product.update({
        where: { id: productId },
        data: {
          stock: Math.max(0, existingProd.stock + qty),
        },
      });

      await tx.stockLog.create({
        data: {
          productId,
          changeQty: qty,
          reason: validReason,
          eventId: eventId || null,
        },
      });

      return product;
    });

    return NextResponse.json(updated);
  } catch (error: any) {
    console.error("Failed to update stock:", error);
    if (error?.code === "P2025") {
      return NextResponse.json({ error: error.message || "Data produk atau varian tidak ditemukan" }, { status: 404 });
    }
    return NextResponse.json({ error: "Gagal memproses penyesuaian stok" }, { status: 500 });
  }
}
