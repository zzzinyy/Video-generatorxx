---
name: what-happens-if
description: Vertical 1080x1920 POV survival & science explainer with Gemini chronological stage planning, elapsed time HUD, green-to-red blinking danger bar, custom stage photo/video upload, and vocal ducking tension music.
---

# What Happens If (`WhatHappensIf`)

## Cuándo usar esta skill
Úsala para historias virales POV en segunda persona ("¿Qué pasaría si...?") de supervivencia, física extrema, medicina o escenarios límite por etapas cronológicas.

## Especificación técnica
- **Composition ID**: `WhatHappensIf`
- **Resolución y FPS**: `1080x1920`, `30 fps`
- **Planificador**: `POST /api/what-happens-if` en `server/whatHappensIfPlanner.ts` usando `GEMINI_API_KEY` de `.env.local` (5-6 etapas con `narration`, `timeLabel`, `dangerLevel`, `imagePrompt` 9:16 POV en inglés).
- **Multimedia por etapa**: `POST /api/stage-media` permite subir imágenes `.png/.jpg` o clips `.mp4` generados en Perchance/Creen AI, con respaldo procedural POV automático si no hay imagen subida.
- **Elementos clave**:
  - HUD superior animado con reloj de tiempo transcurrido (`timeLabel`) y barra de Peligro/Estado Vital (verde -> amarillo -> rojo parpadeante).
  - Zoom lento POV + ligera vibración de cámara cuando `dangerLevel >= 72`.
  - Música de tensión con ducking (`GlobalVipAudio`) y subtítulos grandes centrados.
