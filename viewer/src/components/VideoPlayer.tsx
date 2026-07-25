import { useMemo } from 'react';
import type { VideoControlMode } from '../types';

interface Props {
  videoId: string | null;
  controlMode: VideoControlMode;
}

/**
 * YouTube IFrame Player (TZ 2.2). Majburiy parametrlar: playsinline, rel=0,
 * modestbranding, enablejsapi. Qattiq rejimda video ustiga shaffof overlay
 * qo'yiladi — YouTube logotipiga bosib chiqib ketish cheklanadi (TZ 2.2.4).
 */
export function VideoPlayer({ videoId, controlMode }: Props) {
  const src = useMemo(() => {
    if (!videoId) return null;
    const origin = encodeURIComponent(window.location.origin);
    const controls = controlMode === 'free' ? 1 : 0;
    return (
      `https://www.youtube-nocookie.com/embed/${videoId}` +
      `?playsinline=1&rel=0&modestbranding=1&controls=${controls}` +
      `&enablejsapi=1&origin=${origin}&iv_load_policy=3&fs=0`
    );
  }, [videoId, controlMode]);

  if (!src) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-surface text-muted text-sm">
        Video hali ulanmagan
      </div>
    );
  }

  return (
    <div className="relative h-full w-full bg-black">
      <iframe
        className="h-full w-full"
        src={src}
        title="Vebinar jonli efiri"
        allow="autoplay; encrypted-media; picture-in-picture"
        allowFullScreen={false}
        frameBorder={0}
      />
      {controlMode === 'strict' && (
        // Overlay: YouTube brendiga/tavsiyalarga bosishni to'sadi (jonli efir hissi)
        <div className="absolute inset-0" aria-hidden style={{ pointerEvents: 'auto' }} />
      )}
    </div>
  );
}
