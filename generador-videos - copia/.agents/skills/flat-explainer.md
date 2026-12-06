---
name: flat-explainer
description: Vertical 1080x1920 flat sticker infographic explainer with warm cream paper background (#FAF3DD), stop-motion paper texture, rotating sunburst transitions, multi-object choreographed SVG sticker scenes with facial micro-expressions, magnifying glass scan, impact stamps, organic Spain regional map, corporate party badges, animated counters, karaoke spring subtitles, interactive A/B/C poll card, and viral closing card.
---

# Flat Explainer (`FlatExplainerComposition`)

## Cuándo usar esta skill
Úsala para vídeos explicativos virales de actualidad, economía, sociedad, leyes, logística, historia o divulgación clara con estética plana editorial de pegatinas vectoriales.

## Especificación técnica
- **Composition ID**: `FlatExplainerComposition`
- **Resolución y FPS**: `1080x1920`, `30 fps`
- **Componente principal**: `src/compositions/FlatExplainerComposition.tsx`
- **Escenario multi-objeto**: `src/components/flat/FlatSceneStage.tsx`
- **Capa de SFX y música ambiental**: `src/components/flat/FlatAudioLayer.tsx`
- **Biblioteca SVG Sticker**: `src/components/flat/FlatStickerLibrary.tsx`
- **Director semántico literal**: `server/flatExplainerDirector.ts` -> `buildFlatExplainerScenesPlan` en `server/sceneDirector.ts`

## Reglas visuales y de animación
1. **Fondo papel crema (`#FAF3DD`), Stop-Motion y Transiciones *Sunburst***:
   - Textura stop-motion orgánica (`feTurbulence` + micro-desplazamiento cada 5 fotogramas).
   - Transición radial breve de `0.35s` con rayos naranja/crema y sonido `whoosh` al pasar de la intro al punto 1 y antes del resumen final.
2. **Encabezado superior fijo y Subtítulos Karaoke Dinámicos**:
   - Limpieza automática de `**`, `#`, `*` antes de renderizar o locutar.
   - Tipografía negra extra-gruesa con la palabra clave (`highlightedKeyword`) destacada dentro de un rectángulo rojo (`#E63926`).
   - Subtítulos `flat-highlight` con micro-rebote `spring` en la palabra pronunciada (recuadro rojo `#E63926`), palabras pasadas en negro (`#111111`) y siguientes ligeramente difuminadas.
3. **Coreografía multi-objeto, micro-expresiones, lupa y sellos de impacto**:
   - Alternancia automática entre `diagonal-flow`, `horizontal-compare`, `hero-counter-top` y `feature-card-list`, con zoom progresivo en cada escena.
   - **Contadores numéricos**: tarjetas blancas con borde negro que cuentan rápido desde `0` hasta cifras, porcentajes o precios (`0€`, `40%`, `20.000`).
   - **Sellos de impacto**: sello rojo `PROHIBIDO` o `X` gruesa cayendo sobre el icono con vibración de cámara ante prohibiciones o caídas.
   - **Micro-expresiones y Lupa**: personajes `pawn-*` con cara de alerta + `!` rojo ante crisis/problemas o sonrisa amplia + destellos verdes ante mejoras; lupa SVG animada recorriendo documentos o mapas (`spain-map`).
4. **Audio SFX, Encuesta Interactiva, Resumen limpio y Cierre viral**:
   - Música ambiental al `8%` + `pop` / `whoosh` y sincronización real a `edge-tts` con margen de cola para no cortar la última frase.
   - Escena `"En resumen:"` (`summary-grid`) con 4 etiquetas completas (<= 3 palabras) e iconos únicos; tarjeta encuesta `poll-card` (`A: Sí`, `B: No`, `C: Depende`) con cursor vectorial haciendo clic; y pantalla final `closing-card` con el título limpio del tema completo.
