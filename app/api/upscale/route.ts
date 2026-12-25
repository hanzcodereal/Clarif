import { NextRequest, NextResponse } from 'next/server';
import { startEnhance } from '@/lib/wink/enhance';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const file = form.get('image');
    if (!file || typeof file === 'string') {
      return NextResponse.json({ success: false, error: 'File tidak ada' }, { status: 400 });
    }
    if (file.size > 4.5 * 1024 * 1024) {
      return NextResponse.json({ success: false, error: 'Foto terlalu besar, maksimal 4,5 MB' }, { status: 413 });
    }
    const mode = String(form.get('mode') || 'ai-uhd');
    const gear = String(form.get('gear') || '4k');
    const data = await startEnhance(Buffer.from(await file.arrayBuffer()), mode, gear);
    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Terjadi kesalahan' }, { status: 500 });
  }
}
