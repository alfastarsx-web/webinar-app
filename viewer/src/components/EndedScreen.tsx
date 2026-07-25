import { useStore } from '../store';
import { CtaBlock } from './CtaBlock';

export function EndedScreen() {
  const webinar = useStore((s) => s.webinar)!;
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
      <div className="mb-4 grid h-16 w-16 place-items-center rounded-full bg-surface">
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M5 13l4 4L19 7" className="text-primary" stroke="currentColor" />
        </svg>
      </div>
      <h1 className="text-[20px] font-semibold">Vebinar yakunlandi</h1>
      <p className="mt-1 text-[14px] text-muted">{webinar.title}</p>
      <p className="mt-2 text-[13px] text-muted">Kelganingiz uchun rahmat! 🙏</p>
      <div className="mt-6 w-full max-w-sm">
        <CtaBlock />
      </div>
    </div>
  );
}
