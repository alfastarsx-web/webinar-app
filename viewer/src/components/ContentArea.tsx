import { useStore } from '../store';
import { VideoPlayer } from './VideoPlayer';
import { SlideView } from './SlideView';

/**
 * Video + slaydni rejimga qarab joylashtiradi (TZ 2.3.4):
 *   video  — faqat video
 *   slide  — faqat slayd (video DOM'da qoladi, ovozi eshitiladi — TZ 2.3.5)
 *   split  — yuqorida slayd, pastda kichik video (PiP uslubi)
 * Video iframe hech qachon DOM'dan o'chirilmaydi — CSS bilan yashiriladi/o'lchamlanadi.
 */
export function ContentArea() {
  const webinar = useStore((s) => s.webinar);
  const slides = useStore((s) => s.slides);
  if (!webinar) return null;

  const mode = webinar.viewMode;
  const showSlide = mode === 'slide' || mode === 'split';
  const slideImage =
    slides.find((p) => p.pageNumber === webinar.currentSlideIndex + 1)?.imageUrl ?? null;

  return (
    <div className="px-3 pt-3">
    <div className="glass-hi relative aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-black">
      {/* Slayd qatlami */}
      {showSlide && (
        <div className={mode === 'split' ? 'absolute inset-0 bottom-[33%]' : 'absolute inset-0'}>
          <SlideView imageUrl={slideImage} index={webinar.currentSlideIndex} total={slides.length || undefined} />
        </div>
      )}

      {/* Video qatlami — DOM'da doim, faqat joylashuvi o'zgaradi */}
      <div
        className={
          mode === 'video'
            ? 'absolute inset-0'
            : mode === 'split'
              ? 'absolute bottom-0 right-0 h-[33%] w-[45%] border-t border-l border-border shadow-lg z-10'
              : 'absolute h-px w-px opacity-0 pointer-events-none' // slide: yashirin, ovoz davom etadi
        }
      >
        <VideoPlayer videoId={webinar.youtubeVideoId} controlMode={webinar.videoControlMode} />
      </div>
    </div>
    </div>
  );
}
