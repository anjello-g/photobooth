import { NextResponse } from 'next/server';

// Roadmap phase 7: a Vercel Cron job will call this to delete expired Blob files and rows.
// Vercel Cron sends `Authorization: Bearer $CRON_SECRET`; anything else is rejected.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return NextResponse.json({ error: 'Not implemented yet (roadmap phase 7).' }, { status: 501 });
}
