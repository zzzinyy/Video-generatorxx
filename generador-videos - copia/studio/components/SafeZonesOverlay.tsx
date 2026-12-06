import React from "react";

/**
 * Pure preview UI guide (never rendered inside Remotion MP4 output) showing
 * TikTok / Reels / Shorts side buttons & bottom caption occlusion zones.
 */
export const SafeZonesOverlay: React.FC = () => (
  <div className="pointer-events-none absolute inset-0 z-30">
    {/* Top platform search/status bar */}
    <div className="absolute top-0 left-0 right-0 h-[13%] bg-rose-500/20 border-b border-dashed border-rose-400/80 flex items-end justify-center pb-1">
      <span className="text-[10px] font-bold uppercase tracking-wider text-rose-200 bg-black/60 px-2 rounded">
        Zona superior móvil (Barra estado)
      </span>
    </div>

    {/* Right-side engagement action rail */}
    <div className="absolute top-[36%] right-0 w-[16%] bottom-[26%] bg-amber-500/20 border-l border-dashed border-amber-400/80 flex flex-col items-center justify-around py-4">
      {["❤️", "💬", "🔖", "↗️"].map((ic, i) => (
        <div
          key={i}
          className="w-7 h-7 rounded-full bg-black/60 border border-amber-300/60 flex items-center justify-center text-xs"
        >
          {ic}
        </div>
      ))}
    </div>

    {/* Bottom platform description & audio track area */}
    <div className="absolute bottom-0 left-0 right-0 h-[22%] bg-rose-500/25 border-t border-dashed border-rose-400/80 flex flex-col justify-start p-2.5">
      <span className="text-[10px] font-bold uppercase tracking-wider text-rose-200 bg-black/60 px-2 py-0.5 rounded w-fit">
        Zona descripción / botones Shorts &amp; TikTok
      </span>
    </div>

    {/* Center safe-area frame */}
    <div className="absolute top-[14%] bottom-[23%] left-[4%] right-[17%] border border-emerald-400/70 rounded-lg">
      <span className="absolute top-1 left-1.5 text-[9px] font-bold text-emerald-300 bg-black/55 px-1.5 rounded">
        ÁREA SEGURA 100% VISIBLE
      </span>
    </div>
  </div>
);
