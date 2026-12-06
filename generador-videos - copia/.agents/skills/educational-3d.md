---
name: educational-3d
description: Vertical 1080x1920 3D cartoon-infographic explainer with stepped cel-shaded MeshToonMaterial + dark outlines, 6-15 distinct consecutive cutaway/exterior/aerial scenes, animated side gauges, red/blue force arrows, fail/success/rewind stamps, and bold yellow/red top banners.
---

# Educational 3D (`Educational3DComposition`)

## Cuándo usar esta skill
Úsala para vídeos educativos tipo infografía 3D viral paso a paso (estilo submarino / volcán): cómo funciona un volcán, un submarino, un motor, una célula o el núcleo terrestre, con múltiples escenas consecutivas sin bucles estáticos.

## Especificación técnica
- **Composition ID**: `Educational3DComposition`
- **Resolución y FPS**: `1080x1920`, `30 fps`
- **Componente**: `src/compositions/Educational3DComposition.tsx`
- **Director**: `server/sceneDirector.ts` (`buildEducationalScenesPlan`)

## Reglas visuales y de animación
1. **Estética 3D Cartoon / Cel-Shading**: `MeshToonMaterial` con `gradientMap` escalonado + bordes negros marcados (`BackSide` outlines) y colores vibrantes.
2. **6 a 15 escenas distintas consecutivas (`scenes`)**: Progresión narrativa sin bucles repetitivos (ej. volcán: plano general exterior en el valle -> corte transversal subterráneo con magma subiendo -> medidor de presión y grietas -> rebobinado de fallo -> erupción con rocas y humo -> río de lava -> resultado final aéreo).
3. **Cortes transversales reales (`cutawayAmount`)**: Secciones abiertas que muestran capas internas, tanques de lastre, reactores, pistones, cámaras magmáticas o mitocondrias.
4. **Elementos gráficos superpuestos**:
   - Medidores laterales animados (`gauge`).
   - Flechas rojas/azules de fuerza y flujo (`arrows`).
   - Sellos animados de fallo (`✗`), éxito (`✓`) y rebobinado (`⏪` con efecto scanline).
   - Rótulos superiores amarillo/rojo con contorno negro grueso.
5. **Subtítulos inferiores**: Sincronizados palabra por palabra con `edge-tts`.
