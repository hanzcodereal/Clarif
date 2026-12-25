import { NextRequest, NextResponse } from 'next/server';
import { isWinkUrl } from '@/lib/hosts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get('url') || '';
  if (!isWinkUrl(url)) {
    return NextResponse.json({ success: false, error: 'Alamat tidak diizinkan' }, { status: 400 });
  }
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok || !res.body || !isWinkUrl(res.url || url)) {
      return NextResponse.json({ success: false, error: 'Gambar tidak bisa diambil' }, { status: 502 });
    }
    return new Response(res.body, {
      headers: {
        'Content-Type': res.headers.get('content-type') || 'image/jpeg',
        'Cache-Control': 'private, max-age=3600'
      }
    });
  } catch {
    return NextResponse.json({ success: false, error: 'Gambar tidak bisa diambil' }, { status: 502 });
  }
}
