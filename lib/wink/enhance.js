import { VesdkClient, randomGid } from "./client.js";
import { uploadBuffer } from "./upload.js";
import { mintGid } from "./gid.js";

var sleep = (ms) => new Promise((r) => setTimeout(r, ms));

var RETRY_DELAYS_MS = [
  1e3,
  1e3,
  1e3,
  1e3,
  1e3,
  1e3,
  1e3,
  1e3,
  1200,
  1500,
  2e3,
  3e3,
  5e3,
  8e3,
  12e3,
  2e4,
  3e4
];

async function deliverWithRetry(client, fields, opts = {}) {
  const max = opts.retries == null ? RETRY_DELAYS_MS.length : opts.retries;
  let last = null;
  let renewed = false;
  let paced = 0;
  for (let attempt = 0; ; attempt++) {
    const d = await client.delivery(fields);
    let dj;
    try {
      dj = JSON.parse(d.body);
    } catch {
      dj = { meta: { code: -1, error: String(d.body).slice(0, 200) } };
    }
    const code = dj.meta && dj.meta.code;
    if (d.status === 200 && code === 0) return dj;
    last = dj.meta || dj;
    const errText = String(last && last.error || "");
    const durationLimit = code === 1999 && /不超过\d+s|只能导入不超过/.test(errText);
    if (code === 1999 && !durationLimit) {
      if (!renewed && opts.renewGid !== false) {
        renewed = true;
        const minted = await mintGid();
        if (minted) client.setGid(minted.gid);
        else if (opts.rotateGid !== false) client.setGid(randomGid());
        if (opts.onProgress) opts.onProgress({ phase: "gid-renew", code, gid: client.gid });
        continue;
      }
      if (paced < max) {
        const base = RETRY_DELAYS_MS[Math.min(paced, RETRY_DELAYS_MS.length - 1)];
        const wait = Math.round(base * (0.85 + Math.random() * 0.3));
        if (opts.rotateGid !== false) client.setGid(randomGid());
        paced++;
        if (opts.onProgress) opts.onProgress({ phase: "delivery-retry", attempt: paced, code, waitMs: wait, gid: client.gid });
        await sleep(wait);
        continue;
      }
    }
    const hint = code === 1999 ? " (server Wink sedang membatasi, coba lagi 1-2 menit)" : "";
    const err = new Error(`delivery failed: HTTP ${d.status} ${last && last.error || ""}${hint}`);
    err.response = dj;
    throw err;
  }
}

function jpegSize(buf) {
  if (buf.length < 4 || buf[0] !== 255 || buf[1] !== 216) return null;
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 255) {
      i++;
      continue;
    }
    const marker = buf[i + 1];
    if (marker === 216 || marker === 1 || marker >= 208 && marker <= 215) {
      i += 2;
      continue;
    }
    const len = buf.readUInt16BE(i + 2);
    const isSof = marker >= 192 && marker <= 207 && marker !== 196 && marker !== 200 && marker !== 204;
    if (isSof) return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    if (marker === 218 || marker === 217) break;
    i += 2 + len;
  }
  return null;
}

function pngSize(buf) {
  if (buf.length < 24 || buf.readUInt32BE(0) !== 2303741511) return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

const MODES = {
  "ai-uhd": { type: "55", params: { classical: "1" } },
  "quality-hd": { type: "2" },
  "super-res": { type: "6", params: { sr_mode: "1" }, gears: { "1080p": "1", "2k": "2", "4k": "3", "8k": "4" } },
  "face-hd": { type: "137" },
  "portrait-enhance": { type: "24" },
  "old-photo-restore": { type: "174" },
  "high-blur-restore": { type: "125" },
  "denoise": { type: "10" },
  "night-enhance": { type: "20" },
  "color-enhance": { type: "15" },
  "anime-repair": { type: "111" },
  "text-chart-repair": { type: "73" }
};

const PENDING = new Set([0, 29901]);

function readPhoto(buffer) {
  if (buffer.length > 24 && buffer[0] === 0x89 && buffer[1] === 0x50) {
    return { ...pngSize(buffer), ext: "png", mime: "image/png" };
  }
  if (buffer.length > 4 && buffer[0] === 0xff && buffer[1] === 0xd8) {
    return { ...jpegSize(buffer), ext: "jpg", mime: "image/jpeg" };
  }
  throw new Error("Format tidak dikenali. Pakai JPG atau PNG.");
}

export async function startEnhance(buffer, mode, gear) {
  if (!Object.hasOwn(MODES, mode)) throw new Error("Mode tidak dikenal");
  const feature = MODES[mode];
  const photo = readPhoto(buffer);
  if (!photo.width || !photo.height) throw new Error("Ukuran foto tidak terbaca");
  const params = { ...feature.params };
  if (feature.gears) {
    if (!Object.hasOwn(feature.gears, gear)) throw new Error("Ukuran tidak dikenal");
    params.sr_mode = feature.gears[gear];
  }

  const uploaded = await uploadBuffer(buffer, {
    type: "vesdk-wink-photo",
    filename: "photo." + photo.ext,
    mime: photo.mime,
    appVersion: "3.22.5"
  });

  const client = new VesdkClient();
  const fields = {
    type: feature.type,
    source_url: uploaded.url,
    media_info: "{}",
    j420_trans: "0",
    width: String(photo.width),
    height: String(photo.height),
    size: String(buffer.length),
    ...params
  };
  const delivery = await deliverWithRetry(client, fields, { retries: 8 });
  return { taskId: String(delivery.response.msg_id), gid: client.gid };
}

export async function checkEnhance(taskId, gid) {
  const client = new VesdkClient({ gid });
  const res = await client.query(taskId);
  const data = JSON.parse(res.body).response || {};
  const media = data.media_info_list && data.media_info_list[0];
  if (media && data.error_code === 0 && media.media_data) {
    return { done: true, url: media.media_data };
  }
  if (data.error_code && !PENDING.has(data.error_code)) {
    const err = new Error("Proses gagal: " + data.error_code + " " + (data.error_msg || ""));
    err.final = true;
    throw err;
  }
  return { done: false };
}
