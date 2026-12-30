import { NextResponse } from "next/server";
import {
  isChatAllowed,
  processTelegramCallbackQuery,
  processTelegramMessage,
  sendTelegramMessage,
  verifyWebhookSecret,
  type TelegramUpdate,
} from "@/lib/telegram-bot";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const secretCheck = verifyWebhookSecret(
    req.headers.get("x-telegram-bot-api-secret-token")
  );
  if (!secretCheck.ok) {
    return NextResponse.json(
      { ok: false, error: secretCheck.reason },
      { status: secretCheck.status ?? 401 }
    );
  }

  let update: TelegramUpdate;
  try {
    update = (await req.json()) as TelegramUpdate;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload" },
      { status: 400 }
    );
  }

  if (update.callback_query) {
    const cbChatId = update.callback_query.message
      ? String(update.callback_query.message.chat.id)
      : "";
    if (!cbChatId || !isChatAllowed(cbChatId)) {
      console.warn("[telegram-webhook] Blocked unauthorized callback chat_id:", cbChatId);
      return NextResponse.json({ ok: true, ignored: "unauthorized_callback" });
    }
    try {
      await processTelegramCallbackQuery(update.callback_query);
      return NextResponse.json({ ok: true });
    } catch (error) {
      console.error("[telegram-webhook] Callback error:", error);
      return NextResponse.json({ ok: true, handledError: true });
    }
  }

  const message = update.message;
  if (!message) {
    return NextResponse.json({ ok: true, ignored: "no_message" });
  }

  const chatId = String(message.chat.id);
  if (!isChatAllowed(chatId)) {
    console.warn("[telegram-webhook] Blocked unauthorized chat_id:", chatId);
    // Return 200 so Telegram stops retrying unauthorized chats
    return NextResponse.json({ ok: true, ignored: "unauthorized_chat" });
  }

  try {
    const reply = await processTelegramMessage(message);
    if (reply) {
      await sendTelegramMessage(chatId, reply, message.message_id);
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[telegram-webhook] Error handling update:", error);
    try {
      await sendTelegramMessage(
        chatId,
        "Terjadi kendala saat memproses pesan. Pastikan Netlify Blobs & env var sudah aktif.",
        message.message_id
      );
    } catch {
      // Avoid 500 retry loops if Telegram sendMessage also fails
    }
    return NextResponse.json({ ok: true, handledError: true });
  }
}
