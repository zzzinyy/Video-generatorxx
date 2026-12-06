---
name: cartoon-series
description: Vertical 1080x1920 full-screen interactive 2D comic series with thick 4.5px black outlines, 16 full-screen environments, articulated poses & persistent bruised-eye state, dynamic camera zooms/shakes, spring cards, multi-voice edge-tts, thick-stroke karaoke subtitles, and final A vs B split vote.
---

# Cartoon Series (`CartoonSeries`)

## Cuándo usar esta skill
Úsala para series diarias interactivas a pantalla completa (`1080x1920`) con humor físico, ritmo frenético de 55–58 segundos para Shorts, consecuencias de la votación del público de ayer y votación final `OPCIÓN A vs OPCIÓN B`.

## Especificación técnica
- **Composition ID**: `CartoonSeries`
- **Resolución y FPS**: `1080x1920` (100% pantalla completa sin marcos exteriores), `30 fps`.
- **Planificador**: `POST /api/cartoon-episode` en `server/cartoonEpisodePlanner.ts` usando `GEMINI_API_KEY` de `.env.local` para devolver 16–18 cortes rápidos (`2-3s` cada uno, `8-14` palabras por frase, `cameraZoom`, estado persistente `bruisedEye`, penúltima escena `community_scoreboard` y cierre `OPCIÓN A vs OPCIÓN B`).
- **Audio multi-voz**: `generateCartoonMultiVoiceover` en `scripts/tts.ts` asigna voces neuronales distintas a `narrator`, `protagonist`, `mentor`, `girl`, `rival` y `grandma`.
- **Motor SVG 1080x1920**: `src/components/cartoon/CartoonStageSvg.tsx` y `src/compositions/CartoonSeries.tsx` dibujan con contorno `4.5px` los 16 escenarios completos, personajes articulados, tarjetas superiores (`bank_phone`, `official_document`, `push_notification`, `viral_tiktok_phone`, `alarm_clock`, `weight_scale`, `skill_bars_rpg`, `community_scoreboard`), cámara dinámica (`normal`, `zoom_in`, `extreme_closeup`, `shake`) y subtítulos karaoke en `bottom: 230px` con `-webkit-text-stroke: 6px #000`.
