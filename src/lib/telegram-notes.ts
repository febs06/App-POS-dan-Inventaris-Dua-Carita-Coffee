import { prisma } from "@/lib/prisma";

export type NoteKind = "belanja" | "order";

export interface BotNote {
  id: string;
  key: string;
  kind: NoteKind;
  text: string;
  status: "open" | "done";
  authorName: string;
  authorId?: number;
  chatId: string;
  createdAt: string;
  doneAt?: string;
  doneBy?: string;
}

export function isValidNoteKind(value: string): value is NoteKind {
  return value === "belanja" || value === "order";
}

function toBotNote(row: {
  id: string;
  kind: string;
  chatId: string;
  text: string;
  status: string;
  authorName: string;
  authorId: string | null;
  doneBy: string | null;
  doneAt: Date | null;
  createdAt: Date;
}): BotNote {
  return {
    id: row.id,
    key: row.id,
    kind: row.kind === "order" ? "order" : "belanja",
    text: row.text,
    status: row.status === "done" ? "done" : "open",
    authorName: row.authorName,
    authorId: row.authorId ? Number(row.authorId) : undefined,
    chatId: row.chatId,
    createdAt: row.createdAt.toISOString(),
    doneAt: row.doneAt ? row.doneAt.toISOString() : undefined,
    doneBy: row.doneBy ?? undefined,
  };
}

export async function addNote(input: {
  kind: NoteKind;
  text: string;
  authorName: string;
  chatId: string;
  authorId?: number;
}): Promise<BotNote> {
  const trimmed = input.text.trim();
  if (!trimmed) {
    throw new Error("Teks catatan tidak boleh kosong.");
  }

  const row = await prisma.botRecord.create({
    data: {
      kind: input.kind,
      chatId: input.chatId,
      text: trimmed.slice(0, 500),
      status: "open",
      authorName: input.authorName || "Tim",
      authorId: input.authorId !== undefined ? String(input.authorId) : null,
    },
  });

  return toBotNote(row);
}

export async function listNotes(
  kind: NoteKind,
  chatId: string,
  options?: { includeDone?: boolean }
): Promise<BotNote[]> {
  const rows = await prisma.botRecord.findMany({
    where: {
      kind,
      chatId,
      ...(options?.includeDone ? {} : { status: "open" }),
    },
    orderBy: { createdAt: "asc" },
  });

  return rows.map(toBotNote);
}

export async function completeNoteByIndex(
  kind: NoteKind,
  chatId: string,
  index1Based: number,
  doneBy: string
): Promise<BotNote | null> {
  if (!Number.isInteger(index1Based) || index1Based < 1) {
    return null;
  }

  const openNotes = await listNotes(kind, chatId, { includeDone: false });
  const target = openNotes[index1Based - 1];
  if (!target) return null;

  const locked = await prisma.botRecord.updateMany({
    where: { id: target.id, status: "open" },
    data: {
      status: "done",
      doneAt: new Date(),
      doneBy,
    },
  });
  if (locked.count === 0) return null;

  const updated = await prisma.botRecord.findUnique({ where: { id: target.id } });
  return updated ? toBotNote(updated) : null;
}

export async function clearDoneNotes(
  kind: NoteKind,
  chatId: string
): Promise<number> {
  const res = await prisma.botRecord.deleteMany({
    where: {
      kind,
      chatId,
      status: "done",
    },
  });
  return res.count;
}

export function formatNotesList(kind: NoteKind, notes: BotNote[]): string {
  const title =
    kind === "belanja"
      ? "Daftar Belanja / Bahan"
      : "Catatan Orderan Sementara";

  if (notes.length === 0) {
    const hint =
      kind === "belanja"
        ? "Tambah dengan: /belanja tambah susu UHT 2 karton"
        : "Tambah dengan: /catat_order Budi - 2 Aren Latte 250ml";
    return `${title}\n\nBelum ada catatan aktif.\n${hint}`;
  }

  const lines = notes.map((note, idx) => {
    const dateLabel = new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(note.createdAt));

    const statusIcon = note.status === "done" ? "[x]" : "[ ]";
    return `${idx + 1}. ${statusIcon} ${note.text}\n   (${note.authorName} • ${dateLabel})`;
  });

  const footer =
    kind === "belanja"
      ? "\nTandai selesai: /belanja selesai <no>\nBersihkan selesai: /belanja bersihkan"
      : "\nTandai selesai: /catatan_order selesai <no>\nBersihkan selesai: /catatan_order bersihkan";

  return `${title} (${notes.length} aktif)\n\n${lines.join("\n")}\n${footer}`;
}
