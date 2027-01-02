import crypto from "node:crypto";
import {
  addNote,
  clearDoneNotes,
  completeNoteByIndex,
  formatNotesList,
  listNotes,
} from "@/lib/telegram-notes";
import {
  getDailyFinanceReportText,
  getExpiryAlertText,
  getMorningBriefText,
  getOmzetSummaryText,
  getPendingPoSummaryText,
  getPosContextForAi,
  getStockSummaryText,
  getWeeklySummaryText,
} from "@/lib/telegram-data";
import { askGeminiAssistant } from "@/lib/telegram-gemini";
import {
  cancelOrderDraft,
  formatDraftPreview,
  parseWaOrderAndSaveDraft,
  submitOrderDraft,
} from "@/lib/telegram-order-draft";

export interface TelegramUser {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
}

export interface TelegramMessage {
  message_id: number;
  text?: string;
  caption?: string;
  from?: TelegramUser;
  chat: {
    id: number;
    type: "private" | "group" | "supergroup" | "channel";
    title?: string;
  };
}

export interface TelegramCallbackQuery {
  id: string;
  from: TelegramUser;
  data?: string;
  message?: TelegramMessage;
}

export interface TelegramUpdate {
  update_id: number;
  message?: TelegramMessage;
  edited_message?: TelegramMessage;
  callback_query?: TelegramCallbackQuery;
}

export function verifyWebhookSecret(headerSecret: string | null): {
  ok: boolean;
  status?: number;
  reason?: string;
} {
  const expected = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
  if (!expected) {
    return {
      ok: false,
      status: 503,
      reason: "TELEGRAM_WEBHOOK_SECRET not configured",
    };
  }

  if (!headerSecret) {
    return { ok: false, status: 401, reason: "Missing webhook secret header" };
  }

  const a = Buffer.from(headerSecret);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, status: 401, reason: "Invalid webhook secret" };
  }

  return { ok: true };
}

export function getAllowedChatIds(): Set<string> {
  const raw = process.env.TELEGRAM_ALLOWED_CHAT_IDS ?? "";
  return new Set(
    raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
  );
}

export function isChatAllowed(chatId: string): boolean {
  const allowed = getAllowedChatIds();
  if (allowed.size === 0) return false;
  return allowed.has(chatId);
}

function getAuthorName(user?: TelegramUser): string {
  if (!user) return "Tim";
  const full = [user.first_name, user.last_name].filter(Boolean).join(" ").trim();
  return full || user.username || "Tim";
}

function parseCommand(text: string): { cmd: string; args: string; botMention?: string } | null {
  const match = text.trim().match(/^\/([a-zA-Z0-9_]+)(?:@([a-zA-Z0-9_]+))?(?:\s+([\s\S]*))?$/);
  if (!match) return null;
  return {
    cmd: match[1].toLowerCase(),
    botMention: match[2]?.toLowerCase(),
    args: (match[3] ?? "").trim(),
  };
}

function stripBotMention(text: string, botUsername?: string): { mentioned: boolean; body: string } {
  if (!botUsername) {
    return { mentioned: false, body: text };
  }

  const escaped = botUsername.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`@${escaped}\\b`, "i");
  if (!regex.test(text)) {
    return { mentioned: false, body: text };
  }
  return {
    mentioned: true,
    body: text.replace(new RegExp(`@${escaped}\\b`, "gi"), "").trim(),
  };
}

export async function sendTelegramMessage(
  chatId: string,
  text: string,
  replyToMessageId?: number,
  replyMarkup?: {
    inline_keyboard: Array<Array<{ text: string; callback_data: string }>>;
  }
): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) {
    console.error("[telegram-bot] TELEGRAM_BOT_TOKEN not configured");
    return false;
  }

  const safeText = text.length > 4000 ? `${text.slice(0, 3980)}\n...(dipotong)` : text;
  const endpoint = `https://api.telegram.org/bot${token}/sendMessage`;

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify({
        chat_id: chatId,
        text: safeText,
        reply_to_message_id: replyToMessageId,
        disable_web_page_preview: true,
        ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
      }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      console.error("[telegram-bot] sendMessage failed:", res.status, body);
      return false;
    }
    return true;
  } catch (error) {
    console.error("[telegram-bot] sendMessage error:", error);
    return false;
  }
}

