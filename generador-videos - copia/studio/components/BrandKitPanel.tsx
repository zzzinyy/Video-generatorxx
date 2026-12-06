import React, { useState } from "react";
import { Bookmark, MessageSquare, Plus, ShieldCheck, Trash2, Upload } from "lucide-react";
import { StyleId, WatermarkConfig, WatermarkPosition } from "../../src/types/video";

export interface BrandKitProfile {
  id: string;
  name: string;
  accentColor: string;
  voice: string;
  language: "es" | "en" | "pt";
  watermark: WatermarkConfig;
}

interface BrandKitPanelProps {
  brandKits: BrandKitProfile[];
  activeKitId: string;
  onSelectKit: (kit: BrandKitProfile) => void;
  onSaveNewKit: (name: string) => void;
  onDeleteKit: (id: string) => void;
  watermark: WatermarkConfig;
  onChangeWatermark: (next: WatermarkConfig) => void;
  accentColor: string;
  onChangeAccentColor: (color: string) => void;
  selectedStyle: StyleId;
  chatContactName: string;
  onChangeChatContactName: (val: string) => void;
  chatTheme: "light" | "dark";
  onChangeChatTheme: (val: "light" | "dark") => void;
  chatAvatar: string;
  onUploadChatAvatar: (dataUrl: string) => void;
}

const POSITIONS: Array<{ id: WatermarkPosition; label: string }> = [
  { id: "center", label: "Centro exacto" },
  { id: "top-center", label: "Centro arriba" },
  { id: "bottom-center", label: "Centro abajo" },
  { id: "top-left", label: "Sup. Izq." },
  { id: "top-right", label: "Sup. Der." },
  { id: "bottom-left", label: "Inf. Izq." },
  { id: "bottom-right", label: "Inf. Der." },
];

