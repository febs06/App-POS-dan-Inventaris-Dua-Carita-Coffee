import { NextResponse } from "next/server";
import {
  getAllowedChatIds,
  sendTelegramMessage,
  verifyWebhookSecret,
} from "@/lib/telegram-bot";
import { getDailyFinanceReportText } from "@/lib/telegram-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const secretCheck = verifyWebhookSecret(req.headers.get("x-cron-secret"));
  if (!secretCheck.ok) {
    return NextResponse.json(
      { ok: false, error: secretCheck.reason },
      { status: secretCheck.status ?? 401 }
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
