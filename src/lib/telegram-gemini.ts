export interface AiDecision {
  action: "reply" | "add_belanja" | "add_order";
  reply: string;
  noteText?: string;
}

const DEFAULT_MODEL = "gemini-2.5-flash";

function safeParseDecision(rawText: string): AiDecision {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    const parsed = JSON.parse(cleaned) as Partial<AiDecision>;
    if (
      (parsed.action === "reply" ||
        parsed.action === "add_belanja" ||
        parsed.action === "add_order") &&
      typeof parsed.reply === "string"
    ) {
      return {
        action: parsed.action,
        reply: parsed.reply.trim(),
        noteText: typeof parsed.noteText === "string" ? parsed.noteText.trim() : undefined,
      };
    }
  } catch {
    // Fallback to plain text reply
  }

  return {
    action: "reply",
    reply:
      cleaned && !cleaned.startsWith("{")
        ? cleaned
        : "Maaf, respons AI terpotong atau belum valid. Silakan ulangi pertanyaan atau pakai command /stok, /omzet, /po.",
  };
}

export async function askGeminiAssistant(params: {
  userMessage: string;
  authorName: string;
  posContext: string;
  openBelanja: string;
  openOrders: string;
}): Promise<AiDecision> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      action: "reply",
      reply:
        "GEMINI_API_KEY belum diatur di server. Gunakan perintah langsung seperti /stok, /omzet, /po, /belanja, atau /catat_order.",
    };
  }

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const systemPrompt = [
    "Kamu adalah asisten internal Telegram untuk tim kedai kopi Dua Carita Coffee.",
    "Jawab singkat, jelas, dan praktis dalam Bahasa Indonesia.",
    "Batasan keamanan WAJIB:",
    "- Data POS (omzet, stok, PO) bersifat READ-ONLY. Jangan pernah mengklaim kamu sudah mengubah transaksi, stok POS, atau kas.",
    "- Jika user meminta mencatat barang/bahan yang mau dibeli, pilih action=\"add_belanja\" dan isi noteText.",
    "- Jika user meminta mencatat orderan sementara / titipan order dari chat, pilih action=\"add_order\" dan isi noteText (ingatkan bahwa itu catatan sementara, belum masuk POS).",
    "- Selain itu, pilih action=\"reply\" dan jawab berdasarkan konteks data di bawah.",
    "Kembalikan JSON valid SAJA dengan format:",
    '{"action":"reply"|"add_belanja"|"add_order","reply":"...","noteText":"opsional"}',
  ].join("\n");

  const userPrompt = [
    `Pengirim: ${params.authorName}`,
    `Pesan: ${params.userMessage}`,
    "",
    "=== KONTEKS DATA POS (READ-ONLY) ===",
    params.posContext,
    "",
    "=== CATATAN TIM SAAT INI ===",
    params.openBelanja,
    "",
    params.openOrders,
  ].join("\n");

  let res: Response;
  try {
    res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: userPrompt }],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 1024,
          thinkingConfig: { thinkingBudget: 0 },
          responseMimeType: "application/json",
        },
      }),
    });
  } catch (error) {
    console.error("[telegram-gemini] Gemini fetch failed:", error);
    return {
      action: "reply",
      reply:
        "Koneksi ke Gemini AI timeout atau gagal. Silakan coba lagi atau pakai /stok, /omzet, /po, /belanja, /catat_order.",
    };
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    console.error("[telegram-gemini] Gemini API error:", res.status, errText);
    return {
      action: "reply",
      reply:
        "Gagal menghubungi Gemini AI saat ini. Silakan coba lagi atau gunakan command /stok, /omzet, /po, /belanja, /catat_order.",
    };
  }

  const json = (await res.json()) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{ text?: string }>;
      };
    }>;
  };

  const text =
    json.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? "")
      .join("")
      .trim() ?? "";

  return safeParseDecision(text);
}