export async function answerTelegramCallback(
  callbackQueryId: string,
  text?: string
): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) return;
  try {
    await fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        callback_query_id: callbackQueryId,
        text: text ? text.slice(0, 180) : undefined,
      }),
    });
  } catch (error) {
    console.error("[telegram-bot] answerCallbackQuery error:", error);
  }
}

export async function editTelegramMessageText(
  chatId: string,
  messageId: number,
  text: string
): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) return;
  try {
    await fetch(`https://api.telegram.org/bot${token}/editMessageText`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify({
        chat_id: chatId,
        message_id: messageId,
        text: text.length > 4000 ? `${text.slice(0, 3980)}\n...(dipotong)` : text,
        disable_web_page_preview: true,
      }),
    });
  } catch (error) {
    console.error("[telegram-bot] editMessageText error:", error);
  }
}

const HELP_TEXT = [
  "Asisten Dua Carita Coffee",
  "",
  "Data POS (Read-Only):",
  "/stok - Cek bahan baku menipis & estimasi nilai stok",
  "/kas - Saldo Cash & QRIS + ringkasan hari ini (WIB)",
  "/omzet - Ringkasan omzet hari ini & bulan ini (WIB)",
  "/po - Daftar Pre-Order yang belum diambil",
  "/pagi - Briefing pagi (stok menipis, PO aktif, daftar belanja, expired FEFO)",
  "/expired - Cek batch bahan makanan/minuman yang akan kedaluwarsa (<= 7 hr)",
  "/minggu - Rekap omzet & Top 3 menu 7 hari terakhir",
  "",
  "Catatan Tim (Terpisah dari DB Keuangan):",
  "/belanja - Lihat daftar belanja / bahan",
  "/belanja tambah <item> - Tambah item belanja",
  "/belanja selesai <no> - Tandai item selesai",
  "/belanja bersihkan - Hapus item yang sudah selesai",
  "",
  "/catatan_order - Lihat catatan orderan sementara",
  "/catat_order <teks> - Tambah catatan orderan sementara",
  "/catatan_order selesai <no> - Tandai catatan selesai",
  "/catatan_order bersihkan - Hapus catatan yang selesai",
  "",
  "Input Order PO dari Format WA (dengan tombol konfirmasi):",
  "/order <teks format WA> - Parse orderan & kirim preview",
  "",
  "Chat AI:",
  "/tanya <pertanyaan> - Tanya AI Gemini (atau /ai)",
  "Mention @DuaCaritaCoffeeBot <pertanyaan atau instruksi catat>",
].join("\n");

