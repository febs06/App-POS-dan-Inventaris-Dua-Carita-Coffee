import { NextResponse } from "next/server";
import { getQrisIntentStatus } from "@/lib/qris-gateway";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const amount = Number(searchParams.get("expectedAmount"));
  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json(
      { ok: false, error: "expectedAmount wajib angka > 0" },
      { status: 400 }
    );
  }

  try {
    const match = await getQrisIntentStatus(amount);
    if (!match) {
      return NextResponse.json({ ok: true, status: "not_found" });
    }
    return NextResponse.json({
      ok: true,
      status: match.status,
      expectedAmount: match.expectedAmount,
      uniqueCode: match.uniqueCode,
      orderNumber: match.orderNumber,
      paidAt: match.paidAt,
      expiresAt: match.expiresAt,
    });
  } catch (error) {
    console.error("[qris-status] Error:", error);
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Failed to check QRIS status",
      },
      { status: 500 }
    );
  }
}
