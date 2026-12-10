/**
 * EMVCo / QRIS Dynamic Payload Generator for Dua Carita Coffee.
 * Converts the static merchant QRIS payload into a dynamic one with a locked IDR amount.
 */

export const DUACARITA_STATIC_QRIS =
  "00020101021126610014COM.GO-JEK.WWW01189360091435105247740210G5105247740303UMI51440014ID.CO.QRIS.WWW0215ID10264889121750303UMI5204581253033605802ID5917Dua Carita Coffee6007BANDUNG61054062562070703A016304B3A7";

interface TlvTag {
  tag: string;
  value: string;
}

/**
 * Computes CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF) as 4 uppercase hex digits.
 */
export function computeCrc16Ccitt(input: string): string {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i++) {
    crc ^= input.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/**
 * Verifies the trailing 6304XXXX CRC-16 checksum of any EMVCo QRIS payload.
 */
export function verifyQrisCrc(payload: string): boolean {
  if (payload.length < 8) return false;
  const crcTagIndex = payload.length - 8;
  if (payload.slice(crcTagIndex, crcTagIndex + 4) !== "6304") return false;
  const bodyWithTag = payload.slice(0, crcTagIndex + 4);
  const expected = payload.slice(crcTagIndex + 4).toUpperCase();
  return computeCrc16Ccitt(bodyWithTag) === expected;
}

function parseTopLevelTlv(payloadWithoutCrc: string): TlvTag[] {
  const tags: TlvTag[] = [];
  let i = 0;
  while (i + 4 <= payloadWithoutCrc.length) {
    const tag = payloadWithoutCrc.slice(i, i + 2);
    const len = parseInt(payloadWithoutCrc.slice(i + 2, i + 4), 10);
    if (isNaN(len) || i + 4 + len > payloadWithoutCrc.length) {
      throw new Error(`Invalid EMVCo TLV at index ${i}`);
    }
    const value = payloadWithoutCrc.slice(i + 4, i + 4 + len);
    tags.push({ tag, value });
    i += 4 + len;
  }
  return tags;
}

function formatTlv(tag: string, value: string): string {
  const len = value.length.toString().padStart(2, "0");
  return `${tag}${len}${value}`;
}

/**
 * Generates a dynamic QRIS string with tag 01=12 and tag 54=<amount>.
 * Falls back to the static QRIS if amount <= 0.
 */
export function generateDynamicQris(
  amount: number,
  staticQris: string = DUACARITA_STATIC_QRIS
): string {
  const cleanAmount = Math.round(amount);
  if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) {
    return staticQris;
  }

  // Strip trailing CRC tag 6304XXXX if present
  const body =
    staticQris.length >= 8 && staticQris.slice(-8, -4) === "6304"
      ? staticQris.slice(0, -8)
      : staticQris;

  const tags = parseTopLevelTlv(body).filter(
    (t) => t.tag !== "54" && t.tag !== "63"
  );

  // Switch Point of Initiation Method (tag 01) from 11 (static) to 12 (dynamic)
  const poiIndex = tags.findIndex((t) => t.tag === "01");
  if (poiIndex >= 0) {
    tags[poiIndex] = { tag: "01", value: "12" };
  }

  // Insert Transaction Amount (tag 54) immediately before Country Code (tag 58)
  const amountTag: TlvTag = { tag: "54", value: String(cleanAmount) };
  const countryIndex = tags.findIndex((t) => t.tag === "58");
  if (countryIndex >= 0) {
    tags.splice(countryIndex, 0, amountTag);
  } else {
    tags.push(amountTag);
  }

  const unsigned = tags.map((t) => formatTlv(t.tag, t.value)).join("") + "6304";
  const crc = computeCrc16Ccitt(unsigned);
  return `${unsigned}${crc}`;
}