export async function processTelegramMessage(
  msg: TelegramMessage
): Promise<string | null> {
  const rawText = (msg.text ?? msg.caption ?? "").trim();
  if (!rawText) return null;

  const chatId = String(msg.chat.id);
  const authorName = getAuthorName(msg.from);
  const authorId = msg.from?.id;
  const botUsername = process.env.TELEGRAM_BOT_USERNAME?.trim().replace(/^@/, "").toLowerCase();

  const parsed = parseCommand(rawText);
  if (parsed) {
    if (parsed.botMention && (!botUsername || parsed.botMention !== botUsername)) {
      return null;
    }

    switch (parsed.cmd) {
      case "start":
      case "help":
        return HELP_TEXT;

      case "stok":
        return await getStockSummaryText();

      case "kas":
      case "laporan":
        return await getDailyFinanceReportText();

      case "omzet":
        return await getOmzetSummaryText();

      case "po":
        return await getPendingPoSummaryText();

      case "pagi":
        return await getMorningBriefText(chatId);

      case "expired":
        return await getExpiryAlertText(7);

      case "minggu":
        return await getWeeklySummaryText();

      case "order":
      case "input_order": {
        if (!parsed.args) {
          return [
            "Format: /order <tempel orderan WA>",
            "Contoh:",
            "/order QRIS/9 Desember 2026/A Goalib/Rp30.000",
            "250 ML",
            "- Aren 1",
            "- Signature 1",
          ].join("\n");
        }
        const draft = await parseWaOrderAndSaveDraft({
          rawText: parsed.args,
          chatId,
          authorName,
          authorId,
        });
        const preview = formatDraftPreview(draft);
        const canSubmit = draft.items.length > 0 && draft.unmatchedItems.length === 0;
        await sendTelegramMessage(
          chatId,
          preview,
          msg.message_id,
          canSubmit
            ? {
                inline_keyboard: [
                  [
                    { text: "✅ Input ke POS", callback_data: `order_confirm:${draft.id}` },
                    { text: "❌ Batal", callback_data: `order_cancel:${draft.id}` },
                  ],
                ],
              }
            : undefined
        );
        return null;
      }

      case "tanya":
      case "ai": {
        if (!parsed.args) {
          return "Format: /tanya <pertanyaan>\nContoh: /tanya apa saja bahan yang menipis?";
        }
        return await handleAiMessage({
          promptText: parsed.args,
          authorName,
          authorId,
          chatId,
        });
      }

      case "belanja": {
        if (!parsed.args || parsed.args.toLowerCase() === "lihat") {
          const notes = await listNotes("belanja", chatId);
          return formatNotesList("belanja", notes);
        }

        const addMatch = parsed.args.match(/^tambah\s+([\s\S]+)$/i);
        if (addMatch) {
          const note = await addNote({
            kind: "belanja",
            text: addMatch[1],
            authorName,
            authorId,
            chatId,
          });
          return `Dicatat ke Daftar Belanja:\n- ${note.text}\n(Tidak mengubah stok/kas POS)`;
        }

        const doneMatch = parsed.args.match(/^selesai\s+(\d+)$/i);
        if (doneMatch) {
          const updated = await completeNoteByIndex(
            "belanja",
            chatId,
            Number(doneMatch[1]),
            authorName
          );
          if (!updated) {
            return `Nomor #${doneMatch[1]} tidak ditemukan di daftar belanja aktif.`;
          }
          return `Selesai: ${updated.text} (ditandai oleh ${authorName})`;
        }

        if (/^bersihkan$/i.test(parsed.args)) {
          const count = await clearDoneNotes("belanja", chatId);
          return `${count} item belanja yang selesai telah dibersihkan.`;
        }

        return "Format /belanja:\n/belanja\n/belanja tambah <item>\n/belanja selesai <no>\n/belanja bersihkan";
      }

      case "catat_order": {
        if (!parsed.args) {
          return "Format: /catat_order <nama & detail pesanan>\nContoh: /catat_order Budi - 2 Aren Latte 250ml pickup Sabtu";
        }
        const note = await addNote({
          kind: "order",
          text: parsed.args,
          authorName,
          authorId,
          chatId,
        });
        return `Dicatat ke Catatan Orderan Sementara:\n- ${note.text}\n(Belum masuk POS / tidak mengubah omzet & stok)`;
      }

      case "catatan_order": {
        if (!parsed.args || parsed.args.toLowerCase() === "lihat") {
          const notes = await listNotes("order", chatId);
          return formatNotesList("order", notes);
        }

        const addMatch = parsed.args.match(/^tambah\s+([\s\S]+)$/i);
        if (addMatch) {
          const note = await addNote({
            kind: "order",
            text: addMatch[1],
            authorName,
            authorId,
            chatId,
          });
          return `Dicatat ke Catatan Orderan Sementara:\n- ${note.text}\n(Belum masuk POS / tidak mengubah omzet & stok)`;
        }

        const doneMatch = parsed.args.match(/^selesai\s+(\d+)$/i);
        if (doneMatch) {
          const updated = await completeNoteByIndex(
            "order",
            chatId,
            Number(doneMatch[1]),
            authorName
          );
          if (!updated) {
            return `Nomor #${doneMatch[1]} tidak ditemukan di catatan orderan aktif.`;
          }
          return `Catatan order selesai: ${updated.text} (ditandai oleh ${authorName})`;
        }

        if (/^bersihkan$/i.test(parsed.args)) {
          const count = await clearDoneNotes("order", chatId);
          return `${count} catatan order selesai telah dibersihkan.`;
        }

        const notes = await listNotes("order", chatId);
        return formatNotesList("order", notes);
      }

      default:
        return "Perintah tidak dikenal. Ketik /help untuk melihat daftar perintah.";
    }
  }

  // Non-command message: only trigger AI if private chat or bot is mentioned
  const isPrivate = msg.chat.type === "private";
  const { mentioned, body } = stripBotMention(rawText, botUsername);
  if (!isPrivate && !mentioned) {
    return null;
  }

  const promptText = body.trim();
  if (!promptText) {
    return "Halo! Ada yang bisa dibantu? Ketik /help untuk daftar perintah.";
  }

  return await handleAiMessage({
    promptText,
    authorName,
    authorId,
    chatId,
  });
}

