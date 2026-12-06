---
name: graph
description: Vertical 1080x1920 animated data visualization with SVG strokeDashoffset line curve or growing bars, time labels, and synchronized giant numeric counter.
---

# Graph (`GraphComposition`)

## Cuándo usar esta skill
Úsala cuando el vídeo trate sobre estadísticas, crecimiento financiero, métricas, comparativas temporales o evolución numérica.

## Especificación técnica
- **Composition ID**: `GraphComposition`
- **Resolución y FPS**: `1080x1920`, `30 fps`
- **Componente**: `src/compositions/GraphComposition.tsx`

## Reglas visuales y de animación
1. Gráfica vectorial nítida (`line` con `strokeDashoffset` animado o `bars` escalonadas con `spring`).
2. Eje temporal con etiquetas claras (`2020`, `2021`, ..., o meses/hitos).
3. Contador numérico gigante en la parte superior (`tabular-nums`) interpolado suavemente hasta `targetValue` en sincronía con la curva.
4. Subtítulos inferiores sincronizados por palabra con `edge-tts`.

## Esquema de Props (`GraphProps`)
```json
{
  "title": "Crecimiento Anual",
  "script": "En cinco años el tráfico se multiplicó por diez...",
  "chartType": "line",
  "metricLabel": "USUARIOS ACTIVOS",
  "metricPrefix": "+",
  "metricSuffix": "K",
  "targetValue": 480,
  "points": [
    { "label": "2021", "value": 45 },
    { "label": "2022", "value": 110 },
    { "label": "2023", "value": 230 },
    { "label": "2024", "value": 360 },
    { "label": "2025", "value": 480 }
  ],
  "accentColor": "#38bdf8",
  "durationInSeconds": 10,
  "words": []
}
```
