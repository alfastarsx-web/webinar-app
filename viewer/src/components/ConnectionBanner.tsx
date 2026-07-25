import { useStore } from '../store';

/** Ulanish yo'qolganda (TZ 2.7.3): "Ulanish yo'qoldi. Qayta ulanmoqda…". */
export function ConnectionBanner() {
  const connection = useStore((s) => s.connection);
  if (connection !== 'reconnecting') return null;
  return (
    <div className="bg-amber-500/90 px-4 py-1.5 text-center text-[12px] font-medium text-black">
      Ulanish yo‘qoldi. Qayta ulanmoqda…
    </div>
  );
}
