---
name: minimalistic-graphics
description: Vertical 1080x1920 minimalist motion graphics with pure black background, crisp white typography, and spring-animated geometric dots or bars.
---

# Minimalistic Graphics (`MinimalisticGraphics`)

## Cuándo usar esta skill
Úsala cuando el usuario pida un vídeo minimalista, elegante, filosófico, de frases de alto impacto o datos clave sobre fondo negro puro.

## Especificación técnica
- **Composition ID**: `MinimalisticGraphics`
- **Resolución y FPS**: `1080x1920`, `30 fps`
- **Componente**: `src/compositions/MinimalisticGraphics.tsx`
- **Idioma**: Español (o el del guion proporcionado), voz `es-ES-AlvaroNeural` o `es-ES-ElviraNeural`.

## Reglas visuales y de animación
1. Fondo negro puro (`#000000`) sin ruido ni gradientes recargados.
2. Tipografía blanca (`#FFFFFF`) de alto contraste con jerarquía clara (título, puntos clave y subtítulos sincronizados).
3. Geometría minimalista (`dots`, `bars` o `orbit`) animada con `spring()` de Remotion (`damping: 14, stiffness: 110`) sincronizada con el ritmo de la narración.
4. Subtítulos limpios en el tercio inferior sincronizados con `words`.

## Esquema de Props (`MinimalisticGraphicsProps`)
```json
{
  "title": "Menos es más",
  "subtitle": "La regla del enfoque",
  "script": "Cuando eliminas el ruido, cada segundo cobra sentido...",
  "visualMode": "bars",
  "keyPoints": ["Claridad", "Ritmo", "Precisión"],
  "accentColor": "#FFFFFF",
  "durationInSeconds": 10,
  "words": []
}
```
