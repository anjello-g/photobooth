'use client';

import { useRouter } from 'next/navigation';
import { useBooth } from '@/components/BoothProvider';

export default function StartButton() {
  const router = useRouter();
  const { startOver } = useBooth();

  return (
    <button
      type="button"
      className="btn btn-primary btn-xl"
      onClick={() => {
        startOver();
        router.push('/capture');
      }}
    >
      Start Photobooth
    </button>
  );
}
