import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  staticFile,
  useCurrentFrame,
  useDelayRender,
  useVideoConfig,
} from "remotion";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { MapRouteProps, MapScene } from "../types/video";
import { buildGridGeoJson, WORLD_LAND_GEOJSON } from "../utils/worldGeoJson";
import { VoiceoverAudio } from "../components/VoiceoverAudio";
import { Subtitles } from "../components/Subtitles";
import { WatermarkOverlay } from "../components/WatermarkOverlay";
import { resolveActiveScene } from "../utils/sceneTimeline";
import {
  HF_FONT_MONO,
  HF_FONT_SANS,
  HyperFramesSceneMotion,
  VipAtmosphericOverlay,
} from "../components/HyperFramesPolish";

function buildArcPoints(
  from: [number, number],
  to: [number, number],
  steps = 120
): [number, number][] {
  const pts: [number, number][] = [];
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const dist = Math.hypot(dx, dy);
  const arch = Math.min(18, dist * 0.18);

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const lng = from[0] + dx * t;
    const lat = from[1] + dy * t + Math.sin(t * Math.PI) * arch;
    pts.push([lng, lat]);
  }
  return pts;
}

export const MapRouteComposition: React.FC<MapRouteProps> = ({
  title,
  script,
  audioFile,
  words,
  durationInSeconds,
  fromName = "Madrid",
  toName = "París",
  fromCoords = [-3.7038, 40.4168],
  toCoords = [2.3522, 48.8566],
  distanceLabel = "1.275 km",
  etaLabel = "2h 05m",
  accentColor = "#3b82f6",
  scenes,
  watermark,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [mapReady, setMapReady] = useState(false);

  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const { delayRender, continueRender } = useDelayRender();
  const [loadHandle] = useState(() => delayRender("Loading 3D MapLibre route"));

  const arcPoints = useMemo(() => buildArcPoints(fromCoords, toCoords, 120), [fromCoords, toCoords]);

  const safeScenes = useMemo<MapScene[]>(() => {
    if (scenes && scenes.length > 0) return scenes;
    return [
      {
        id: "map-fallback",
        durationSec: durationInSeconds || 8,
        mode: "global-overview",
        badge: "RUTA 3D",
        headline: title,
        centerCoords: [(fromCoords[0] + toCoords[0]) / 2, (fromCoords[1] + toCoords[1]) / 2],
        zoom: 4.2,
        pitch: 55,
        bearing: -16,
        routeProgressStart: 0,
        routeProgressEnd: 1,
        statLabel: "DISTANCIA",
        statValue: distanceLabel,
      },
    ];
  }, [distanceLabel, durationInSeconds, fromCoords, scenes, title, toCoords]);

  const { scene, sceneFrame, sceneDurationFrames, sceneProgress, sceneIndex, totalScenes } =
    resolveActiveScene(safeScenes, frame, durationInFrames);

  const easedSceneProgress = interpolate(sceneProgress, [0, 1], [0, 1], {
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  const currentRouteProgress =
    scene.routeProgressStart +
    (scene.routeProgressEnd - scene.routeProgressStart) * easedSceneProgress;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    maplibregl.setWorkerUrl(staticFile("maplibre-gl-worker.mjs"));

    const minimalStyle: maplibregl.StyleSpecification = {
      version: 8,
      sources: {
        grid: { type: "geojson", data: buildGridGeoJson() },
        land: { type: "geojson", data: WORLD_LAND_GEOJSON },
        route: {
          type: "geojson",
          data: {
            type: "Feature",
            properties: {},
            geometry: { type: "LineString", coordinates: [fromCoords, fromCoords] },
          },
        },
        endpoints: {
          type: "geojson",
          data: {
            type: "FeatureCollection",
            features: [
              { type: "Feature", properties: { role: "from" }, geometry: { type: "Point", coordinates: fromCoords } },
              { type: "Feature", properties: { role: "to" }, geometry: { type: "Point", coordinates: toCoords } },
            ],
          },
        },
        head: {
          type: "geojson",
          data: { type: "Feature", properties: {}, geometry: { type: "Point", coordinates: fromCoords } },
        },
      },
      layers: [
        { id: "ocean", type: "background", paint: { "background-color": "#060b16" } },
        { id: "grid-lines", type: "line", source: "grid", paint: { "line-color": "rgba(59,130,246,0.14)", "line-width": 1 } },
        { id: "land-fill", type: "fill", source: "land", paint: { "fill-color": "#111c33", "fill-opacity": 0.96 } },
        { id: "land-outline", type: "line", source: "land", paint: { "line-color": "#263c66", "line-width": 1.8 } },
        {
          id: "route-glow",
          type: "line",
          source: "route",
          layout: { "line-cap": "round", "line-join": "round" },
          paint: { "line-color": "#60a5fa", "line-width": 16, "line-opacity": 0.35, "line-blur": 6 },
        },
        {
          id: "route-line",
          type: "line",
          source: "route",
          layout: { "line-cap": "round", "line-join": "round" },
          paint: { "line-color": "#3b82f6", "line-width": 7 },
        },
        {
          id: "endpoint-dots",
          type: "circle",
          source: "endpoints",
          paint: { "circle-radius": 11, "circle-color": "#ffffff", "circle-stroke-width": 5, "circle-stroke-color": "#3b82f6" },
        },
        {
          id: "head-dot",
          type: "circle",
          source: "head",
          paint: { "circle-radius": 14, "circle-color": "#93c5fd", "circle-stroke-width": 4, "circle-stroke-color": "#ffffff" },
        },
      ],
    };

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: minimalStyle,
      center: scene.centerCoords,
      zoom: scene.zoom,
      pitch: scene.pitch,
      bearing: scene.bearing,
      interactive: false,
      attributionControl: false,
      fadeDuration: 0,
      canvasContextAttributes: { preserveDrawingBuffer: true },
    });

    map.on("load", () => {
      mapRef.current = map;
      map.once("idle", () => {
        setMapReady(true);
        continueRender(loadHandle);
      });
    });
  }, [continueRender, fromCoords, loadHandle, scene.bearing, scene.centerCoords, scene.pitch, scene.zoom, toCoords]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const count = Math.max(2, Math.floor(currentRouteProgress * (arcPoints.length - 1)) + 1);
    const slice = arcPoints.slice(0, count);
    const headPt = slice[slice.length - 1] ?? fromCoords;

    const routeSrc = map.getSource("route") as maplibregl.GeoJSONSource | undefined;
    routeSrc?.setData({
      type: "Feature",
      properties: {},
      geometry: { type: "LineString", coordinates: slice },
    });

    const headSrc = map.getSource("head") as maplibregl.GeoJSONSource | undefined;
    headSrc?.setData({
      type: "Feature",
      properties: {},
      geometry: { type: "Point", coordinates: headPt },
    });

    const dynamicBearing = scene.bearing + interpolate(sceneProgress, [0, 1], [-4, 6]);
    const dynamicZoom = scene.zoom + interpolate(sceneProgress, [0, 1], [-0.15, 0.2]);
    map.jumpTo({
      center: scene.centerCoords,
      zoom: dynamicZoom,
      pitch: scene.pitch,
      bearing: dynamicBearing,
    });
  }, [arcPoints, currentRouteProgress, fromCoords, mapReady, scene, sceneProgress]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#060b16", color: "#ffffff", fontFamily: HF_FONT_SANS }}>
      <VoiceoverAudio audioFile={audioFile} />

      <div ref={containerRef} style={{ position: "absolute", width, height, inset: 0 }} />

      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(180deg, rgba(6,11,22,0.88) 0%, transparent 32%, transparent 68%, rgba(6,11,22,0.92) 100%)",
          pointerEvents: "none",
        }}
      />

      <VipAtmosphericOverlay
        variant="dark-luxury"
        accentColor={accentColor}
        sceneIndex={sceneIndex}
        totalScenes={totalScenes}
        sceneFrame={sceneFrame}
        label="TELEMETRÍA DE RUTA"
      />

      {/* Top HUD Card changing per Scene */}
      <div
        style={{
          position: "absolute",
          top: 100,
          left: 60,
          right: 60,
          display: "flex",
          flexDirection: "column",
          gap: 16,
          pointerEvents: "none",
          zIndex: 30,
        }}
      >
        <HyperFramesSceneMotion
          sceneFrame={sceneFrame}
          sceneDurationFrames={sceneDurationFrames}
          sceneIndex={sceneIndex}
          totalScenes={totalScenes}
          style={{ gap: 16 }}
        >
        <div style={{ display: "flex", justifyContent: "center" }}>
          <span
            style={{
              fontFamily: HF_FONT_MONO,
              backgroundColor: "rgba(15, 23, 42, 0.85)",
              border: `1.5px solid ${accentColor}`,
              color: "#ffffff",
              padding: "6px 18px",
              borderRadius: 999,
              fontSize: 18,
              fontWeight: 700,
              letterSpacing: "0.18em",
            }}
          >
            {scene.badge} · {scene.mode.toUpperCase()}
          </span>
        </div>

        <div style={{ fontSize: 48, fontWeight: 900, letterSpacing: "-0.025em", textAlign: "center", textShadow: "0 8px 24px rgba(0,0,0,0.65)" }}>
          {title}
        </div>

        <div
          style={{
            backgroundColor: "rgba(11, 15, 25, 0.80)",
            backdropFilter: "blur(20px)",
            WebkitBackdropFilter: "blur(20px)",
            border: `1px solid rgba(255,255,255,0.18)`,
            borderTop: `2px solid ${accentColor}`,
            borderRadius: 26,
            padding: "20px 28px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            boxShadow: "0 24px 55px rgba(0,0,0,0.58), inset 0 1px 0 rgba(255,255,255,0.14)",
          }}
        >
          <div>
            <div style={{ fontFamily: HF_FONT_MONO, fontSize: 17, color: "#94a3b8", fontWeight: 700, letterSpacing: "0.16em" }}>
              {scene.statLabel}
            </div>
            <div style={{ fontSize: 32, fontWeight: 800, marginTop: 4 }}>
              {fromName} <span style={{ color: accentColor }}>→</span> {toName}
            </div>
          </div>

          <div style={{ textAlign: "right", fontFamily: HF_FONT_MONO }}>
            <div style={{ fontSize: 34, fontWeight: 800, color: "#60a5fa", fontVariantNumeric: "tabular-nums" }}>{scene.statValue}</div>
            <div style={{ fontSize: 21, fontWeight: 700, color: "#e2e8f0", fontVariantNumeric: "tabular-nums" }}>⏱ {etaLabel}</div>
          </div>
        </div>
        </HyperFramesSceneMotion>
      </div>

      <Subtitles
        words={words}
        script={script}
        durationInSeconds={durationInSeconds}
        variant="bottom-pill"
        accentColor="#60a5fa"
      />
      <WatermarkOverlay watermark={watermark} />
    </AbsoluteFill>
  );
};
