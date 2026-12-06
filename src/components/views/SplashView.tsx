import React, { useEffect, useState } from 'react';
import { FallSenseLogo } from '../FallSenseLogo';

interface SplashViewProps {
  onComplete: () => void;
}

export const SplashView: React.FC<SplashViewProps> = ({ onComplete }) => {
  const [activeDot, setActiveDot] = useState(0);

  useEffect(() => {
    const dotInterval = setInterval(() => {
      setActiveDot((prev) => (prev + 1) % 7);
    }, 250);

    const timer = setTimeout(() => {
      onComplete();
    }, 2200);

    return () => {
      clearInterval(dotInterval);
      clearTimeout(timer);
    };
  }, [onComplete]);

  return (
    <div
      onClick={onComplete}
      className="min-h-screen w-full bg-gradient-to-br from-[#bae6fd] via-[#7dd3fc] to-[#38bdf8] flex flex-col items-center justify-center p-6 select-none cursor-pointer transition-opacity duration-500"
    >
      <div className="flex flex-col items-center animate-in zoom-in-95 duration-500">
        <FallSenseLogo size="xl" showText={true} />

        {/* Animated Dots */}
        <div className="flex items-center gap-2 mt-8">
          {[0, 1, 2, 3, 4, 5, 6].map((idx) => {
            const isGreen = idx === activeDot || (idx === 5 && activeDot >= 5);
            return (
              <span
                key={idx}
                className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${
                  isGreen
                    ? 'bg-[#10b981] scale-125 shadow-xs'
                    : 'bg-white/40 scale-95'
                }`}
              />
            );
          })}
        </div>

        <p className="text-white/80 text-xs font-medium mt-4 tracking-wider uppercase">
          Memuat Sistem Deteksi Jatuh Lansia...
        </p>
      </div>
    </div>
  );
};
