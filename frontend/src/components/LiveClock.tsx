import { useEffect, useState } from 'react';

export function LiveClock({ className }: { className?: string }) {
  const [clock, setClock] = useState('');

  useEffect(() => {
    const tick = () => {
      const date = new Date();
      setClock(
        `${date.getDate()}.${date.getMonth() + 1}.${date.getFullYear()}, ${String(date.getHours()).padStart(2, '0')}:${String(
          date.getMinutes()
        ).padStart(2, '0')}:${String(date.getSeconds()).padStart(2, '0')}`
      );
    };

    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div data-no-translate="true" className={className}>
      {clock}
    </div>
  );
}
