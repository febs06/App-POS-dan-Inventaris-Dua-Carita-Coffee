import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const [activeEvent, storeSetting, activeProducts] = await Promise.all([
      prisma.event.findFirst({
        where: { status: "ongoing" },
        select: {
          id: true,
          name: true,
          location: true,
        },
      }),
      prisma.storeSetting.findFirst({
        select: {
          storeName: true,
          tagline: true,
          logoUrl: true,
        },
      }),
      prisma.product.findMany({
        where: { isActive: true },
        select: {
          id: true,
          isActive: true,
          stock: true,
          variants: {
            where: { isActive: true },
            select: {
              isActive: true,
              stock: true,
              ingredients: {
                select: {
                  amount: true,
                  rawMaterial: {
                    select: {
                      stock: true,
                    },
                  },
                },
              },
            },
          },
        },
      }),
    ]);

    let lowStockCount = 0;

    for (const p of activeProducts) {
      let productAvailable = false;
      let hasLowVariant = false;

      for (const v of p.variants) {
        let isAvailableByIngredients = true;
        let maxProducible = v.stock;

        if (v.ingredients.length > 0) {
          let minCap = Infinity;
          for (const ing of v.ingredients) {
            const raw = ing.rawMaterial;
            if (!raw || raw.stock < ing.amount) {
              isAvailableByIngredients = false;
            }
            if (raw && ing.amount > 0) {
              const cap = Math.floor(raw.stock / ing.amount);
              if (cap < minCap) {
                minCap = cap;
              }
            }
          }
          maxProducible = minCap === Infinity ? 0 : Math.max(0, minCap);
        }

        if (isAvailableByIngredients && maxProducible > 0) {
          productAvailable = true;
        }
        if (!isAvailableByIngredients || maxProducible <= 3) {
          hasLowVariant = true;
        }
      }

      if (p.variants.length === 0) {
        productAvailable = p.stock > 0;
        hasLowVariant = p.stock <= 10;
      }

      if (!productAvailable || hasLowVariant) {
        lowStockCount += 1;
      }
    }

    return NextResponse.json(
      {
        activeEvent,
        storeSetting,
        lowStockCount,
      },
      {
        headers: {
          "Cache-Control": "private, max-age=15, stale-while-revalidate=30",
        },
      }
    );
  } catch (error) {
    console.error("Failed to fetch shell data:", error);
    return NextResponse.json({ error: "Gagal mengambil data shell" }, { status: 500 });
  }
}
