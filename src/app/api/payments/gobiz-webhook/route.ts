import { NextResponse } from "next/server";
import {
  processIncomingGobizNotification,
  verifyGatewaySecret,
} from "@/lib/qris-gateway";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const auth = verifyGatewaySecret(req.headers.get("x-qris-secret"));
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.reason },
      { status: auth.status ?? 401 }
    );
  }

  const contentType = req.headers.get("content-type") ?? "";
  let rawText = "";
  let explicitAmount: number | null = null;

  try {
    if (contentType.includes("application/json")) {
      const body = (await req.json()) as {
        text?: string;
        title?: string;
        message?: string;
        amount?: number;
      };
      rawText = [body.title, body.text, body.message]
        .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
        .join(" ")
        .trim();
      if (typeof body.amount === "number" && Number.isFinite(body.amount)) {
        explicitAmount = body.amount;
      }
    } else {
      rawText = (await req.text()).trim();
    }
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request body" },
      { status: 400 }
    );
  }

  if (!rawText && !explicitAmount) {
    return NextResponse.json(
      { ok: false, error: "Empty notification payload" },
      { status: 400 }
    );
  }

  try {
    const result = await processIncomingGobizNotification({
      rawText,
      explicitAmount,
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    console.error("[gobiz-webhook] Error:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to process GoBiz notification" },
      { status: 500 }
    );
  }
}
