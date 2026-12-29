// Runs daily at 14:00 UTC = 21:00 WIB (Asia/Jakarta, UTC+7)
export const config = {
  schedule: "0 14 * * *",
};

export default async function handler() {
  const siteUrl =
    process.env.URL?.replace(/\/$/, "") || "https://duacaritacoffee.netlify.app";
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();

  if (!secret) {
    console.error("[daily-finance-report] TELEGRAM_WEBHOOK_SECRET not configured");
    return;
  }

  const endpoint = `${siteUrl}/api/telegram/daily-report`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-cron-secret": secret,
    },
    signal: AbortSignal.timeout(20000),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    console.error("[daily-finance-report] Failed:", res.status, body);
    return;
  }

  console.log("[daily-finance-report] Sent successfully");
}
