---
name: chat-story
description: Vertical 1080x1920 realistic WhatsApp / iMessage mobile chat dialogue video with dual neural edge-tts voices, custom contact avatar & name, online/typing status, light/dark themes, bouncing 3-dot typing indicator, blue double checks, auto-scroll, and pop notification SFX.
---

# Chat Story (`ChatStoryComposition`)

## Cuándo usar esta skill
Úsala para historias virales en formato conversación real de móvil (drama, curiosidades contadas en diálogo, datos sorprendentes entre dos personas o casos de suspense).

## Especificación técnica
- **Composition ID**: `ChatStoryComposition`
- **Resolución y FPS**: `1080x1920`, `30 fps`
- **Componente principal**: `src/compositions/ChatStoryComposition.tsx`
- **Audio dual**: `generateDialogueVoiceover` en `scripts/tts.ts` alternando dos voces neuronales distintas (`voiceMe` / `voiceOther`) y efecto `pop.wav` al llegar cada burbuja.
- **Elementos clave**:
  - Barra superior fija con flecha de retorno, avatar circular editable (imagen subida o retrato ilustrado por defecto), nombre del contacto y estado dinámico `"en línea"` / `"escribiendo..."`.
  - Patrón sutil de chat compatible con modo claro y modo oscuro (`themeMode`).
  - Burbujas animadas con hora, doble check azul en enviados y burbuja de tres puntos rebotando durante `0.6s` antes de las respuestas clave, con desplazamiento automático fluido hacia arriba.