export const BrandKitPanel: React.FC<BrandKitPanelProps> = ({
  brandKits,
  activeKitId,
  onSelectKit,
  onSaveNewKit,
  onDeleteKit,
  watermark,
  onChangeWatermark,
  accentColor,
  onChangeAccentColor,
  selectedStyle,
  chatContactName,
  onChangeChatContactName,
  chatTheme,
  onChangeChatTheme,
  chatAvatar,
  onUploadChatAvatar,
}) => {
  const [newKitName, setNewKitName] = useState("");
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const handleUploadLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || "");
      try {
        const res = await fetch("/api/watermark", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ filename: file.name, dataUrl }),
        });
        const data = await res.json();
        onChangeWatermark({
          ...watermark,
          enabled: true,
          type: "image",
          imageSrc: res.ok && data.ok ? data.imageSrc : dataUrl,
        });
      } catch {
        onChangeWatermark({ ...watermark, enabled: true, type: "image", imageSrc: dataUrl });
      } finally {
        setUploadingLogo(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAvatarFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => onUploadChatAvatar(String(reader.result || ""));
    reader.readAsDataURL(file);
  };

  return (
    <div className="bg-zinc-900/70 border border-zinc-800 rounded-2xl p-5 flex flex-col gap-4">
      {/* Brand Kits */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-2">
            <Bookmark className="w-4 h-4 text-amber-400" />
            <span>4. Brand Kits (Perfiles de Canal) y Marca de Agua</span>
          </h3>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-zinc-400">Acento:</span>
            <input
              type="color"
              value={accentColor}
              onChange={(e) => onChangeAccentColor(e.target.value)}
              className="w-7 h-7 rounded border border-zinc-700 bg-zinc-950 cursor-pointer"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {brandKits.map((kit) => (
            <div
              key={kit.id}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs ${
                kit.id === activeKitId
                  ? "bg-amber-500/20 border-amber-400 text-amber-200 font-bold"
                  : "bg-zinc-950 border-zinc-800 text-zinc-300"
              }`}
            >
              <button type="button" onClick={() => onSelectKit(kit)} className="cursor-pointer">
                {kit.name}
              </button>
              {brandKits.length > 1 && (
                <button
                  type="button"
                  onClick={() => onDeleteKit(kit.id)}
                  className="text-zinc-500 hover:text-rose-400 cursor-pointer"
                  title="Eliminar perfil"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}

          <div className="flex items-center gap-1.5 ml-auto">
            <input
              type="text"
              value={newKitName}
              onChange={(e) => setNewKitName(e.target.value)}
              placeholder="Nuevo Brand Kit..."
              className="w-36 bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1 text-xs text-zinc-200"
            />
            <button
              type="button"
              onClick={() => {
                if (!newKitName.trim()) return;
                onSaveNewKit(newKitName.trim());
                setNewKitName("");
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-100 font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Guardar
            </button>
          </div>
        </div>
      </div>

      {/* Marca de Agua Personalizada */}
      <div className="bg-zinc-950/80 border border-zinc-800 rounded-xl p-3.5 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="inline-flex items-center gap-2 text-xs font-bold text-zinc-200 cursor-pointer">
            <input
              type="checkbox"
              checked={watermark.enabled}
              onChange={(e) => onChangeWatermark({ ...watermark, enabled: e.target.checked })}
              className="w-4 h-4 accent-sky-500 cursor-pointer"
            />
            <ShieldCheck className="w-4 h-4 text-sky-400" />
            <span>Activar Marca de Agua Personalizada</span>
          </label>

          <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-900 p-0.5 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => onChangeWatermark({ ...watermark, type: "text" })}
              className={`px-2.5 py-1 rounded-md cursor-pointer ${
                watermark.type === "text" ? "bg-sky-500 text-zinc-950" : "text-zinc-400"
              }`}
            >
              Texto
            </button>
            <button
              type="button"
              onClick={() => onChangeWatermark({ ...watermark, type: "image" })}
              className={`px-2.5 py-1 rounded-md cursor-pointer ${
                watermark.type === "image" ? "bg-sky-500 text-zinc-950" : "text-zinc-400"
              }`}
            >
              Imagen / Logo
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {watermark.type === "text" ? (
            <input
              type="text"
              value={watermark.text}
              onChange={(e) => onChangeWatermark({ ...watermark, text: e.target.value })}
              placeholder="@mi_cuenta"
              className="bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-100"
            />
          ) : (
            <label className="inline-flex items-center justify-center gap-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-200 cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-sky-400" />
              <span>{uploadingLogo ? "Subiendo logo..." : watermark.imageSrc ? "Cambiar logo (.png/.svg)" : "Subir logo (.png/.jpg/.svg)"}</span>
              <input type="file" accept=".png,.jpg,.jpeg,.svg,.webp" onChange={handleUploadLogo} className="hidden" />
            </label>
          )}

          <select
            value={watermark.position}
            onChange={(e) => {
              const pos = e.target.value as WatermarkPosition;
              onChangeWatermark({
                ...watermark,
                position: pos,
                opacity: pos === "center" ? 20 : watermark.opacity,
              });
            }}
            className="bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100"
          >
            {POSITIONS.map((p) => (
              <option key={p.id} value={p.id}>
                Posición: {p.label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center text-[11px] text-zinc-300">
          <label className="flex flex-col gap-1">
            <span>Opacidad: {watermark.opacity}%</span>
            <input
              type="range"
              min={5}
              max={100}
              value={watermark.opacity}
              onChange={(e) => onChangeWatermark({ ...watermark, opacity: Number(e.target.value) })}
              className="accent-sky-500 cursor-pointer"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span>Tamaño: {watermark.scale.toFixed(1)}x</span>
            <input
              type="range"
              min={0.5}
              max={2.2}
              step={0.1}
              value={watermark.scale}
              onChange={(e) => onChangeWatermark({ ...watermark, scale: Number(e.target.value) })}
              className="accent-sky-500 cursor-pointer"
            />
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer pt-2">
            <input
              type="checkbox"
              checked={watermark.antiTheftMotion}
              onChange={(e) => onChangeWatermark({ ...watermark, antiTheftMotion: e.target.checked })}
              className="w-4 h-4 accent-sky-500"
            />
            <span>Movimiento anti-robo suave</span>
          </label>
        </div>
      </div>

      {/* Chat Story Customizer when chat-story active */}
      {selectedStyle === "chat-story" && (
        <div className="bg-emerald-950/30 border border-emerald-500/30 rounded-xl p-3.5 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-300 w-full">
            <MessageSquare className="w-4 h-4" />
            <span>Opciones de Chat Story (WhatsApp / iMessage)</span>
          </div>
          <input
            type="text"
            value={chatContactName}
            onChange={(e) => onChangeChatContactName(e.target.value)}
            placeholder="Nombre del contacto (ej. Jefe)"
            className="flex-1 min-w-[160px] bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-zinc-100"
          />
          <select
            value={chatTheme}
            onChange={(e) => onChangeChatTheme(e.target.value as "light" | "dark")}
            className="bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100"
          >
            <option value="dark">Modo Oscuro</option>
            <option value="light">Modo Claro</option>
          </select>
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs text-zinc-200 cursor-pointer">
            <Upload className="w-3.5 h-3.5 text-emerald-400" />
            <span>{chatAvatar ? "Cambiar Avatar" : "Subir Foto Avatar"}</span>
            <input type="file" accept=".png,.jpg,.jpeg,.webp" onChange={handleAvatarFile} className="hidden" />
          </label>
        </div>
      )}
    </div>
  );
};