async function handleAiMessage(params: {
  promptText: string;
  authorName: string;
  authorId?: number;
  chatId: string;
}): Promise<string> {
  const { promptText, authorName, authorId, chatId } = params;
  const [posContext, belanjaList, orderList] = await Promise.all([
    getPosContextForAi(),
    listNotes("belanja", chatId),
    listNotes("order", chatId),
  ]);

  const decision = await askGeminiAssistant({
    userMessage: promptText,
    authorName,
    posContext,
    openBelanja: formatNotesList("belanja", belanjaList),
    openOrders: formatNotesList("order", orderList),
  });

  if (decision.action === "add_belanja") {
    if (!decision.noteText) {
      return "Gagal menyimpan ke Daftar Belanja karena isi catatan kosong. Coba: /belanja tambah <item>";
    }
    const note = await addNote({
      kind: "belanja",
      text: decision.noteText,
      authorName,
      authorId,
      chatId,
    });
    return `${decision.reply}\n\n[Tersimpan di Daftar Belanja: ${note.text}]`;
  }

  if (decision.action === "add_order") {
    if (!decision.noteText) {
      return "Gagal menyimpan ke Catatan Orderan karena detail kosong. Coba: /catat_order <detail>";
    }
    const note = await addNote({
      kind: "order",
      text: decision.noteText,
      authorName,
      authorId,
      chatId,
    });
    return `${decision.reply}\n\n[Tersimpan di Catatan Orderan Sementara: ${note.text}]`;
  }

  return decision.reply;
}

export async function processTelegramCallbackQuery(
  cb: TelegramCallbackQuery
): Promise<void> {
  const message = cb.message;
  if (!message) {
    await answerTelegramCallback(cb.id, "Pesan tidak ditemukan.");
    return;
  }

  const chatId = String(message.chat.id);
  const data = (cb.data ?? "").trim();
  const actorName = getAuthorName(cb.from);

  if (data.startsWith("order_confirm:")) {
    const draftId = data.slice("order_confirm:".length).trim();
    const res = await submitOrderDraft(chatId, draftId, actorName);
    if (!res.ok) {
      await answerTelegramCallback(cb.id, res.message);
      if (!res.alreadySubmitted) {
        await editTelegramMessageText(chatId, message.message_id, `⚠️ ${res.message}`);
      }
      return;
    }

    const d = res.draft;
    const payNote =
      d.paymentMethod === "split"
        ? "Belum bayar (lengkapi pembayaran campuran QRIS & CASH manual di web)."
        : d.paymentMethod === "unpaid"
        ? "Belum bayar (pending)."
        : `Lunas (${d.paymentMethod.toUpperCase()}).`;

    await answerTelegramCallback(cb.id, `Order ${d.orderNumber} berhasil masuk POS!`);
    await editTelegramMessageText(
      chatId,
      message.message_id,
      [
        `✅ Order berhasil diinput ke POS oleh ${actorName}`,
        `No. Order: ${d.orderNumber}`,
        `Customer: ${d.customerName}`,
        `Total: Rp ${d.serverTotal.toLocaleString("id-ID")}`,
        `Pembayaran: ${payNote}`,
        "",
        "Cek / kelola di halaman /po website.",
      ].join("\n")
    );
    return;
  }

  if (data.startsWith("order_cancel:")) {
    const draftId = data.slice("order_cancel:".length).trim();
    const updated = await cancelOrderDraft(chatId, draftId, actorName);
    if (!updated) {
      await answerTelegramCallback(cb.id, "Draft tidak ditemukan.");
      return;
    }
    if (updated.status === "submitted") {
      await answerTelegramCallback(
        cb.id,
        `Draft sudah masuk POS sebagai ${updated.orderNumber ?? "order"}.`
      );
      return;
    }
    await answerTelegramCallback(cb.id, "Draft order dibatalkan.");
    await editTelegramMessageText(
      chatId,
      message.message_id,
      `❌ Draft order (${updated.customerName}) dibatalkan oleh ${actorName}. Tidak ada data yang masuk ke POS.`
    );
    return;
  }

  await answerTelegramCallback(cb.id);
}
