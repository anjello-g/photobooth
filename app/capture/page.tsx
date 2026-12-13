import type { Metadata } from 'next';
import CaptureBooth from '@/components/camera/CaptureBooth';

export const metadata: Metadata = { title: 'Camera · PHOTOBOOTH' };

export default function CapturePage() {
  return <CaptureBooth />;
}
