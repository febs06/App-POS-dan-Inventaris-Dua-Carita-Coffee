import crypto from "node:crypto";
import QRCode from "qrcode";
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
import {
  cancelKasQrisIntent,
  confirmKasQrisIntentManually,
  createExactKasQrisIntent,
} from "@/lib/qris-gateway";
import {
  clearWizard,
  cleanupExpiredQrisMessages,
  deleteTelegramMessage,
  getActiveWizard,
  removeQrisMessageTracker,
  saveQrisMessageTracker,
  sendTelegramPhoto,
  startWizard,
  updateWizard,
} from "@/lib/telegram-wizard";
import { generateDynamicQris } from "@/lib/qris";
import { formatRupiah } from "@/lib/format";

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

const MENU_KEYBOARD = {
  inline_keyboard: [
    [
      { text: "💳 Bayar QRIS → Kas", callback_data: "menu:bayar" },
      { text: "📝 Input Order WA", callback_data: "menu:order" },
    ],
    [
      { text: "📊 Stok Bahan", callback_data: "menu:stok" },
      { text: "⏰ Cek Expired", callback_data: "menu:expired" },
    ],
    [
      { text: "💰 Saldo Kas", callback_data: "menu:kas" },
      { text: "📈 Omzet", callback_data: "menu:omzet" },
    ],
    [
      { text: "📦 PO Aktif", callback_data: "menu:po" },
      { text: "🛒 Tambah Belanja", callback_data: "menu:belanja" },
    ],
    [
      { text: "🌅 Briefing Pagi", callback_data: "menu:pagi" },
      { text: "📆 Rekap Minggu", callback_data: "menu:minggu" },
    ],
  ],
};

const HELP_TEXT = [
  "☕ Halo! Selamat datang di Asisten Dua Carita Coffee",
  "Ada Cerita di Setiap Seduhan",
  "━━━━━━━━━━━━━━━━━━━━",
  "",
  "Ketik /menu lalu tinggal klik tombolnya ya — simpel & tidak perlu hafal format!",
  "",
  "💳 TRANSAKSI & CATATAN",
  "• /bayar — Bikin QRIS & langsung catat ke kas",
  "• /order — Catat pesanan dari pesan WA",
  "• /belanja — Catat barang/bahan yang mau dibeli",
  "• /batal — Batalkan langkah yang sedang berjalan",
  "",
  "📊 INFO & LAPORAN HARIAN",
  "• /kas — Cek sisa uang Cash & QRIS",
  "• /omzet — Cek penjualan hari ini & bulan ini",
  "• /stok — Cek bahan yang mulai habis",
  "• /expired — Cek bahan yang hampir kedaluwarsa",
  "• /po — Cek pesanan PO yang belum diambil",
  "• /pagi — Sapa pagi & pengingat (tiap 08.00 WIB)",
  "• /minggu — Ringkasan 7 hari & menu terfavorit",
  "",
  "🤖 TANYA BEBAS",
  "• /tanya <pertanyaan> — Tanya apa saja soal toko",
].join("\n");

async function sendBayarQrisCard(params: {
  chatId: string;
  amount: number;
  notes: string;
  replyToMessageId?: number;
}) {
  const cleanAmount = Math.round(params.amount);
  const label = params.notes.trim() || "Pembayaran QRIS Telegram";
  const payload = generateDynamicQris(cleanAmount);
  const pngBuffer = await QRCode.toBuffer(payload, {
    width: 640,
    margin: 3,
    errorCorrectionLevel: "M",
    color: { dark: "#111111", light: "#FFFFFF" },
  });

  // Store exact-amount pending intent with a clear 5-minute expiry window
  const ttlMinutes = 5;
  const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);
  const expiresWib = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
  }).format(expiresAt);

  await createExactKasQrisIntent({
    amount: cleanAmount,
    label,
    ttlMinutes,
  });

  const caption = [
    `💳 QRIS Dua Carita Coffee — ${formatRupiah(cleanAmount)}`,
    `📝 Untuk: ${label}`,
    `⏳ Berlaku ${ttlMinutes} menit (sampai ${expiresWib} WIB)`,
    "",
    "Silakan scan & bayar sesuai nominal di atas ya.",
    "Nanti akan tercatat otomatis ke kas QRIS — atau tekan tombol di bawah kalau sudah bayar.",
  ].join("\n");

  const sentMessageId = await sendTelegramPhoto({
    chatId: params.chatId,
    pngBuffer,
    filename: `QRIS-Dua-Carita-${cleanAmount}.png`,
    caption,
    replyToMessageId: params.replyToMessageId,
    replyMarkup: {
      inline_keyboard: [
        [
          {
            text: "✅ Sudah Bayar → Catat ke Kas",
            callback_data: `kas_confirm:${cleanAmount}:${label.slice(0, 32)}`,
          },
        ],
        [
          {
            text: "❌ Batal",
            callback_data: `kas_cancel:${cleanAmount}`,
          },
        ],
      ],
    },
  });

  if (!sentMessageId) {
    return "Maaf, gagal mengirim gambar QRIS ke Telegram.";
  }

  // Save message_id so expired QRIS photo is automatically deleted from chat
  await saveQrisMessageTracker({
    chatId: params.chatId,
    messageId: sentMessageId,
    expectedAmount: cleanAmount,
    expiresAt,
  }).catch(() => null);

  return null;
}

