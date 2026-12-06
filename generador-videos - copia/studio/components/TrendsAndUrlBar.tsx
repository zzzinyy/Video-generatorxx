import React, { useState } from "react";
import { Flame, Link2, Loader2, Sparkles, X } from "lucide-react";
import { StyleId } from "../../src/types/video";

interface TrendItem {
  id: string;
  title: string;
  source: string;
  link: string;
  summary: string;
  suggestedScript: string;
  live: boolean;
}

interface TrendsAndUrlBarProps {
  selectedStyle: StyleId;
  onApplyScript: (script: string, statusNote: string) => void;
}

export const TrendsAndUrlBar: React.FC<TrendsAndUrlBarProps> = ({
  selectedStyle,
  onApplyScript,
}) => {
  const [loadingTrends, setLoadingTrends] = useState(false);
  const [trends, setTrends] = useState<TrendItem[] | null>(null);
  const [trendsLive, setTrendsLive] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [extractingUrl, setExtractingUrl] = useState(false);
  const [localError, setLocalError] = useState("");

  const handleFetchTrends = async () => {
    setLoadingTrends(true);
    setLocalError("");
    try {
      const res = await fetch(`/api/trends?styleId=${encodeURIComponent(selectedStyle)}`);
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Error consultando tendencias.");
      setTrends(data.trends || []);
      setTrendsLive(Boolean(data.live));
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoadingTrends(false);
    }
  };

  const handleExtractUrl = async () => {
    if (!urlInput.trim()) return;
    setExtractingUrl(true);
    setLocalError("");
    try {
      const res = await fetch("/api/extract-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: urlInput.trim(), styleId: selectedStyle }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "No se pudo extraer el artículo.");
      onApplyScript(
        String(data.script || ""),
        `✅ Guion extraído desde enlace (${data.title || "Artículo"}): ${data.facts?.length || 4} datos clave listos.`
      );
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : String(err));
    } finally {
      setExtractingUrl(false);
    }
  };

  return (
    <div className="bg-zinc-900/70 border border-zinc-800 rounded-2xl p-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={handleFetchTrends}
          disabled={loadingTrends}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/50 text-rose-200 font-bold text-xs transition cursor-pointer shrink-0"
        >
          {loadingTrends ? <Loader2 className="w-4 h-4 animate-spin" /> : <Flame className="w-4 h-4 text-rose-400" />}
          {loadingTrends ? "Escaneando RSS..." : "Tendencias de Hoy"}
        </button>

        <div className="flex-1 min-w-[240px] flex items-center gap-2">
          <div className="relative flex-1">
            <Link2 className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Pegar enlace de noticia, artículo o Wikipedia..."
              className="w-full bg-zinc-950 border border-zinc-800 focus:border-sky-500 rounded-xl pl-8 pr-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={handleExtractUrl}
            disabled={extractingUrl || !urlInput.trim()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 disabled:opacity-45 text-sky-200 font-semibold text-xs transition cursor-pointer shrink-0"
          >
            {extractingUrl ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            Extraer Guion
          </button>
        </div>
      </div>

      {localError && (
        <div className="text-xs text-rose-300 bg-rose-950/50 border border-rose-500/30 rounded-lg px-3 py-2">
          {localError}
        </div>
      )}

      {trends && trends.length > 0 && (
        <div className="bg-zinc-950/90 border border-zinc-800 rounded-xl p-3 flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-rose-300">
              {trendsLive ? "🔴 Radar RSS en vivo (España y Mundo)" : "Tendencias curadas (Modo sin conexión)"}
            </span>
            <button
              type="button"
              onClick={() => setTrends(null)}
              className="text-zinc-500 hover:text-zinc-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-2 max-h-64 overflow-y-auto">
            {trends.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 bg-zinc-900/80 border border-zinc-800 rounded-xl px-3 py-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-zinc-100 truncate">{item.title}</div>
                  <div className="text-[11px] text-zinc-400 truncate">
                    {item.source} · {item.summary}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onApplyScript(
                      item.suggestedScript,
                      `🔥 Tema cargado desde Tendencias: «${item.title}»`
                    );
                    setTrends(null);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-zinc-950 font-bold text-[11px] shrink-0 cursor-pointer"
                >
                  Usar este tema
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
