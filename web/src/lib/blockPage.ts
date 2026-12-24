import { z } from "zod";

const MAX_LOGO_BYTES = 48 * 1024;
const PNG_HEADER = [137, 80, 78, 71, 13, 10, 26, 10];

function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/** Check the envelope before letting a browser decoder allocate image storage. */
function staticPng(bytes: Uint8Array): boolean {
  if (bytes.length > MAX_LOGO_BYTES || !PNG_HEADER.every((value, i) => bytes[i] === value)) return false;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let imageBytes = 0;
  let offset = PNG_HEADER.length;
  while (offset + 12 <= bytes.length) {
    const length = view.getUint32(offset);
    const end = offset + 8 + length;
    if (end + 4 > bytes.length) return false;
    const kind = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8));
    if (crc32(bytes.subarray(offset + 4, end)) !== view.getUint32(end)) return false;
    if (offset === PNG_HEADER.length) {
      if (kind !== "IHDR" || length !== 13) return false;
      const width = view.getUint32(offset + 8);
      const height = view.getUint32(offset + 12);
      if (!width || width > 1024 || !height || height > 512) return false;
    } else if (kind === "IDAT") {
      imageBytes += length;
    } else if (kind === "IEND") {
      return imageBytes > 0 && length === 0 && end + 4 === bytes.length;
    } else if (["IHDR", "acTL", "fcTL", "fdAT"].includes(kind)) return false;
    offset = end + 4;
  }
  return false;
}

function validLogo(encoded: string) {
  if (!encoded) return true;
  if (encoded.length > MAX_LOGO_BYTES * 4 / 3) return false;
  try {
    const binary = atob(encoded);
    return btoa(binary) === encoded && staticPng(Uint8Array.from(binary, c => c.charCodeAt(0)));
  } catch {
    return false;
  }
}

export async function readLogo(file: Blob): Promise<string> {
  if (file.size > MAX_LOGO_BYTES || (file.type && file.type !== "image/png")) throw new Error("Invalid PNG file");
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!staticPng(bytes)) throw new Error("Invalid PNG content");
  if (typeof createImageBitmap === "function") {
    const bitmap = await createImageBitmap(file);
    bitmap.close();
  }
  return btoa(String.fromCharCode(...bytes));
}

function plainText(limit: number, multiline = false) {
  return z.string().refine(value => [...value].length <= limit && [...value].every(character => {
    const code = character.charCodeAt(0);
    return (multiline && code === 10) || (code >= 32 && (code < 127 || code > 159));
  }));
}

const required = (value: string) => value.trim().length > 0;
const color = z.string().regex(/^#[\da-f]{6}$/i);
export const blockPageSchema = z.strictObject({
  organization: plainText(100).refine(required),
  title: plainText(100).refine(required),
  message: plainText(500, true).refine(required),
  contact: plainText(160).optional(),
  footer: plainText(160).optional(),
  primary_color: color,
  secondary_color: color,
  logo_png: z.string().refine(validLogo).optional(),
  show_category: z.boolean(),
});

export type BlockPage = z.infer<typeof blockPageSchema>;

export const neutralPage: BlockPage = {
  organization: "OpenEMS",
  title: "Access blocked",
  message: "Your organization has blocked access to this site.",
  contact: "Contact your IT team if you need access.",
  footer: "OpenEMS",
  primary_color: "#087e72",
  secondary_color: "#13b89b",
  show_category: true,
};

export async function loadRsmPage(): Promise<BlockPage> {
  const response = await fetch(import.meta.env.BASE_URL + "brand/rsm-logo.png");
  if (!response.ok) throw new Error("Logo unavailable");
  return {
    organization: "RSM Brasil",
    title: "Acesso bloqueado",
    message: "Este site foi bloqueado pela política de segurança da sua organização.",
    contact: "Se você acredita que isto é um engano, fale com o time de TI.",
    footer: "RSM Brasil · O poder de ser compreendido",
    primary_color: "#009cde",
    secondary_color: "#3f9c35",
    logo_png: await readLogo(await response.blob()),
    show_category: true,
  };
}
