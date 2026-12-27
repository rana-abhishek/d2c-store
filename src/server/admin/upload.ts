import "server-only";
import { randomUUID } from "node:crypto";

export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;
export const NOT_CONFIGURED = "Photo upload is not set up on this server yet (BLOB_READ_WRITE_TOKEN is missing). The product was not changed.";

type Kind = { ext: "jpg" | "png" | "webp"; type: string };

/** Looks at the first bytes of the file, never at its name or the type the browser claims. SVG and everything else is refused. */
export function detectImage(b: Uint8Array): Kind | null {
  const at = (i: number, ...v: number[]) => v.every((x, k) => b[i + k] === x);
  if (b.length >= 3 && at(0, 0xff, 0xd8, 0xff)) return { ext: "jpg", type: "image/jpeg" };
  if (b.length >= 8 && at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return { ext: "png", type: "image/png" };
  if (b.length >= 12 && at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return { ext: "webp", type: "image/webp" };
  return null;
}

export type Checked = { ok: true; bytes: Uint8Array; kind: Kind } | { ok: false; error: string };

export async function checkPhoto(file: File): Promise<Checked> {
  if (file.size === 0) return { ok: false, error: "That file is empty. Choose a photo." };
  if (file.size > MAX_PHOTO_BYTES) return { ok: false, error: "That photo is bigger than 4 MB. Choose a smaller one." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  // Size again after reading, in case the reported size was wrong.
  if (bytes.length > MAX_PHOTO_BYTES) return { ok: false, error: "That photo is bigger than 4 MB. Choose a smaller one." };
  const kind = detectImage(bytes);
  if (!kind) return { ok: false, error: "Only JPEG, PNG or WebP photos are allowed." };
  return { ok: true, bytes, kind };
}

export type Put = (path: string, body: Uint8Array, opts: { contentType: string }) => Promise<{ url: string }>;

const blobPut: Put = async (path, body, opts) => {
  const { put } = await import("@vercel/blob");
  const r = await put(path, Buffer.from(body), { access: "public", contentType: opts.contentType, addRandomSuffix: false });
  return { url: r.url };
};

/** Best effort: removes a blob we just stored when the save that was meant to use it failed. */
export async function deletePhoto(url: string): Promise<void> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return;
  try {
    const { del } = await import("@vercel/blob");
    await del(url);
  } catch {
    // An orphan blob is harmless; never fail the admin's request over it.
  }
}

/** Checks the file, then stores it under a random name. The caller must already have called requireAdmin(). */
export async function uploadPhoto(file: File, put: Put = blobPut, token = process.env.BLOB_READ_WRITE_TOKEN): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const checked = await checkPhoto(file);
  if (!checked.ok) return checked;
  if (!token) return { ok: false, error: NOT_CONFIGURED };
  try {
    const r = await put(`products/${randomUUID()}.${checked.kind.ext}`, checked.bytes, { contentType: checked.kind.type });
    return { ok: true, url: r.url };
  } catch {
    return { ok: false, error: "The photo could not be uploaded. Try again in a minute." };
  }
}
