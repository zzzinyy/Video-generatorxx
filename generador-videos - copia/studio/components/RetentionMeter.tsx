import React from "react";
import { AlertTriangle, CheckCircle2, Gauge, XCircle } from "lucide-react";
import { RetentionReport } from "../../src/utils/retentionAnalyzer";

export const RetentionMeter: React.FC<{ report: RetentionReport }> = ({ report }) => {
  const badgeStyle =
    report.trafficLight === "green"
      ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/50"
      : report.trafficLight === "amber"
      ? "bg-amber-500/20 text-amber-300 border-amber-400/50"
      : "bg-rose-500/20 text-rose-300 border-rose-400/50";

  const dotColor =
    report.trafficLight === "green"
      ? "bg-emerald-400"
      : report.trafficLight === "amber"
      ? "bg-amber-400"
      : "bg-rose-500";

  return (
    <div className="bg-zinc-950/85 border border-zinc-800 rounded-xl p-3 flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-zinc-200">
          <Gauge className="w-4 h-4 text-sky-400" />
          <span>Semáforo de Retención en Vivo</span>
          <span className={`w-2.5 h-2.5 rounded-full ${dotColor}`} />
        </div>
        <div className="flex items-center gap-2 text-[11px]">
          <span className="text-zinc-400 font-mono">
            {report.wordCount} pal · ~{report.estimatedSec}s
          </span>
          <span className={`px-2 py-0.5 rounded-full border font-bold ${badgeStyle}`}>
            {report.score}/100
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-1">
        {report.checks.map((chk, i) => (
          <div key={i} className="flex items-center gap-2 text-[11px]">
            {chk.level === "good" ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            ) : chk.level === "warn" ? (
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            ) : (
              <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            )}
            <span
              className={
                chk.level === "good"
                  ? "text-emerald-200"
                  : chk.level === "warn"
                  ? "text-amber-200"
                  : "text-rose-200"
              }
            >
              {chk.message}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
