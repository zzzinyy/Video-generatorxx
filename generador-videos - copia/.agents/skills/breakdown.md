---
name: breakdown
description: Vertical 1080x1920 2.5D/conceptual breakdown with 6-15 consecutive scenes, automatic hardware vs conceptual adaptation, literal thematic SVG icons per sentence, and non-truncating adaptive cards.
---

# Breakdown (`BreakdownComposition`)

## Cuándo usar esta skill
Úsala tanto para despieces de hardware/productos (smartphone, motor, batería) como para análisis conceptuales (economía, leyes, impuestos, vivienda, seguridad, historia) divididos en bloques visuales claros.

## Especificación técnica
- **Composition ID**: `BreakdownComposition`
- **Resolución y FPS**: `1080x1920`, `30 fps`
- **Componente**: `src/compositions/BreakdownComposition.tsx`
- **Director**: `server/sceneDirector.ts` (`buildBreakdownScenesPlan`)

## Reglas visuales y de animación
1. **Adaptación automática Hardware vs Conceptual**:
   - Si el tema es físico/hardware (`isHardwareBreakdownTopic`), muestra placas 2.5D con iconos técnicos.
   - Si el tema es abstracto, social, histórico o económico (`isConceptual: true`), sustituye las placas de hardware por bloques conceptuales con ilustraciones vectoriales literales (`SemanticVectorIcon`: monedas, candados, balanzas, casas, leyes, etc.).
2. **Cero cortes de palabras**: Los títulos y tarjetas adaptan su tamaño de fuente dinámicamente y permiten saltos de línea limpios (`overflowWrap: "break-word"`), sin cortar nunca palabras a la mitad.
3. **6 a 15 escenas consecutivas**: Alterna vista compacta, expansión completa, foco individual por bloque, flujo interno y resultado final.
