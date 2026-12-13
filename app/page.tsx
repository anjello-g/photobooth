import FullscreenButton from '@/components/FullscreenButton';
import StartButton from '@/components/StartButton';

export default function WelcomePage() {
  return (
    <main className="screen welcome">
      <div className="welcome-top">
        <FullscreenButton />
      </div>
      <div className="welcome-card">
        <p className="eyebrow">Capture the moment</p>
        <h1 className="welcome-title">Photobooth</h1>
        <p className="welcome-event">Event title is configurable in your session</p>
        <p className="welcome-sub">
          Take photos, pick a style, and walk away with a strip. Clean templates. Full control in the editor.
        </p>
        <StartButton />
      </div>
    </main>
  );
}
