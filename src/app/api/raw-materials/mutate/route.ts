import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { formatRupiah } from "@/lib/format";
import { consumeFromBatches, recordRestockBatch } from "@/lib/stock-batch";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const rawMaterialId = searchParams.get("rawMaterialId");
    const type = searchParams.get("type");
    const rawLimit = parseInt(searchParams.get("limit") || "100", 10);
    const limit = Number.isFinite(rawLimit) ? Math.min(200, Math.max(1, rawLimit)) : 100;

    const where: any = {};
    if (rawMaterialId && rawMaterialId !== "all") {
      where.rawMaterialId = rawMaterialId;
    }
    if (type && type !== "all") {
      where.type = type;
    }

    const logs = await prisma.rawMaterialLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: limit,
      include: {
        rawMaterial: {
          select: {
            id: true,
            name: true,
            unit: true,
            category: true,
            costPerUnit: true,
            lastPurchasePrice: true,
            supplier: true,
            buyUnit: true,
            packSize: true,
            lastPackPrice: true,
          },
        },
      },
    });

    return NextResponse.json(logs, { headers: { "Cache-Control": "no-store" } });
  } catch (error: any) {
    console.error("GET /api/raw-materials/mutate error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      rawMaterialId,
      changeQty,
      type,
      notes,
      date,
      purchasePrice,
      supplierName,
      costMethod = "average", // "average" (Weighted Moving Average) or "latest" (Harga Terakhir)
      recordCashExpense = false,
      packQty,
      packPrice,
      packSize,
      buyUnit,
      expiryDate,
    } = body;

    if (!rawMaterialId || !type) {
      return NextResponse.json(
        { error: "Bahan baku dan jenis mutasi wajib diisi" },
        { status: 400 }
      );
    }

    const material = await prisma.rawMaterial.findUnique({
      where: { id: rawMaterialId },
    });

    if (!material) {
      return NextResponse.json(
        { error: "Bahan baku tidak ditemukan" },
        { status: 404 }
      );
    }

    // Determine quantity and pricing (support Pack purchase vs Base unit purchase)
    let isPackMode = false;
    let parsedPackQty: number | null = null;
    let parsedPackPrice: number | null = null;
    let parsedPackSize: number = material.packSize || (material.unit === "gram" || material.unit === "ml" ? 1000 : 1);

    if (packSize !== undefined && packSize !== null && parseFloat(packSize) > 0) {
      parsedPackSize = parseFloat(packSize);
    }

    let qty = 0;
    if (packQty !== undefined && packQty !== null && packQty !== "") {
      const pQtyVal = parseFloat(packQty);
      if (!Number.isFinite(pQtyVal) || pQtyVal <= 0) {
        return NextResponse.json(
          { error: "Jumlah pack/kemasan harus berupa angka positif lebih dari 0" },
          { status: 400 }
        );
      }
      isPackMode = true;
      parsedPackQty = pQtyVal;
      qty = parsedPackQty * parsedPackSize;
      if (packPrice !== undefined && packPrice !== null && packPrice !== "") {
        const pPriceVal = parseFloat(packPrice);
        if (!Number.isFinite(pPriceVal) || pPriceVal < 0) {
          return NextResponse.json(
            { error: "Harga per pack/kemasan tidak boleh negatif atau tidak valid" },
            { status: 400 }
          );
        }
        parsedPackPrice = pPriceVal;
      }
    } else if (changeQty !== undefined && changeQty !== null) {
      qty = parseFloat(changeQty);
    }

    if (!Number.isFinite(qty) || qty === 0) {
      return NextResponse.json(
        { error: "Jumlah mutasi harus berupa angka valid dan tidak boleh 0" },
        { status: 400 }
      );
    }

    if (type !== "koreksi" && qty < 0) {
      return NextResponse.json(
        { error: "Jumlah mutasi harus berupa angka positif lebih dari 0" },
        { status: 400 }
      );
    }

    // Determine sign: restock is positive, pemakaian / rusak is negative, koreksi keeps explicit sign
    let signedQty = qty;
    if (type === "pemakaian" || type === "rusak") {
      signedQty = -Math.abs(qty);
    } else if (type === "restock") {
      signedQty = Math.abs(qty);
    } else if (type === "koreksi") {
      signedQty = qty;
    }

    const newStock = Math.max(0, material.stock + signedQty);
    const logDate = date ? new Date(date) : new Date();
    if (Number.isNaN(logDate.getTime())) {
      return NextResponse.json({ error: "Format tanggal tidak valid" }, { status: 400 });
    }

    // Parse purchase price & calculate price fluctuation and new HPP (Cost Per Unit)
    let parsedPurchasePrice: number | null = null;
    let totalCost: number | null = null;
    let prevCost: number | null = material.lastPurchasePrice || (material.costPerUnit > 0 ? material.costPerUnit : null);
    let priceDiff: number | null = null;
    let priceDiffPercent: number | null = null;
    let unitPriceDiff: number | null = null;
    let newCostPerUnit = material.costPerUnit;

    if (type === "restock") {
      if (isPackMode && parsedPackPrice !== null) {
        // Pack mode: purchase price per base unit = packPrice / packSize
        parsedPurchasePrice = Math.round((parsedPackPrice / parsedPackSize) * 10000) / 10000;
        totalCost = Math.round((parsedPackQty || 1) * parsedPackPrice);

        // Fluctuation tracking on pack basis for RawMaterialLog
        const prevPackPrice = material.lastPackPrice || (prevCost ? prevCost * parsedPackSize : null);
        if (prevPackPrice && prevPackPrice > 0) {
          priceDiff = Math.round((parsedPackPrice - prevPackPrice) * 100) / 100;
          priceDiffPercent = Math.round(((parsedPackPrice - prevPackPrice) / prevPackPrice) * 1000) / 10;
        }
        // Unit-basis diff for SupplierPriceHistory (consistent with unit price stored there)
        if (prevCost && prevCost > 0) {
          unitPriceDiff = Math.round((parsedPurchasePrice - prevCost) * 100) / 100;
        }
      } else if (purchasePrice !== undefined && purchasePrice !== null && purchasePrice !== "") {
        const priceVal = parseFloat(purchasePrice);
        if (!isNaN(priceVal) && priceVal >= 0) {
          parsedPurchasePrice = priceVal;
          totalCost = Math.round(signedQty * priceVal);

          if (prevCost && prevCost > 0) {
            priceDiff = Math.round((priceVal - prevCost) * 100) / 100;
            unitPriceDiff = priceDiff;
            priceDiffPercent = Math.round(((priceVal - prevCost) / prevCost) * 1000) / 10;
          }
        }
      }

      if (parsedPurchasePrice !== null) {
        // Calculate updated HPP based on selected method
        if (costMethod === "latest") {
          newCostPerUnit = parsedPurchasePrice;
        } else {
          // Weighted Moving Average Cost:
          // New HPP = ((Current Stock * Current HPP) + (Restock Qty * New Price)) / Total Stock
          const currentStockVal = Math.max(0, material.stock) * (material.costPerUnit || parsedPurchasePrice);
          const additionVal = signedQty * parsedPurchasePrice;
          const totalStock = Math.max(0, material.stock) + signedQty;
          newCostPerUnit = totalStock > 0 ? (currentStockVal + additionVal) / totalStock : parsedPurchasePrice;
          newCostPerUnit = Math.round(newCostPerUnit * 10000) / 10000;
        }
      }
    }

    const cleanSupplierName = supplierName?.trim() || null;
    const cleanBuyUnit = buyUnit?.trim() || material.buyUnit || "pack";
    const parsedExpiryDate =
      expiryDate && typeof expiryDate === "string" && expiryDate.trim()
        ? new Date(expiryDate)
        : null;
    if (parsedExpiryDate && Number.isNaN(parsedExpiryDate.getTime())) {
      return NextResponse.json({ error: "Format tanggal expired tidak valid" }, { status: 400 });
    }

    // Database updates in transaction
    const [updatedMaterial, log] = await prisma.$transaction(async (tx) => {
      const updated = await tx.rawMaterial.update({
        where: { id: rawMaterialId },
        data: {
          stock: newStock,
          ...(parsedPurchasePrice !== null ? {
            costPerUnit: newCostPerUnit,
            lastPurchasePrice: parsedPurchasePrice,
          } : {}),
          ...(parsedPackPrice !== null ? {
            lastPackPrice: parsedPackPrice,
            packSize: parsedPackSize,
            buyUnit: cleanBuyUnit,
          } : {}),
          ...(cleanSupplierName ? { supplier: cleanSupplierName } : {}),
        },
      });

      const newLog = await tx.rawMaterialLog.create({
        data: {
          rawMaterialId,
          changeQty: signedQty,
          type,
          purchasePrice: parsedPurchasePrice,
          packQty: parsedPackQty,
          packPrice: parsedPackPrice,
          packSize: parsedPackSize,
          totalCost,
          supplierName: cleanSupplierName,
          prevCostPerUnit: prevCost,
          priceDiff,
          priceDiffPercent,
          notes: notes || (isPackMode ? `Restok ${parsedPackQty} ${cleanBuyUnit} @ ${parsedPackSize} ${material.unit}` : null),
          createdAt: logDate,
        },
      });

      // Track FIFO (non-food) / FEFO (food) stock batch
      if (type === "restock" && signedQty > 0) {
        await recordRestockBatch(tx, {
          rawMaterialId,
          category: material.category,
          name: material.name,
          qty: signedQty,
          unitCost: parsedPurchasePrice ?? material.costPerUnit ?? 0,
          receivedAt: logDate,
          expiryDate: parsedExpiryDate,
          supplierName: cleanSupplierName,
          notes: notes || null,
        });
      } else if (signedQty < 0) {
        await consumeFromBatches(
          tx,
          rawMaterialId,
          material.category,
          Math.abs(signedQty),
          material.name
        );
      }

      // If supplier exists and price provided, record to SupplierPriceHistory
      if (cleanSupplierName && parsedPurchasePrice !== null) {
        const existingSupplier = await tx.supplier.findFirst({
          where: {
            name: { equals: cleanSupplierName, mode: "insensitive" },
          },
        });

        if (existingSupplier) {
          await tx.supplierPriceHistory.create({
            data: {
              supplierId: existingSupplier.id,
              itemName: material.name,
              qty: signedQty,
              unit: material.unit,
              price: parsedPurchasePrice,
              priceDiff: unitPriceDiff,
              date: logDate,
              notes: unitPriceDiff !== null
                ? unitPriceDiff > 0
                  ? `Kenaikan harga (+${formatRupiah(unitPriceDiff)}/${material.unit})`
                  : unitPriceDiff < 0
                  ? `Penurunan harga (${formatRupiah(unitPriceDiff)}/${material.unit})`
                  : "Harga stabil"
                : "Restok bahan",
            },
          });
        }
      }

      // If user enabled automatic cash expense recording (filter strictly to CASH account)
      if (recordCashExpense && totalCost && totalCost > 0) {
        const lastRecord = await tx.cashRecord.findFirst({
          where: { account: "CASH" },
          orderBy: [{ date: "desc" }, { seqNo: "desc" }, { createdAt: "desc" }],
        });
        const prevBalance = lastRecord?.balance || 0;
        const newBalance = prevBalance - totalCost;

        await tx.cashRecord.create({
          data: {
            account: "CASH",
            date: logDate,
            name: `Restok ${material.name} (${signedQty} ${material.unit}${cleanSupplierName ? ` - ${cleanSupplierName}` : ""})`,
            type: "KELUAR",
            category: "BAHAN_BAKU",
            amount: totalCost,
            balance: newBalance,
          },
        });
      }

      return [updated, newLog];
    });

    return NextResponse.json({
      success: true,
      material: updatedMaterial,
      log,
      priceDiff,
      priceDiffPercent,
      newCostPerUnit,
    });
  } catch (error: any) {
    console.error("POST /api/raw-materials/mutate error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
