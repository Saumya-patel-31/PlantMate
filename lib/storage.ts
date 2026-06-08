import { supabase } from '@/lib/supabase';

const BUCKET = 'plant-photos';

// Minimal base64 -> Uint8Array decoder. We avoid expo-file-system / Buffer so
// this works the same on Hermes across SDK versions. ImagePicker gives us the
// base64 string directly (base64: true), so this is all we need to upload.
const B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function base64ToBytes(base64: string): Uint8Array {
  // Strip a possible data-URI prefix.
  const clean = base64.includes(',') ? base64.split(',')[1] : base64;
  const lookup = new Uint8Array(256);
  for (let i = 0; i < B64_CHARS.length; i++) lookup[B64_CHARS.charCodeAt(i)] = i;

  let bufferLength = Math.floor((clean.length * 3) / 4);
  if (clean[clean.length - 1] === '=') bufferLength--;
  if (clean[clean.length - 2] === '=') bufferLength--;

  const bytes = new Uint8Array(bufferLength);
  let p = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const e1 = lookup[clean.charCodeAt(i)];
    const e2 = lookup[clean.charCodeAt(i + 1)];
    const e3 = lookup[clean.charCodeAt(i + 2)];
    const e4 = lookup[clean.charCodeAt(i + 3)];
    bytes[p++] = (e1 << 2) | (e2 >> 4);
    if (p < bufferLength) bytes[p++] = ((e2 & 15) << 4) | (e3 >> 2);
    if (p < bufferLength) bytes[p++] = ((e3 & 3) << 6) | (e4 & 63);
  }
  return bytes;
}

function uuid(): string {
  // Lightweight RFC-4122-ish id; good enough for storage keys.
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Upload a base64 JPEG to the plant-photos bucket under the user's folder and
 * return the public URL. The path layout `{userId}/{uuid}.jpg` matches the RLS
 * storage policies in supabase/schema.sql.
 */
export async function uploadPlantPhoto(base64: string, userId: string): Promise<string> {
  const path = `${userId}/${uuid()}.jpg`;
  const bytes = base64ToBytes(base64);

  const { error } = await supabase.storage.from(BUCKET).upload(path, bytes, {
    contentType: 'image/jpeg',
    upsert: false,
  });
  if (error) throw error;

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return data.publicUrl;
}
