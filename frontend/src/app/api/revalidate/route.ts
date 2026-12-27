import { revalidatePath, revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  const secret = req.headers.get('x-revalidate-secret');
  const expected = process.env.REVALIDATE_SECRET;

  if (!expected || secret !== expected) {
    return NextResponse.json(
      { success: false, error: { code: 'UNAUTHORIZED', message: 'Invalid revalidate secret' } },
      { status: 401 },
    );
  }

  const body = (await req.json().catch(() => ({}))) as { paths?: string[] };
  const paths = Array.isArray(body.paths) && body.paths.length > 0 ? body.paths : ['/'];

  revalidateTag('cms');
  for (const p of paths) {
    revalidatePath(p);
    revalidatePath(`/en${p === '/' ? '' : p}`);
    revalidatePath(`/bn${p === '/' ? '' : p}`);
  }

  return NextResponse.json({ success: true, revalidated: true, paths });
}
