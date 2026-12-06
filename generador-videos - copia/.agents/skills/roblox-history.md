---
name: roblox-history
description: Upgraded 3D Roblox-style vertical narrative engine (1080x1920, 30fps, <= 58s Shorts) ALWAYS IN ENGLISH with 15-18 rapid scenes, subgenres (fantasy_powers & creepy_rules), Three.js articulated R6 characters, giant horror entities, atmospheric fogExp2/neon lighting, and dynamic cameras.
---

# Roblox History 3D Engine (`RobloxStoryComposition`)

## REGLA OBLIGATORIA DE IDIOMA Y DURACIÓN
- **SIEMPRE EN INGLÉS**: Guion, voz en off (`en-US-AndrewNeural` / `en-US-AndrewMultilingualNeural` / `en-US-BrianNeural` / `en-US-AvaMultilingualNeural`) y subtítulos centrados de **1–2 palabras** (`variant="roblox-pop"`, blanco con contorno negro grueso) van **exclusivamente en inglés**.
- **RITMO YOUTUBE SHORTS**: **15 a 18 escenas rápidas** (cortes cada ~2–3s) y duración total **<= 58 segundos**, cerrando siempre con cliffhanger.

## Especificación técnica
- **Composition ID**: `RobloxStoryComposition` (`styleId: "roblox-story"`)
- **Ruta API de guion/escenas**: `POST /api/roblox-episode` (y `POST /api/enhance-script` con `subgenre`)
- **Resolución y FPS**: `1080x1920`, `30 fps`
- **Módulos**:
  - `src/compositions/RobloxStoryComposition.tsx`
  - `src/compositions/roblox/RobloxAvatar.tsx`
  - `src/compositions/roblox/RobloxEnvironments.tsx`
  - `server/sceneDirector.ts` (`buildRobloxScenesPlan`)
  - `server/scriptEnhancer.ts`

## Subgéneros (`subgenre`)
1. **`fantasy_powers` (Fantasía y Poderes):** Gremios de mineros (`miner_helmet`, `pickaxe`, `crystal`), cuevas oscuras y templos con luces de neón (`dark_cave`, `crystal_temple`), cristales elementales rotando, portal dimensional y despertar de poderes (`floating_power`, `glowing_eyes`, auras morado/cian/naranja).
2. **`creepy_rules` (Terror y Reglas Extrañas):** Pueblo en ladera con niebla (`hill_town`), suéter de rayas rojas y negras (`striped_sweater`), guantes blancos (`white_gloves`), gafas (`glasses`), reloj en plaza, árboles cónicos, entidad gigante en la colina (`hill_waver_entity`), dedos gigantes asomando detrás de las casas (`edge_giant_hands`) y revelación gigante (`giant_reveal_eyes`).

## Modelos 3D, Cámaras y Expresiones
- **Expresiones (`RobloxExpression`)**: `smile`, `worried`, `terrified`, `crying`, `glowing_eyes`, `shocked`, `scared`, `angry`, `screaming`, `sad`, `neutral`.
- **Acciones (`RobloxAction`)**: `waving`, `running`, `kneeling`, `trembling`, `floating_power`, `walk`, `jump`, `surprised`, `turnHead`, `talk`, `cheer`, `idle`.
- **Cámaras (`RobloxCameraShot`)**: `hero_low_angle`, `giant_reveal_tilt`, `dramatic_zoom`, `shake_impact`, `wide`, `closeup`, `over-shoulder`, `aerial`, `low-angle`, `side-track`.
