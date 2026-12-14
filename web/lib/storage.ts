import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, normalize } from "node:path";
import { randomBytes } from "node:crypto";
import sharp from "sharp";

/**
 * File storage for uploaded images. "local" writes to ./storage (development).
 * "supabase" uses Supabase Storage (set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, STORAGE_BUCKET).
 * Files are always served through /media so gallery consent is checked on every request.
 */
const driver = () => process.env.STORAGE_DRIVER ?? "local";
const root = () => join(process.cwd(), "storage");
const bucket = () => process.env.STORAGE_BUCKET ?? "media";

function safe(path: string) {
  const p = normalize(path).replace(/^(\.\.(\/|\\|$))+/, "");
  if (p.startsWith("/") || p.includes("..")) throw new Error("Bad path");
  return p;
}

async function put(path: string, data: Buffer, type: string) {
  path = safe(path);
  if (driver() === "supabase") {
    const res = await fetch(`${process.env.SUPABASE_URL}/storage/v1/object/${bucket()}/${path}`, {
      method: "POST",
      headers: { authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`, "content-type": type, "x-upsert": "true" },
      body: new Uint8Array(data),
    });
    if (!res.ok) throw new Error(`Upload failed (${res.status})`);
    return;
  }
  const full = join(root(), path);
  await mkdir(dirname(full), { recursive: true });
  await writeFile(full, data);
}

export async function getFile(path: string): Promise<Buffer | null> {
  path = safe(path);
  if (driver() === "supabase") {
    const res = await fetch(`${process.env.SUPABASE_URL}/storage/v1/object/${bucket()}/${path}`, {
      headers: { authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}` },
    });
    return res.ok ? Buffer.from(await res.arrayBuffer()) : null;
  }
  try {
    return await readFile(join(root(), path));
  } catch {
    return null;
  }
}

/**
 * Compresses an upload to WebP in two sizes (1600px and 640px wide). Returns the base path;
 * the small copy is `<base>-sm.webp`. EXIF (including location) is stripped.
 */
export async function saveImage(folder: "gallery" | "products", file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Please upload an image.");
  if (file.size > 15 * 1024 * 1024) throw new Error("Image is larger than 15 MB.");
  const input = Buffer.from(await file.arrayBuffer());
  const id = `${folder}/${Date.now().toString(36)}-${randomBytes(4).toString("hex")}`;
  const big = await sharp(input).rotate().resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
  const small = await sharp(input).rotate().resize({ width: 640, withoutEnlargement: true }).webp({ quality: 72 }).toBuffer();
  await put(`${id}.webp`, big, "image/webp");
  await put(`${id}-sm.webp`, small, "image/webp");
  return `${id}.webp`;
}

export const smallOf = (path: string) => path.replace(/\.webp$/, "-sm.webp");
