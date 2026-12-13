import type { Metadata } from 'next';

// Guest photo pages are private by link: keep them out of search engines.
export const metadata: Metadata = {
  title: 'Your photo · PHOTOBOOTH',
  robots: { index: false, follow: false },
};

export default async function PhotoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  // Roadmap phases 7-8: look the photo up in Supabase and show the Vercel Blob image
  // with a download button. Until then this is a branded placeholder.
  return (
    <main className="screen guest">
      <div className="welcome-card">
        <p className="eyebrow">PHOTOBOOTH</p>
        <h1 className="welcome-title">Your photo</h1>
        <p className="welcome-sub">Photo sharing is coming soon. Reference: {id}</p>
      </div>
    </main>
  );
}
