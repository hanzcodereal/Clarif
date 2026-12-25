import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Developer · Clarif' };

export default function Developer() {
  return (
    <>
      <h1>Developer</h1>
      <div className="group profile">
        <img src="/developer.jpg" alt="Foto profil Hanz Dev Official" width={132} height={132} />
        <strong>Hanz Dev Official</strong>
        <span className="muted">Pembuat Clarif</span>
      </div>
      <div className="group">
        <a className="row link" href="https://t.me/hanzdevoffc" target="_blank" rel="noreferrer">
          <i className="badge">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 4L3 11l6 2 2 6 3-4 4 3z" /><path d="M9 13l8-6" /></svg>
          </i>
          <span>Telegram<small>@hanzdevoffc</small></span>
          <b aria-hidden="true">›</b>
        </a>
        <a className="row link" href="https://saweria.co/hanzreally" target="_blank" rel="noreferrer">
          <i className="badge">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" />
              <path d="M17 10h1.500a2.500 2.500 0 0 1 0 5H17" />
              <path d="M8 3v3M12 3v3" />
            </svg>
          </i>
          <span>Dukung dengan kopi<small>saweria.co/hanzreally</small></span>
          <b aria-hidden="true">›</b>
        </a>
      </div>
    </>
  );
}
