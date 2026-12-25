'use client';

import { useEffect, useRef, useState } from 'react';
import Compare from '@/components/Compare';
import { loadImage, prepare, toJpeg, viewUrl, waitForResult } from '@/lib/client';
import { GEARS, MODES } from '@/lib/modes';

interface Photo {
  url: string;
  name: string;
  width: number;
  height: number;
}

interface Result {
  url: string;
  width: number;
  height: number;
  size: number;
  mode: string;
  direct: boolean;
}

export default function Page() {
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [mode, setMode] = useState('ai-uhd');
  const [gear, setGear] = useState('4k');
  const [keepSize, setKeepSize] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const abort = useRef<AbortController | null>(null);
  const busy = status !== null;

  useEffect(() => {
    if (!busy) return;
    setSeconds(0);
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [busy]);

  useEffect(() => () => abort.current?.abort(), []);

  async function pick(file?: File) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('File harus berupa foto');
      return;
    }
    const url = URL.createObjectURL(file);
    try {
      const img = await loadImage(url);
      setPhoto({ url, name: file.name, width: img.naturalWidth, height: img.naturalHeight });
      setResult(null);
      setError(null);
    } catch (err: any) {
      URL.revokeObjectURL(url);
      setError(err.message);
    }
  }

  async function start() {
    if (!photo) return;
    const controller = new AbortController();
    abort.current = controller;
    setError(null);
    setStatus('Mengunggah foto');
    try {
      const ready = await prepare(photo.url);
      const form = new FormData();
      form.append('image', ready.blob, 'photo.jpg');
      form.append('mode', mode);
      form.append('gear', gear);
      const res = await fetch('/api/upscale', { method: 'POST', body: form, signal: controller.signal });
      const body = await res.json().catch(() => ({ success: false, error: `Server menjawab ${res.status}` }));
      if (!body.success) throw new Error(body.error || 'Gagal memproses');

      setStatus('Wink sedang memproses');
      const raw = await waitForResult(body.data.taskId, body.data.gid, controller.signal);

      setStatus('Mengambil hasil');
      const source = viewUrl(raw);
      const download = await fetch(source, { signal: controller.signal }).catch(() => null);
      let url = source;
      let size = 0;
      let direct = true;
      let blob = download && download.ok ? await download.blob() : null;
      if (blob) {
        url = URL.createObjectURL(blob);
        direct = false;
      }
      let img = await loadImage(url);
      if (keepSize && blob) {
        blob = await toJpeg(img, photo.width, photo.height, 0.95);
        URL.revokeObjectURL(url);
        url = URL.createObjectURL(blob);
        img = await loadImage(url);
      }
      size = blob?.size || 0;
      setResult({
        url,
        width: img.naturalWidth,
        height: img.naturalHeight,
        size,
        mode: MODES.find((m) => m.id === mode)!.name,
        direct
      });
    } catch (err: any) {
      if (!controller.signal.aborted) setError(err.message || 'Terjadi kesalahan');
    } finally {
      if (abort.current === controller) setStatus(null);
    }
  }

  function cancel() {
    abort.current?.abort();
    setStatus(null);
  }

  function reset() {
    setPhoto(null);
    setResult(null);
    setError(null);
  }

  return (
    <>
      <h1>{result ? 'Hasil' : 'Perjelas foto'}</h1>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          pick(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {error && <p className="error" role="alert">{error}</p>}

      {!photo && (
        <button
          className={over ? 'drop over' : 'drop'}
          onClick={() => input.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            pick(e.dataTransfer.files[0]);
          }}
        >
          <img src="/logo.svg" alt="" width={72} height={72} />
          <strong>Pilih foto</strong>
          <span>JPG, PNG, atau seret ke sini</span>
        </button>
      )}

      {photo && !result && (
        <>
          <div className="group preview">
            <img src={photo.url} alt="Foto yang dipilih" />
            <div className="row">
              <span className="truncate">{photo.name}</span>
              <span className="muted">{photo.width} × {photo.height}</span>
            </div>
          </div>

          {!busy && (
            <>
              <h2>Mode</h2>
              <div className="group" role="radiogroup">
                {MODES.map((m) => (
                  <button key={m.id} role="radio" aria-checked={mode === m.id} className="row option" onClick={() => setMode(m.id)}>
                    <span>
                      {m.name}
                      <small>{m.text}</small>
                    </span>
                    <b aria-hidden="true">{mode === m.id ? '✓' : ''}</b>
                  </button>
                ))}
              </div>

              {mode === 'super-res' && (
                <>
                  <h2>Ukuran hasil</h2>
                  <div className="segmented">
                    {GEARS.map((g) => (
                      <button key={g} className={gear === g ? 'on' : ''} onClick={() => setGear(g)}>
                        {g.toUpperCase().replace('P', 'p')}
                      </button>
                    ))}
                  </div>
                </>
              )}

              <div className="group">
                <label className="row">
                  <span>
                    Pakai ukuran asli
                    <small>Hasil dikecilkan ke {photo.width} × {photo.height}</small>
                  </span>
                  <input type="checkbox" className="switch" checked={keepSize} onChange={(e) => setKeepSize(e.target.checked)} />
                </label>
              </div>

              <button className="button" onClick={start}>Proses foto</button>
              <button className="button plain" onClick={() => input.current?.click()}>Ganti foto</button>
            </>
          )}

          {busy && (
            <>
              <div className="group progress" role="status">
                <span className="spinner" />
                <strong>{status}</strong>
                <span className="muted">{seconds} detik, biarkan halaman ini terbuka</span>
              </div>
              <button className="button plain" onClick={cancel}>Batalkan</button>
            </>
          )}
        </>
      )}

      {photo && result && (
        <>
          <Compare before={photo.url} after={result.url} ratio={photo.width / photo.height} />
          <p className="hint">Cubit atau ketuk dua kali untuk zoom, geser garis untuk membandingkan</p>
          <div className="group">
            <div className="row"><span>Mode</span><span className="muted">{result.mode}</span></div>
            <div className="row"><span>Sebelum</span><span className="muted">{photo.width} × {photo.height}</span></div>
            <div className="row"><span>Sesudah</span><span className="muted">{result.width} × {result.height}</span></div>
            {result.size > 0 && (
              <div className="row"><span>Ukuran file</span><span className="muted">{(result.size / 1048576).toFixed(2)} MB</span></div>
            )}
          </div>
          {result.direct ? (
            <a className="button" href={result.url} target="_blank" rel="noreferrer">Buka hasil</a>
          ) : (
            <a className="button" href={result.url} download={`clarif-${result.width}x${result.height}.jpg`}>Unduh foto</a>
          )}
          <button className="button plain" onClick={() => setResult(null)}>Coba mode lain</button>
          <button className="button plain" onClick={reset}>Pilih foto baru</button>
        </>
      )}

      {!photo && (
        <>
          <h2>Pilih mode yang mana?</h2>
          <div className="group">
            <div className="row"><span>AI UHD<small>Foto buram dan kecil yang mau dibuat lebih besar dan jelas. Hasilnya sekitar 2x</small></span></div>
            <div className="row"><span>HD<small>Kalau hanya ingin kualitasnya diperbaiki tanpa target ukuran</small></span></div>
            <div className="row"><span>Super Resolution<small>Kalau butuh ukuran tertentu: sisi terpanjang 1080p, 2K, 4K, atau 8K</small></span></div>
          </div>
          <p className="hint">
            Foto dikirim ke server Wink (Meitu) untuk diproses dan tersimpan di penyimpanan mereka. Pada foto yang sangat
            kecil, detail tambahan adalah rekaan AI, bukan detail asli.
          </p>
        </>
      )}
    </>
  );
}
