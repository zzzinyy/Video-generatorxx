---
name: map-route
description: Vertical 1080x1920 minimalist 3D-tilted MapLibre map with an animated blue route between two coordinates and a distance/ETA indicator.
---

# Map Route (`MapRouteComposition`)

## Cuándo usar esta skill
Úsala para trayectos, viajes, logística, envíos, rutas aéreas/terrestres o historias geográficas entre dos ubicaciones.

## Especificación técnica
- **Composition ID**: `MapRouteComposition`
- **Resolución y FPS**: `1080x1920`, `30 fps`
- **Componente**: `src/compositions/MapRouteComposition.tsx`
- **Librería**: `maplibre-gl` con cámara inclinada en 3D (`pitch: 54`, `preserveDrawingBuffer: true`, `interactive: false`, `fadeDuration: 0`).

## Reglas visuales y de animación
1. Mapa minimalista oscuro/limpio con proyección inclinada en 3D.
2. Ruta azul brillante (`#3b82f6` con halo luminoso) trazada progresivamente desde `fromCoords` hasta `toCoords` usando `useCurrentFrame()`.
3. Marcadores de origen y destino animados con pulso suave.
4. Tarjeta flotante superior con indicador de distancia (`distanceLabel`) y tiempo estimado (`etaLabel`).
5. Respaldo vectorial SVG automático si los tiles externos de red tardan o están desconectados, garantizando 0 bloqueos en render.

## Esquema de Props (`MapRouteProps`)
```json
{
  "title": "Ruta Madrid - París",
  "script": "Más de mil doscientos kilómetros separan ambas capitales...",
  "fromName": "Madrid",
  "toName": "París",
  "fromCoords": [-3.7038, 40.4168],
  "toCoords": [2.3522, 48.8566],
  "distanceLabel": "1.275 km",
  "etaLabel": "2h 05m",
  "durationInSeconds": 10,
  "words": []
}
```
