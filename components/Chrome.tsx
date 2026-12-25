'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Chrome({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return (
    <>
      <header className="navbar">
        <Link href="/" className="brand">
          <img src="/logo.svg" alt="" width={30} height={30} />
          Clarif
        </Link>
      </header>
      <main className="page">{children}</main>
      <nav className="tabbar">
        <Link href="/" className={path === '/' ? 'tab active' : 'tab'}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="3" y="4" width="18" height="16" rx="4" />
            <circle cx="9" cy="10" r="1.8" />
            <path d="M4 18l5-5 4 4 3-3 4 4" />
          </svg>
          Foto
        </Link>
        <Link href="/developer" className={path === '/developer' ? 'tab active' : 'tab'}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21c0-4.400 3.600-7 8-7s8 2.600 8 7" />
          </svg>
          Developer
        </Link>
      </nav>
    </>
  );
}
