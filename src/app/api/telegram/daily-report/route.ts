import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  getAllowedChatIds,
  sendTelegramMessage,
  verifyWebhookSecret,
} from "@/lib/telegram-bot";
import { getDailyFinanceReportText } from "@/lib/telegram-data";
import { cleanupExpiredQrisMessages } from "@/lib/telegram-wizard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isAuthorizedCron(req: Request): { ok: boolean; status?: number; reason?: string } {
  const authHeader = req.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (cronSecret && authHeader?.startsWith("Bearer ")) {
    const provided = authHeader.slice("Bearer ".length).trim();
    const a = Buffer.from(provided);
    const b = Buffer.from(cronSecret);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return { ok: true };
    }
    return { ok: false, status: 401, reason: "Invalid CRON_SECRET" };
  }

  return verifyWebhookSecret(req.headers.get("x-cron-secret"));
}

async function runDailyReport(req: Request) {
  const auth = isAuthorizedCron(req);
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.reason },
      { status: auth.status ?? 401 }
    );
  }

  const chatIds = Array.from(getAllowedChatIds());
  if (chatIds.length === 0) {
    return NextResponse.json(
      { ok: false, error: "TELEGRAM_ALLOWED_CHAT_IDS not configured" },
      { status: 503 }
    );
  }

  try {
    await cleanupExpiredQrisMessages().catch(() => 0);
    const reportText = await getDailyFinanceReportText();
    const results = await Promise.all(
      chatIds.map(async (chatId) => ({
        chatId,
        sent: await sendTelegramMessage(chatId, reportText),
      }))
    );

    const allSent = results.every((r) => r.sent);
    return NextResponse.json({ ok: allSent, results }, { status: allSent ? 200 : 502 });
  } catch (error) {
    console.error("[telegram-daily-report] Error:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to send daily finance report" },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  return runDailyReport(req);
}

export async function POST(req: Request) {
  return runDailyReport(req);
}
