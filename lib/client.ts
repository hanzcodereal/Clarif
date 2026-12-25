import { isWinkUrl } from './hosts';

const MAX_BYTES = 4 * 1024 * 1024;
const MAX_EDGE = 4096;

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gambar tidak bisa dibuka'));
    img.src = src;
  });
}

export function toJpeg(img: HTMLImageElement, width: number, height: number, quality: number): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.reject(new Error('Browser tidak mendukung canvas'));
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Gagal mengolah gambar'))), 'image/jpeg', quality);
  });
}

export async function prepare(src: string) {
  const img = await loadImage(src);
  let scale = Math.min(1, MAX_EDGE / Math.max(img.naturalWidth, img.naturalHeight));
  let quality = 0.95;
  for (let i = 0; i < 8; i++) {
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));
    const blob = await toJpeg(img, width, height, quality);
    if (blob.size <= MAX_BYTES) return { blob, width, height };
    scale *= 0.85;
    quality = Math.max(0.85, quality - 0.03);
  }
  throw new Error('Foto terlalu besar');
}

export function viewUrl(url: string) {
  return isWinkUrl(url) ? `/api/image?url=${encodeURIComponent(url)}` : url.replace(/^http:/, 'https:');
}

export async function waitForResult(taskId: string, gid: string, signal: AbortSignal): Promise<string> {
  const deadline = Date.now() + 15 * 60 * 1000;
  let failures = 0;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 4000));
    if (signal.aborted) throw new Error('Dibatalkan');
    let data: any;
    try {
      const res = await fetch(`/api/status?taskId=${encodeURIComponent(taskId)}&gid=${gid}`, { signal });
      data = await res.json();
    } catch {
      data = { success: false, error: 'Koneksi terputus' };
    }
    if (data.success) {
      failures = 0;
      if (data.data.done) return data.data.url;
    } else {
      failures++;
      if (data.final || failures >= 6) throw new Error(data.error || 'Gagal memproses');
    }
  }
  throw new Error('Hasil belum selesai setelah 15 menit. Coba lagi.');
}
