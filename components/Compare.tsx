'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const MAX = 8;

interface View {
  s: number;
  x: number;
  y: number;
}

export default function Compare({ before, after, ratio }: { before: string; after: string; ratio: number }) {
  const stage = useRef<HTMLDivElement>(null);
  const points = useRef(new Map<number, { x: number; y: number }>());
  const action = useRef<'split' | 'pan' | 'pinch' | null>(null);
  const lastTap = useRef({ time: 0, x: 0, y: 0 });
  const down = useRef({ x: 0, y: 0 });
  const [view, setView] = useState<View>({ s: 1, x: 0, y: 0 });
  const [split, setSplit] = useState(50);
  const [full, setFull] = useState(false);

  const clamp = useCallback((v: View): View => {
    const el = stage.current;
    const s = Math.min(MAX, Math.max(1, v.s));
    if (!el) return { s, x: 0, y: 0 };
    return {
      s,
      x: Math.min(0, Math.max(el.clientWidth * (1 - s), v.x)),
      y: Math.min(0, Math.max(el.clientHeight * (1 - s), v.y))
    };
  }, []);

  const zoomAt = useCallback(
    (factor: number, cx: number, cy: number) => {
      setView((v) => {
        const s = Math.min(MAX, Math.max(1, v.s * factor));
        return clamp({ s, x: cx - ((cx - v.x) * s) / v.s, y: cy - ((cy - v.y) * s) / v.s });
      });
    },
    [clamp]
  );

  function local(clientX: number, clientY: number) {
    const rect = stage.current!.getBoundingClientRect();
    return { x: clientX - rect.left, y: clientY - rect.top };
  }

  function moveSplit(x: number) {
    const width = stage.current!.clientWidth;
    setSplit(Math.min(100, Math.max(0, (x / width) * 100)));
  }

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * 0.002), e.clientX - rect.left, e.clientY - rect.top);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoomAt]);

  useEffect(() => {
    setView({ s: 1, x: 0, y: 0 });
    document.body.style.overflow = full ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [full]);

  function onPointerDown(e: React.PointerEvent) {
    const p = local(e.clientX, e.clientY);
    e.currentTarget.setPointerCapture(e.pointerId);
    points.current.set(e.pointerId, p);
    down.current = p;
    if (points.current.size === 2) {
      action.current = 'pinch';
      return;
    }
    const handle = (split / 100) * stage.current!.clientWidth;
    action.current = Math.abs(p.x - handle) < 30 || view.s === 1 ? 'split' : 'pan';
  }

  function onPointerMove(e: React.PointerEvent) {
    const prev = points.current.get(e.pointerId);
    if (!prev) return;
    const next = local(e.clientX, e.clientY);
    if (action.current === 'pinch' && points.current.size === 2) {
      const other = [...points.current.entries()].find(([id]) => id !== e.pointerId)![1];
      const oldDist = Math.hypot(prev.x - other.x, prev.y - other.y) || 1;
      const newDist = Math.hypot(next.x - other.x, next.y - other.y);
      zoomAt(newDist / oldDist, (next.x + other.x) / 2, (next.y + other.y) / 2);
    } else if (action.current === 'pan') {
      setView((v) => clamp({ s: v.s, x: v.x + next.x - prev.x, y: v.y + next.y - prev.y }));
    } else if (action.current === 'split') {
      moveSplit(next.x);
    }
    points.current.set(e.pointerId, next);
  }

  function onPointerUp(e: React.PointerEvent) {
    const p = local(e.clientX, e.clientY);
    const wasPinch = action.current === 'pinch';
    points.current.delete(e.pointerId);
    if (points.current.size > 0) return;
    action.current = null;
    if (wasPinch || e.type === 'pointercancel' || Math.hypot(p.x - down.current.x, p.y - down.current.y) > 8) return;
    const tap = lastTap.current;
    if (e.timeStamp - tap.time < 300 && Math.hypot(p.x - tap.x, p.y - tap.y) < 30) {
      if (view.s > 1) setView({ s: 1, x: 0, y: 0 });
      else zoomAt(3, p.x, p.y);
      lastTap.current = { time: 0, x: 0, y: 0 };
    } else {
      lastTap.current = { time: e.timeStamp, x: p.x, y: p.y };
    }
  }

  function zoomCenter(factor: number) {
    const el = stage.current!;
    zoomAt(factor, el.clientWidth / 2, el.clientHeight / 2);
  }

  const transform = `translate(${view.x}px, ${view.y}px) scale(${view.s})`;

  return (
    <div className={full ? 'compare full' : 'compare'}>
      <div
        ref={stage}
        className="stage"
        style={{
          aspectRatio: String(ratio),
          width: `min(100%, calc(${full ? '78dvh' : '64dvh'} * ${ratio}))`,
          touchAction: view.s > 1 || full ? 'none' : 'pan-y'
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <img src={after} alt="Sesudah" className="layer" style={{ transform }} draggable={false} />
        <div className="clip" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}>
          <img src={before} alt="Sebelum" className="layer" style={{ transform }} draggable={false} />
        </div>
        <span className="chip left">Sebelum</span>
        <span className="chip right">Sesudah</span>
        <div
          className="divider"
          style={{ left: `${split}%` }}
          role="slider"
          tabIndex={0}
          aria-label="Geser pembanding"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(split)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') setSplit((v) => Math.max(0, v - 4));
            if (e.key === 'ArrowRight') setSplit((v) => Math.min(100, v + 4));
          }}
        >
          <i />
        </div>
      </div>
      <div className="zoombar">
        <button onClick={() => zoomCenter(1 / 1.5)} disabled={view.s <= 1} aria-label="Perkecil">−</button>
        <button onClick={() => setView({ s: 1, x: 0, y: 0 })} className="level">{Math.round(view.s * 100)}%</button>
        <button onClick={() => zoomCenter(1.5)} disabled={view.s >= MAX} aria-label="Perbesar">+</button>
        <button onClick={() => setFull((v) => !v)} className="level">{full ? 'Tutup' : 'Layar penuh'}</button>
      </div>
    </div>
  );
}
