---
name: explainer-3d
description: Vertical 1080x1920 3D explainer scene with stylized geometric forms, soft lighting, smooth camera orbit/dolly, and bottom captions.
---

# Explainer 3D (`Explainer3DComposition`)

## Cuándo usar esta skill
Úsala cuando quieras explicar conceptos abstractos, tecnología, productividad, inteligencia artificial o ciencia mediante formas 3D limpias y elegantes.

## Especificación técnica
- **Composition ID**: `Explainer3DComposition`
- **Resolución y FPS**: `1080x1920`, `30 fps`
- **Componente**: `src/compositions/Explainer3DComposition.tsx`
- **Motor 3D**: `@remotion/three` (`<ThreeCanvas>`) + `three` (`MeshStandardMaterial`, iluminación suave ambiental + direccional + punto).

## Reglas visuales y de animación
1. Escena 3D estilizada dentro de `<ThreeCanvas width={1080} height={1920}>` con sombras suaves y geometrías limpias (`torus`, `icosahedron`, `octahedron`, `cylinder`, `box`).
2. Movimiento continuo de cámara (`camera.position` interpolado con `useCurrentFrame()`, sin `useFrame` de R3F para mantener determinismo cuadro a cuadro).
3. Tarjeta superior con kicker y título, y subtítulos inferiores sincronizados palabra a palabra.

## Esquema de Props (`Explainer3DProps`)
```json
{
  "title": "Cómo funciona la IA",
  "kicker": "CONCEPTO 3D",
  "script": "Una red neuronal transforma datos en patrones claros...",
  "shapes": [
    { "kind": "icosahedron", "label": "Entrada", "color": "#38bdf8" },
    { "kind": "torus", "label": "Proceso", "color": "#a855f7" },
    { "kind": "octahedron", "label": "Salida", "color": "#22c55e" }
  ],
  "durationInSeconds": 10,
  "words": []
}
```
