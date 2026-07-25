import { useEffect } from 'react';
import { useStore } from './store';
import { StatusBar } from './components/StatusBar';
import { ConnectionBanner } from './components/ConnectionBanner';
import { ContentArea } from './components/ContentArea';
import { TitleBlock } from './components/TitleBlock';
import { CtaBlock } from './components/CtaBlock';
import { Chat } from './components/Chat';
import { WaitingScreen } from './components/WaitingScreen';
import { EndedScreen } from './components/EndedScreen';
import { Skeleton } from './components/Skeleton';

/** Ekran o'chib qolmasligi uchun Wake Lock (TZ 2.7.4). */
function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    let lock: any = null;
    const nav = navigator as any;
    const request = async () => {
      try {
        if (nav.wakeLock) lock = await nav.wakeLock.request('screen');
      } catch {
        /* qo'llab-quvvatlanmasa jim o'tamiz */
      }
    };
    request();
    const onVis = () => document.visibilityState === 'visible' && request();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      lock?.release?.().catch(() => {});
    };
  }, [active]);
}

export default function App() {
  const init = useStore((s) => s.init);
  const webinar = useStore((s) => s.webinar);
  const error = useStore((s) => s.error);

  useEffect(() => {
    init();
  }, [init]);

  useWakeLock(webinar?.status === 'live');

  let body: React.ReactNode;

  if (!webinar) {
    body = error ? <ErrorScreen message={error} /> : <Skeleton />;
  } else if (webinar.status === 'ended') {
    body = (
      <>
        <StatusBar />
        <EndedScreen />
      </>
    );
  } else if (webinar.status === 'live') {
    body = (
      <>
        <StatusBar />
        <ConnectionBanner />
        <ContentArea />
        <TitleBlock />
        <CtaBlock />
        <Chat />
      </>
    );
  } else {
    body = (
      <>
        <StatusBar />
        <WaitingScreen />
      </>
    );
  }

  return (
    <div className="app-shell mx-auto flex h-full max-w-[440px] flex-col overflow-hidden shadow-2xl ring-1 ring-white/5">
      {body}
    </div>
  );
}

function ErrorScreen({ message }: { message: string }) {
  const retry = useStore((s) => s.init);
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
      <div className="mb-3 text-[40px]">⚠️</div>
      <h1 className="text-[18px] font-semibold">Vebinarni ochib bo‘lmadi</h1>
      <p className="mt-1 text-[13px] text-muted">{message}</p>
      <button
        onClick={() => retry()}
        className="mt-5 rounded-xl bg-primary px-5 py-2.5 text-[14px] font-semibold text-white"
      >
        Qayta urinish
      </button>
    </div>
  );
}
