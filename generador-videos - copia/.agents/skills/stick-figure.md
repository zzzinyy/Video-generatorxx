---
name: stick-figure
description: Vertical 1080x1920 2D articulated SVG stick-figure explainer with facial expressions, illustrated background, and bold word-by-word captions.
---

# Stick Figure (`StickFigureComposition`)

## Cuándo usar esta skill
Úsala para storytelling rápido, explicaciones didácticas cercanas, consejos cotidianos o narrativa con humor visual en 2D.

## Especificación técnica
- **Composition ID**: `StickFigureComposition`
- **Resolución y FPS**: `1080x1920`, `30 fps`
- **Componente**: `src/compositions/StickFigureComposition.tsx`

## Reglas visuales y de animación
1. Personaje 2D articulado en SVG (cabeza expresiva, torso, brazos y piernas con articulaciones suaves gobernadas por `useCurrentFrame()`).
2. Expresiones faciales dinámicas (`neutral`, `happy`, `surprised`, `thinking`, `determined`) + accesorios contextuales (`idea`, `chart`, `warning`, `heart`, `rocket`).
3. Fondo ilustrado por tema (`sunrise`, `studio`, `night`, `blueprint`).
4. Subtítulos grandes palabra por palabra centrados/bajos con resaltado activo sincronizado con `words`.

## Esquema de Props (`StickFigureProps`)
```json
{
  "title": "El secreto de la constancia",
  "script": "Todos empezamos dudando hasta que damos el primer paso...",
  "sceneTheme": "studio",
  "beats": [
    { "text": "Dudar al empezar es normal", "mood": "thinking", "prop": "idea" },
    { "text": "Pero dar un paso cambia todo", "mood": "determined", "prop": "rocket" }
  ],
  "durationInSeconds": 10,
  "words": []
}
```
