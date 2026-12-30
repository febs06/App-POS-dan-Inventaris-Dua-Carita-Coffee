import { NextResponse } from "next/server";
import { createPendingQrisIntent, verifyGatewaySecret } from "@/lib/qris-gateway";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  // Allow either valid gateway secret or same-origin authenticated cashier cookie later
  const secretHeader = req.headers.get("x-qris-secret");
  const auth = verifyGatewaySecret(secretHeader);
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.reason },
      { status: auth.status ?? 401 }
    );
  }

  try {
    const body = (await req.json()) as {
      baseAmount?: number;
      orderId?: string;
      orderNumber?: string;
      ttlMinutes?: number;
    };

    const baseAmount = Number(body.baseAmount);
    if (!Number.isFinite(baseAmount) || baseAmount <= 0) {
      return NextResponse.json(
        { ok: false, error: "baseAmount wajib angka > 0" },
        { status: 400 }
      );
    }

    const { match, qrisPayload } = await createPendingQrisIntent({
      baseAmount,
      orderId: body.orderId ?? null,
      orderNumber: body.orderNumber ?? null,
      ttlMinutes: body.ttlMinutes,
    });

    return NextResponse.json({ ok: true, match, qrisPayload });
  } catch (error) {
    console.error("[qris-intent] Error:", error);
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Gagal membuat intent QRIS",
      },
      { status: 500 }
    );
  }
}
