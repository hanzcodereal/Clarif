import { NextRequest, NextResponse } from 'next/server';
import { checkEnhance } from '@/lib/wink/enhance';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const taskId = req.nextUrl.searchParams.get('taskId') || '';
  const gid = req.nextUrl.searchParams.get('gid') || '';
  if (!/^[\w.-]{1,128}$/.test(taskId) || !/^\d{1,32}$/.test(gid)) {
    return NextResponse.json({ success: false, final: true, error: 'Permintaan tidak valid' }, { status: 400 });
  }
  try {
    const data = await checkEnhance(taskId, gid);
    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    return NextResponse.json({ success: false, final: Boolean(err?.final), error: err?.message || 'Gagal cek status' });
  }
}
