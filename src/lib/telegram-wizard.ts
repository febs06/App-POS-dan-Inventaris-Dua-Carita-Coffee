import { prisma } from "@/lib/prisma";

export type WizardStep =
  | "bayar_amount"
  | "bayar_notes"
  | "belanja_text"
  | "order_text";

export interface ActiveWizard {
  id: string;
  chatId: string;
  authorId: string;
  step: WizardStep;
  data: {
    amount?: number;
    notes?: string;
  };
}

export async function startWizard(input: {
  chatId: string;
  authorId: number;
  authorName: string;
  step: WizardStep;
  data?: ActiveWizard["data"];
}): Promise<ActiveWizard> {
  const aid = String(input.authorId);
  // Clear any existing wizard for this user in this chat
  await prisma.botRecord.deleteMany({
    where: { kind: "wizard", chatId: input.chatId, authorId: aid },
  });

  const row = await prisma.botRecord.create({
    data: {
      kind: "wizard",
      chatId: input.chatId,
      authorId: aid,
      authorName: input.authorName || "Tim",
      text: input.step,
      status: "open",
      payload: (input.data ?? {}) as any,
    },
  });

  return {
    id: row.id,
    chatId: row.chatId,
    authorId: aid,
    step: input.step,
    data: (row.payload as ActiveWizard["data"]) ?? {},
  };
}

export async function getActiveWizard(
  chatId: string,
  authorId: number
): Promise<ActiveWizard | null> {
  const row = await prisma.botRecord.findFirst({
    where: {
      kind: "wizard",
      chatId,
      authorId: String(authorId),
      status: "open",
    },
    orderBy: { createdAt: "desc" },
  });
  if (!row) return null;

  return {
    id: row.id,
    chatId: row.chatId,
    authorId: row.authorId ?? String(authorId),
    step: row.text as WizardStep,
    data: (row.payload as ActiveWizard["data"]) ?? {},
  };
}

export async function updateWizard(
  id: string,
  step: WizardStep,
  data: ActiveWizard["data"]
): Promise<void> {
  await prisma.botRecord.update({
    where: { id },
    data: { text: step, payload: data as any },
  });
}

export async function clearWizard(chatId: string, authorId: number): Promise<void> {
  await prisma.botRecord.deleteMany({
    where: { kind: "wizard", chatId, authorId: String(authorId) },
  });
}

export async function sendTelegramPhoto(params: {
  chatId: string;
  pngBuffer: Buffer;
  filename: string;
  caption?: string;
  replyToMessageId?: number;
  replyMarkup?: {
    inline_keyboard: Array<Array<{ text: string; callback_data: string }>>;
  };
}): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) {
    console.error("[telegram-wizard] TELEGRAM_BOT_TOKEN not configured");
    return false;
  }

  const form = new FormData();
  form.append("chat_id", params.chatId);
  form.append(
    "photo",
    new Blob([new Uint8Array(params.pngBuffer)], { type: "image/png" }),
    params.filename
  );
  if (params.caption) form.append("caption", params.caption.slice(0, 1000));
  if (params.replyToMessageId) {
    form.append("reply_to_message_id", String(params.replyToMessageId));
  }
  if (params.replyMarkup) {
    form.append("reply_markup", JSON.stringify(params.replyMarkup));
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) {
      console.error("[telegram-wizard] sendPhoto failed:", res.status, await res.text().catch(() => ""));
      return false;
    }
    return true;
  } catch (error) {
    console.error("[telegram-wizard] sendPhoto error:", error);
    return false;
  }
}
