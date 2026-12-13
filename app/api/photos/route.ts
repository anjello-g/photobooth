import { NextResponse } from 'next/server';

// Roadmap phase 8: look up a single photo by its unguessable id. There is deliberately
// no "list all photos" endpoint (see the privacy section of the plan).
export async function GET() {
  return NextResponse.json({ error: 'Not implemented yet (roadmap phase 8).' }, { status: 501 });
}
