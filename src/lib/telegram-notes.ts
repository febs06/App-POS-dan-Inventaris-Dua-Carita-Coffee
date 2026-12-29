import crypto from "node:crypto";
import { getStore } from "@netlify/blobs";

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

const STORE_NAME = "telegram-bot-notes";
const BLOB_REGION = "ap-southeast-1" as const;

function getNotesStore() {
  return getStore({
    name: STORE_NAME,
    consistency: "strong",
    region: BLOB_REGION,
  });
}

function makeNoteKey(kind: NoteKind, chatId: string, id: string): string {
  return `${kind}/${chatId}/${id}`;
}

export function isValidNoteKind(value: string): value is NoteKind {
  return value === "belanja" || value === "order";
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

  const now = new Date().toISOString();
  const suffix = crypto.randomUUID().slice(0, 8);
  const id = `${Date.now()}-${suffix}`;
  const key = makeNoteKey(input.kind, input.chatId, id);

  const note: BotNote = {
    id,
    key,
    kind: input.kind,
    text: trimmed.slice(0, 500),
    status: "open",
    authorName: input.authorName || "Tim",
    authorId: input.authorId,
    chatId: input.chatId,
    createdAt: now,
  };

  const store = getNotesStore();
  await store.setJSON(key, note);
  return note;
}

export async function listNotes(
  kind: NoteKind,
  chatId: string,
  options?: { includeDone?: boolean }
): Promise<BotNote[]> {
  const store = getNotesStore();
  const prefix = `${kind}/${chatId}/`;
  const { blobs } = await store.list({ prefix });

  const notes: BotNote[] = [];
  for (const blob of blobs) {
    const entry = await store.get(blob.key, { type: "json" });
    if (!entry || typeof entry !== "object") continue;
    const note = entry as BotNote;
    if (!options?.includeDone && note.status === "done") continue;
    notes.push(note);
  }

  notes.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return notes;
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

  const store = getNotesStore();
  const latest = (await store.get(target.key, { type: "json" })) as BotNote | null;
  if (!latest || latest.status === "done") return null;

  const updated: BotNote = {
    ...latest,
    status: "done",
    doneAt: new Date().toISOString(),
    doneBy,
  };

  await store.setJSON(target.key, updated);
  return updated;
}

export async function clearDoneNotes(
  kind: NoteKind,
  chatId: string
): Promise<number> {
  const store = getNotesStore();
  const doneNotes = (await listNotes(kind, chatId, { includeDone: true })).filter(
    (n) => n.status === "done"
  );

  for (const note of doneNotes) {
    await store.delete(note.key);
  }
  return doneNotes.length;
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
