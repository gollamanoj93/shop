// shortcut: images are stored inside the product document as a small JPEG, because Firebase Storage
// needs the paid Blaze plan. Every shop visit downloads all images with the product list; move to
// Firebase Storage if you have many products (roughly 50+) or need bigger photos.
const MAX_SIDE = 600; // px, longest side
const MAX_CHARS = 300_000; // keeps each product well under Firestore's 1 MB document limit
const MAX_INPUT_BYTES = 20 * 1024 * 1024;

/** Shrinks an image file to a JPEG data URL small enough to store in a Firestore document. */
export async function imageToDataUrl(file: Blob): Promise<string> {
  if (!file.type.startsWith('image/') || file.size > MAX_INPUT_BYTES) throw new Error('Unsupported image');

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff'; // transparent PNG areas become white instead of black in JPEG
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  for (const quality of [0.8, 0.6, 0.4]) {
    const url = canvas.toDataURL('image/jpeg', quality);
    if (url.length <= MAX_CHARS) return url;
  }
  throw new Error('Image too detailed to compress');
}
