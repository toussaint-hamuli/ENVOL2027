import { useId } from "react";

// Aigle en envol stylisé – Ésaïe 40:31
export function EagleMark({ className = "h-10 w-10", mono = false }: { className?: string; mono?: boolean }) {
  const gid = "envol-grad-" + useId().replace(/:/g, "");
  const fill = mono ? "currentColor" : `url(#${gid})`;
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label="Aigle en envol – ENVOL">
      {!mono && (
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFC300" />
            <stop offset="1" stopColor="#FF6B00" />
          </linearGradient>
        </defs>
      )}
      <g fill={fill}>
        <path d="M29 30 C22 26 12 19 3 6 C3.5 15 6.5 22 11.5 26.5 C8 26 5 24.8 3 23.5 C5.5 29.5 10.5 33.5 16.5 35.5 C13 36 10 35.6 7.5 34.8 C12 39.5 20 41.5 28.5 39 Z" />
        <path d="M35 30 C42 26 52 19 61 6 C60.5 15 57.5 22 52.5 26.5 C56 26 59 24.8 61 23.5 C58.5 29.5 53.5 33.5 47.5 35.5 C51 36 54 35.6 56.5 34.8 C52 39.5 44 41.5 35.5 39 Z" />
        <path d="M32 20 C34.6 20 36 22 35.8 25 L35 38 L40 51 L32 46 L24 51 L29 38 L28.2 25 C28 22 29.4 20 32 20 Z" />
        <path d="M29.6 18.5 C29.2 15.2 30.8 13 33.2 13 C35.4 13 36.8 14.4 37 16 L40.5 17.6 C39.6 19.2 38.4 19.8 37 19.8 C36.2 21.2 34.4 22 32.6 21.8 C30.8 21.6 29.8 20.4 29.6 18.5 Z" />
      </g>
    </svg>
  );
}

export function Logo({ light = true, year = "2027" }: { light?: boolean; year?: string }) {
  return (
    <span className="flex items-center gap-2.5 min-w-0">
      <EagleMark className="h-10 w-10 shrink-0" />
      <span className="flex flex-col leading-none min-w-0">
        <span className={`text-[15px] font-bold tracking-tight truncate ${light ? "text-white" : "text-nuit"}`}>
          Jeunesse Au Seuil de la Vie
        </span>
        <span className="mt-1 text-[11px] font-semibold tracking-[0.18em] text-jaune">Église Gloire de Dieu</span>
      </span>
    </span>
  );
}