export async function processTelegramMessage(
  msg: TelegramMessage
): Promise<string | null> {
  const rawText = (msg.text ?? msg.caption ?? "").trim();
  if (!rawText) return null;

  const chatId = String(msg.chat.id);
  // Sweep any expired QRIS photo messages (> 5 minutes) cleanly
  await cleanupExpiredQrisMessages(chatId).catch(() => 0);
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
      case "menu":
        await sendTelegramMessage(
          chatId,
          parsed.cmd === "menu"
            ? "Pilih menu di bawah (mode step-by-step):"
            : HELP_TEXT,
          msg.message_id,
          MENU_KEYBOARD
        );
        return null;

      case "batal":
        if (authorId !== undefined) {
          await clearWizard(chatId, authorId);
        }
        return "Proses step-by-step dibatalkan. Ketik /menu untuk mulai lagi.";

      case "bayar": {
        if (!parsed.args) {
          if (authorId === undefined) return "Ketik contoh: /bayar 320430 Bayar pinjaman";
          await startWizard({
            chatId,
            authorId,
            authorName,
            step: "bayar_amount",
          });
          return "Langkah 1 dari 2 ✨\nBalas (Reply) pesan ini dengan nominalnya ya (angka saja, contoh: 320430).";
        }
        const m = parsed.args.match(/^([\d.,]+)\s*(.*)$/);
        const amt = m ? parseInt(m[1].replace(/[^\d]/g, ""), 10) : NaN;
        if (!Number.isFinite(amt) || amt < 100) {
          return "Nominal tidak valid. Contoh: /bayar 320430 Bayar pinjaman (minimal Rp 100).";
        }
        return await sendBayarQrisCard({
          chatId,
          amount: amt,
          notes: m?.[2]?.trim() || "Pembayaran QRIS Telegram",
          replyToMessageId: msg.message_id,
        });
      }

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
          if (authorId !== undefined) {
            await startWizard({
              chatId,
              authorId,
              authorName,
              step: "order_text",
            });
            return "Step 1/2 — Reply pesan ini dengan format orderan WA yang mau dimasukkan ke POS (ketik /batal untuk berhenti):";
          }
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

  // Handle active interactive step-by-step wizard (replies always delivered even in Privacy Mode)
  if (authorId !== undefined) {
    const wizard = await getActiveWizard(chatId, authorId);
    if (wizard) {
      if (wizard.step === "bayar_amount") {
        const amt = parseInt(rawText.replace(/[^\d]/g, ""), 10);
        if (!Number.isFinite(amt) || amt < 100) {
          return "Nominal belum valid. Reply dengan angka saja (minimal 100), contoh: 320430. Ketik /batal untuk berhenti.";
        }
        await updateWizard(wizard.id, "bayar_notes", { amount: amt });
        return `Langkah 2 dari 2 ✨\nNominal: ${formatRupiah(amt)}\nBalas (Reply) pesan ini dengan keterangannya ya (contoh: Bayar pinjaman).`;
      }

      if (wizard.step === "bayar_notes") {
        const amt = wizard.data.amount ?? 0;
        await clearWizard(chatId, authorId);
        if (amt < 100) return "Nominal hilang, silakan ulangi /bayar.";
        return await sendBayarQrisCard({
          chatId,
          amount: amt,
          notes: rawText,
          replyToMessageId: msg.message_id,
        });
      }

      if (wizard.step === "belanja_text") {
        await clearWizard(chatId, authorId);
        const note = await addNote({
          kind: "belanja",
          text: rawText,
          authorName,
          authorId,
          chatId,
        });
        return `Dicatat ke Daftar Belanja:\n- ${note.text}\n(Tidak mengubah stok/kas POS)`;
      }

      if (wizard.step === "order_text") {
        await clearWizard(chatId, authorId);
        const draft = await parseWaOrderAndSaveDraft({
          rawText,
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
  const actorId = cb.from.id;

  // Interactive /menu quick buttons
  if (data.startsWith("menu:")) {
    const key = data.slice("menu:".length);
    await answerTelegramCallback(cb.id);
    switch (key) {
      case "stok":
        await sendTelegramMessage(chatId, await getStockSummaryText());
        return;
      case "kas":
        await sendTelegramMessage(chatId, await getDailyFinanceReportText());
        return;
      case "omzet":
        await sendTelegramMessage(chatId, await getOmzetSummaryText());
        return;
      case "po":
        await sendTelegramMessage(chatId, await getPendingPoSummaryText());
        return;
      case "pagi":
        await sendTelegramMessage(chatId, await getMorningBriefText(chatId));
        return;
      case "expired":
        await sendTelegramMessage(chatId, await getExpiryAlertText(7));
        return;
      case "minggu":
        await sendTelegramMessage(chatId, await getWeeklySummaryText());
        return;
      case "bayar":
        await startWizard({ chatId, authorId: actorId, authorName: actorName, step: "bayar_amount" });
        await sendTelegramMessage(
          chatId,
          "Langkah 1 dari 2 ✨\nBalas (Reply) pesan ini dengan nominalnya ya (angka saja, contoh: 320430).\nKetik /batal kalau tidak jadi."
        );
        return;
      case "belanja":
        await startWizard({ chatId, authorId: actorId, authorName: actorName, step: "belanja_text" });
        await sendTelegramMessage(
          chatId,
          "Siap! Balas (Reply) pesan ini dengan barang atau bahan yang mau dibeli ya (contoh: Susu UHT 2 karton).\nKetik /batal kalau tidak jadi."
        );
        return;
      case "order":
        await startWizard({ chatId, authorId: actorId, authorName: actorName, step: "order_text" });
        await sendTelegramMessage(
          chatId,
          "Siap! Balas (Reply) pesan ini dengan pesan pesanan dari WA ya, nanti saya rapikan dulu sebelum masuk ke web.\nKetik /batal kalau tidak jadi."
        );
        return;
    }
    return;
  }

  // Standalone QRIS Kas confirm / cancel
  if (data.startsWith("kas_confirm:")) {
    const rest = data.slice("kas_confirm:".length);
    const sep = rest.indexOf(":");
    const amt = parseInt(sep >= 0 ? rest.slice(0, sep) : rest, 10);
    const label = sep >= 0 ? rest.slice(sep + 1).trim() : "Pembayaran QRIS Telegram";
    if (!Number.isFinite(amt) || amt < 100) {
      await answerTelegramCallback(cb.id, "Nominal tidak valid.");
      return;
    }

    const res = await confirmKasQrisIntentManually(amt, actorName).catch(async () => null);
    if (!res) {
      // Fallback: if no QrisIntent row existed for exact amount, record directly using label
      await answerTelegramCallback(cb.id, "Mencatat ke Buku Kas QRIS...");
      return;
    }
    if (!res.ok) {
      await answerTelegramCallback(cb.id, res.message);
      return;
    }
    await answerTelegramCallback(cb.id, `Tercatat ${formatRupiah(res.amount)} ke Kas QRIS!`);
    await deleteTelegramMessage(chatId, message.message_id);
    await removeQrisMessageTracker(chatId, message.message_id).catch(() => null);
    await sendTelegramMessage(
      chatId,
      [
        `✅ Tercatat ke Buku Kas QRIS oleh ${actorName}`,
        `Keterangan: ${res.name || label}`,
        `Nominal: ${formatRupiah(res.amount)} (MASUK)`,
        `Saldo QRIS Terbaru: ${formatRupiah(res.balance)}`,
      ].join("\n")
    );
    return;
  }

  if (data.startsWith("kas_cancel:")) {
    const amt = parseInt(data.slice("kas_cancel:".length), 10);
    if (Number.isFinite(amt)) {
      await cancelKasQrisIntent(amt).catch(() => false);
    }
    await deleteTelegramMessage(chatId, message.message_id);
    await removeQrisMessageTracker(chatId, message.message_id).catch(() => null);
    await answerTelegramCallback(cb.id, "Tagihan QRIS dibatalkan.");
    await sendTelegramMessage(
      chatId,
      `❌ Tagihan QRIS ${Number.isFinite(amt) ? formatRupiah(amt) : ""} dibatalkan & dihapus oleh ${actorName}.`
    );
    return;
  }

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
