import {
  CartoonBackground,
  CartoonCameraMotion,
  CartoonCameraZoom,
  CartoonCrowdShoutout,
  CartoonExpression,
  CartoonFinalVote,
  CartoonFraming,
  CartoonInteractivePropType,
  CartoonOnomatopoeia,
  CartoonOutfit,
  CartoonPose,
  CartoonPropItem,
  CartoonScene,
  CartoonSecondaryActor,
  CartoonSeriesConfig,
  CartoonSfx,
  CartoonSpeaker,
} from "../src/types/video";
import { callAITextPrompt, extractJsonObject, hasAIKey } from "./aiDirector";
import { writeSeriesMemory } from "./ideaStudio";

export interface CartoonEpisodePlanResult {
  handle: string;
  protagonistName: string;
  jerseyColor: string;
  jerseyNumber: string;
  dayBadge: string;
  progressLabel: string;
  progressPercent: number;
  scenes: CartoonScene[];
  finalVote: CartoonFinalVote;
  crowdShoutout: CartoonCrowdShoutout;
  script: string;
  usedAI: boolean;
}

const VALID_SPEAKERS = new Set<CartoonSpeaker>([
  "narrator",
  "protagonist",
  "mentor",
  "girl",
  "rival",
  "grandma",
]);

const VALID_BACKGROUNDS = new Set<CartoonBackground>([
  "bedroom",
  "bedroom_rich",
  "bedroom_alarm",
  "stadium_pitch",
  "stadium_pitch_night",
  "living_room",
  "living_room_cozy",
  "night_street",
  "night_street_pov",
  "locker_room",
  "locker_room_pro",
  "packed_stadium",
  "packed_stadium_crowd",
  "packed_crowd",
  "sports_shop",
  "school_classroom",
  "club_gates",
  "boardroom",
  "parking_lot",
  "hedge_hiding",
  "kitchen_table",
  "hospital_room",
  "gym_training",
  "courtroom",
  "school_prom",
  "medical_scale",
  "chalkboard_class",
]);

const VALID_POSES = new Set<CartoonPose>([
  "sleeping_bed",
  "standing",
  "knocked_out_ground",
  "driving_mower",
  "riding_bike",
  "peeking_hedge",
  "diving_save",
  "on_scale",
]);

const VALID_EXPRESSIONS = new Set<CartoonExpression>([
  "neutral",
  "tired",
  "sad",
  "shocked",
  "angry",
  "crying",
  "bruised_eye",
  "blushing_hearts",
  "sick_green",
  "determined",
]);

const VALID_OUTFITS = new Set<CartoonOutfit>(["jersey", "pajamas", "bad_boy_jacket"]);

const VALID_PROPS = new Set<CartoonPropItem>([
  "none",
  "new_gloves",
  "holding_phone",
  "milk_shake",
  "whistle_bathrobe",
  "puke_splash",
  "sweat_drops",
  "dandruff",
  "sunglasses",
  "lollipop",
]);

const VALID_SECONDARY = new Set<CartoonSecondaryActor>([
  "none",
  "mentor_normal",
  "mentor_bathrobe_whistle",
  "girl_clerk",
  "rival_smug",
  "grandma",
  "security_guard",
  "board_4_members",
]);

const VALID_INTERACTIVE = new Set<CartoonInteractivePropType>([
  "none",
  "alarm_clock",
  "weight_scale",
  "skill_bars_rpg",
  "yesterday_poll_result",
  "bank_phone",
  "official_document",
  "push_notification",
  "viral_tiktok_phone",
  "social_story_phone",
  "dump_truck_balls",
  "blender_shake",
  "secret_briefcase",
  "corkboard_photos",
  "junk_food_counter",
  "community_scoreboard",
]);

const VALID_ZOOMS = new Set<CartoonCameraZoom>(["normal", "zoom_in", "extreme_closeup", "shake"]);
const VALID_FRAMINGS = new Set<CartoonFraming>(["full_scene", "medium_closeup"]);
const VALID_MOTIONS = new Set<CartoonCameraMotion>([
  "push_in_tension",
  "snap_zoom_in",
  "camera_shake",
  "pan_to_rival",
  "pov_night_ride",
  "dramatic_pull_back",
]);

function inferSceneFraming(
  rawFraming: unknown,
  speaker: CartoonSpeaker,
  pose: CartoonPose,
  expression: CartoonExpression,
  propType: CartoonInteractivePropType
): CartoonFraming {
  const explicit = String(rawFraming ?? "").trim() as CartoonFraming;
  if (VALID_FRAMINGS.has(explicit)) return explicit;

  const fullBodyAction =
    pose === "sleeping_bed" ||
    pose === "knocked_out_ground" ||
    pose === "diving_save" ||
    pose === "riding_bike" ||
    pose === "on_scale";

  const tallOverlay =
    propType === "bank_phone" ||
    propType === "viral_tiktok_phone" ||
    propType === "official_document" ||
    propType === "community_scoreboard";

  if (fullBodyAction || tallOverlay) return "full_scene";
  if (speaker !== "narrator") return "medium_closeup";
  if (expression === "angry" || expression === "shocked" || expression === "sad") {
    return "medium_closeup";
  }
  return "full_scene";
}

function inferCameraMotion(
  rawMotion: unknown,
  cameraZoom: CartoonCameraZoom,
  pose: CartoonPose,
  background: CartoonBackground,
  secondaryActor: CartoonSecondaryActor,
  propType: CartoonInteractivePropType,
  onomatopoeia: CartoonOnomatopoeia
): CartoonCameraMotion {
  const explicit = String(rawMotion ?? "").trim() as CartoonCameraMotion;
  if (VALID_MOTIONS.has(explicit)) return explicit;

  if (pose === "riding_bike" || background === "night_street" || background === "night_street_pov") {
    return "pov_night_ride";
  }
  if (
    cameraZoom === "shake" ||
    pose === "knocked_out_ground" ||
    onomatopoeia === "¡BONK!" ||
    onomatopoeia === "¡PAAM!" ||
    onomatopoeia === "¡PIIII!" ||
    onomatopoeia === "¡CRASH!"
  ) {
    return "camera_shake";
  }
  if (
    cameraZoom === "extreme_closeup" ||
    propType === "bank_phone" ||
    propType === "viral_tiktok_phone" ||
    propType === "official_document" ||
    propType === "alarm_clock"
  ) {
    return "snap_zoom_in";
  }
  if (secondaryActor === "rival_smug" || secondaryActor === "mentor_normal") {
    return "pan_to_rival";
  }
  if (
    background === "packed_stadium" ||
    background === "packed_stadium_crowd" ||
    background === "club_gates" ||
    pose === "diving_save"
  ) {
    return "dramatic_pull_back";
  }
  return "push_in_tension";
}

const MOTION_ROTATION: CartoonCameraMotion[] = [
  "push_in_tension",
  "snap_zoom_in",
  "pan_to_rival",
  "dramatic_pull_back",
  "camera_shake",
];

function enforceCinematicVariety(scenes: CartoonScene[]): CartoonScene[] {
  return scenes.map((scene, idx) => {
    if (idx === 0) return scene;
    const prev = scenes[idx - 1];

    let framing = scene.framing || "full_scene";
    const pose = scene.protagonistState.pose;
    const propType = scene.interactiveProp.type;
    const lockedFull =
      pose === "sleeping_bed" ||
      pose === "knocked_out_ground" ||
      pose === "diving_save" ||
      pose === "riding_bike" ||
      propType === "bank_phone" ||
      propType === "viral_tiktok_phone" ||
      propType === "official_document" ||
      propType === "community_scoreboard";

    if (framing === prev.framing && !lockedFull) {
      framing = prev.framing === "medium_closeup" ? "full_scene" : "medium_closeup";
    }

    let cameraMotion = scene.cameraMotion || "push_in_tension";
    if (cameraMotion === prev.cameraMotion) {
      cameraMotion =
        MOTION_ROTATION.find((m) => m !== prev.cameraMotion && (m !== "pan_to_rival" || framing === "full_scene")) ||
        "push_in_tension";
    }

    // Ensure pan_to_rival never clips awkwardly inside a narrow closeup
    if (cameraMotion === "pan_to_rival" && framing === "medium_closeup") {
      framing = "full_scene";
    }

    scene.framing = framing;
    scene.cameraMotion = cameraMotion;
    return scene;
  });
}

const VALID_ONOMATOPEIAS = new Set<CartoonOnomatopoeia>([
  "none",
  "¡PAAM!",
  "¡BONK!",
  "¡PLOF!",
  "¡PFFFT!",
  "¡PUAJ!",
  "¡CRASH!",
  "¡PIIII!",
  "¡SQUEAK!",
  "¡PARADÓN!",
]);

const VALID_SFX = new Set<CartoonSfx>([
  "none",
  "alarm_beep",
  "bonk",
  "splash_puke",
  "whistle",
  "lawnmower",
  "cash_register",
  "glass_break",
  "crowd_cheer",
  "level_up",
]);

function pickEnum<T extends string>(val: unknown, valid: Set<T>, fallback: T): T {
  const s = String(val ?? "").trim() as T;
  return valid.has(s) ? s : fallback;
}

function sanitizeCartoonScenes(rawScenes: unknown[]): CartoonScene[] {
  let bruisedActive = false;

  const sanitized = rawScenes.slice(0, 15).map((raw, idx) => {
    const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, any>;
    const pState = (r.protagonistState && typeof r.protagonistState === "object"
      ? r.protagonistState
      : {}) as Record<string, any>;
    const iProp = (r.interactiveProp && typeof r.interactiveProp === "object"
      ? r.interactiveProp
      : {}) as Record<string, any>;

    const rawProps = Array.isArray(pState.props) ? pState.props : ["none"];
    const props = rawProps
      .map((p) => pickEnum(p, VALID_PROPS, "none"))
      .filter((p, i, arr) => arr.indexOf(p) === i)
      .slice(0, 3);
    if (props.length === 0) props.push("none");

    const speaker = pickEnum(r.speaker, VALID_SPEAKERS, "narrator");
    const pose = pickEnum(pState.pose, VALID_POSES, "standing");
    const expression = pickEnum(pState.expression, VALID_EXPRESSIONS, "neutral");
    const background = pickEnum(r.background, VALID_BACKGROUNDS, "stadium_pitch_night");
    const cameraZoom = pickEnum(r.cameraZoom, VALID_ZOOMS, "normal");
    const secondaryActor = pickEnum(r.secondaryActor, VALID_SECONDARY, "none");
    const propType = pickEnum(iProp.type, VALID_INTERACTIVE, "none");
    const onomatopoeia = pickEnum(r.comicOnomatopoeia, VALID_ONOMATOPEIAS, "none");
    const sfx = pickEnum(r.sfx, VALID_SFX, "none");

    if (
      pState.bruisedEye === true ||
      expression === "bruised_eye" ||
      pose === "knocked_out_ground" ||
      onomatopoeia === "¡BONK!" ||
      onomatopoeia === "¡PAAM!" ||
      sfx === "bonk"
    ) {
      bruisedActive = true;
    }

    const narration = String(r.narration || "Hoy toca darlo todo en el entrenamiento.").trim();

    return {
      id: `cartoon-scene-${idx + 1}`,
      durationSec: 2.8,
      speaker,
      narration,
      background,
      cameraZoom,
      cameraMotion: inferCameraMotion(
        r.cameraMotion,
        cameraZoom,
        pose,
        background,
        secondaryActor,
        propType,
        onomatopoeia
      ),
      framing: inferSceneFraming(r.framing, speaker, pose, expression, propType),
      protagonistState: {
        pose,
        expression,
        outfit: pickEnum(pState.outfit, VALID_OUTFITS, "jersey"),
        props,
        bruisedEye: bruisedActive,
      },
      secondaryActor,
      interactiveProp: {
        type: propType,
        title: String(iProp.title || "").slice(0, 42),
        value: String(iProp.value || "").slice(0, 38),
        deltaText: String(iProp.deltaText || "").slice(0, 36),
        stampText: iProp.stampText ? String(iProp.stampText).slice(0, 22) : undefined,
        items: Array.isArray(iProp.items) ? iProp.items.map(String).slice(0, 5) : undefined,
      },
      comicOnomatopoeia: onomatopoeia,
      sfx,
      spokenWordCount: Math.max(4, narration.split(/\s+/).filter(Boolean).length),
    };
  });

  return enforceCinematicVariety(sanitized);
}

function buildFallbackEpisode(cfg: CartoonSeriesConfig): CartoonEpisodePlanResult {
  const name = cfg.protagonistName.trim() || "Axel";
  const handle = cfg.handle?.trim() || "@elmurodelfilial";
  const yesterday = cfg.yesterdayWinner.trim() || "Madrugar a las 6 con Manolo";
  const premise = cfg.premise.trim() || "subir al primer equipo en 45 días";
  const jerseyColor = cfg.jerseyColor || "#84cc16";
  const jerseyNumber = cfg.jerseyNumber || "13";

  const rawScenes: CartoonScene[] = [
    {
      id: "cs-1",
      durationSec: 2.8,
      speaker: "narrator",
      narration: `Son las seis en punto y ${name} no ha pegado ojo en toda la noche.`,
      background: "bedroom",
      cameraZoom: "zoom_in",
      protagonistState: { pose: "sleeping_bed", expression: "tired", outfit: "pajamas", props: ["none"] },
      secondaryActor: "none",
      interactiveProp: { type: "alarm_clock", title: "HOY: A LAS 6", value: "06:00", deltaText: "LUN" },
      comicOnomatopoeia: "¡PIIII!",
      sfx: "alarm_beep",
    },
    {
      id: "cs-2",
      durationSec: 2.9,
      speaker: "mentor",
      narration: "¡Arriba ahora mismo! Ayer votasteis madrugar y aquí empieza el infierno.",
      background: "bedroom",
      cameraZoom: "shake",
      protagonistState: { pose: "sleeping_bed", expression: "shocked", outfit: "pajamas", props: ["sweat_drops"] },
      secondaryActor: "mentor_bathrobe_whistle",
      interactiveProp: { type: "yesterday_poll_result", title: "MÁS VOTADO AYER", value: yesterday.slice(0, 26), deltaText: "1.134 VOTOS" },
      comicOnomatopoeia: "¡PIIII!",
      sfx: "whistle",
    },
    {
      id: "cs-3",
      durationSec: 2.8,
      speaker: "narrator",
      narration: "Noventa y nueve kilos en la báscula y ni titular en el filial.",
      background: "locker_room",
      cameraZoom: "normal",
      protagonistState: { pose: "on_scale", expression: "sad", outfit: "jersey", props: ["new_gloves"] },
      secondaryActor: "none",
      interactiveProp: { type: "weight_scale", title: "BÁSCULA CLUB", value: "99.0 KG", deltaText: "-1.0 KG META" },
      comicOnomatopoeia: "none",
      sfx: "level_up",
    },
    {
      id: "cs-4",
      durationSec: 3.0,
      speaker: "protagonist",
      narration: `Si no llego a ${premise}, pierdo la casa y todo se acaba.`,
      background: "stadium_pitch",
      cameraZoom: "normal",
      protagonistState: { pose: "standing", expression: "angry", outfit: "jersey", props: ["new_gloves"] },
      secondaryActor: "mentor_normal",
      interactiveProp: { type: "none", title: "", value: "", deltaText: "" },
      comicOnomatopoeia: "none",
      sfx: "none",
    },
    {
      id: "cs-5",
      durationSec: 2.9,
      speaker: "narrator",
      narration: "Le meten un gol facilísimo, patea el balón rabioso... ¡y directo a la cara!",
      background: "stadium_pitch",
      cameraZoom: "shake",
      protagonistState: { pose: "knocked_out_ground", expression: "bruised_eye", outfit: "jersey", props: ["new_gloves"], bruisedEye: true },
      secondaryActor: "rival_smug",
      interactiveProp: { type: "none", title: "", value: "", deltaText: "" },
      comicOnomatopoeia: "¡BONK!",
      sfx: "bonk",
    },
    {
      id: "cs-6",
      durationSec: 2.8,
      speaker: "rival",
      narration: "Seis millones de visitas riéndose de ti en directo, menudo cono eres.",
      background: "stadium_pitch",
      cameraZoom: "zoom_in",
      protagonistState: { pose: "knocked_out_ground", expression: "bruised_eye", outfit: "jersey", props: ["holding_phone"], bruisedEye: true },
      secondaryActor: "rival_smug",
      interactiveProp: {
        type: "viral_tiktok_phone",
        title: "@dylan.rival",
        value: "6.0M visitas",
        deltaText: "1.4M likes",
        items: ["@el_pibe: menudo cono 😂", "@futbol99: directo al poste 💀", "@sara_gol: pobre chaval"],
      },
      comicOnomatopoeia: "none",
      sfx: "glass_break",
    },
    {
      id: "cs-7",
      durationSec: 3.1,
      speaker: "grandma",
      narration: "Cariño, llegó otra carta del juzgado: noventa días para pagar o desahucio.",
      background: "living_room",
      cameraZoom: "normal",
      protagonistState: { pose: "standing", expression: "sad", outfit: "jersey", props: ["new_gloves"], bruisedEye: true },
      secondaryActor: "grandma",
      interactiveProp: {
        type: "official_document",
        title: "AVISO DE DESAHUCIO",
        value: "Deuda pendiente: 2.700 €",
        deltaText: "Plazo límite para pagar",
        stampText: "90 DÍAS",
      },
      comicOnomatopoeia: "¡PLOF!",
      sfx: "level_up",
    },
    {
      id: "cs-8",
      durationSec: 2.9,
      speaker: "narrator",
      narration: "Abre el banco temblando y solo le quedan cuarenta y nueve euros disponibles.",
      background: "kitchen_table",
      cameraZoom: "extreme_closeup",
      protagonistState: { pose: "standing", expression: "shocked", outfit: "jersey", props: ["holding_phone"], bruisedEye: true },
      secondaryActor: "none",
      interactiveProp: {
        type: "bank_phone",
        title: "MI BANCO",
        value: "49,87 €",
        deltaText: "-2.700 € Alquiler",
        items: ["Propinas pizzería|+42,00 €", "Farmacia abuela|-18,40 €", "Guantes 2ª mano|-9,99 €", "Alquiler pendiente|-2.700,00 €"],
      },
      comicOnomatopoeia: "none",
      sfx: "cash_register",
    },
    {
      id: "cs-9",
      durationSec: 3.0,
      speaker: "narrator",
      narration: "Sale a repartir pizzas bajo la noche en bici vieja sin rendirse jamás.",
      background: "night_street",
      cameraZoom: "zoom_in",
      protagonistState: { pose: "riding_bike", expression: "tired", outfit: "jersey", props: ["sweat_drops"], bruisedEye: true },
      secondaryActor: "none",
      interactiveProp: {
        type: "push_notification",
        title: "Real Polígono CF",
        value: "El filial desaparece en 90 días. Solo siguen quienes suban al 1er equipo.",
        deltaText: "ahora",
      },
      comicOnomatopoeia: "none",
      sfx: "none",
    },
    {
      id: "cs-11",
      durationSec: 2.9,
      speaker: "narrator",
      narration: "Escondido tras el seto descubre un coche negro y un maletín sospechoso.",
      background: "hedge_hiding",
      cameraZoom: "zoom_in",
      protagonistState: { pose: "peeking_hedge", expression: "shocked", outfit: "jersey", props: ["sweat_drops"], bruisedEye: true },
      secondaryActor: "mentor_bathrobe_whistle",
      interactiveProp: { type: "secret_briefcase", title: "TOP SECRET", value: "MALETÍN", deltaText: "DIRECTIVA" },
      comicOnomatopoeia: "¡PFFFT!",
      sfx: "lawnmower",
    },
    {
      id: "cs-12",
      durationSec: 2.8,
      speaker: "narrator",
      narration: "En la sala de juntas firman el contrato de dos mil euros al mes.",
      background: "boardroom",
      cameraZoom: "normal",
      protagonistState: { pose: "standing", expression: "determined", outfit: "jersey", props: ["none"], bruisedEye: true },
      secondaryActor: "board_4_members",
      interactiveProp: {
        type: "official_document",
        title: "CONTRATO PRIMER EQUIPO",
        value: "Salario base: 2.000 €/mes",
        deltaText: "Solo 1 plaza libre",
        stampText: "URGENTE",
      },
      comicOnomatopoeia: "none",
      sfx: "level_up",
    },
    {
      id: "cs-13",
      durationSec: 2.9,
      speaker: "narrator",
      narration: "Vuela por toda la escuadra y saca un paradón imposible frente a todos.",
      background: "stadium_pitch",
      cameraZoom: "shake",
      protagonistState: { pose: "diving_save", expression: "determined", outfit: "jersey", props: ["new_gloves"], bruisedEye: true },
      secondaryActor: "rival_smug",
      interactiveProp: { type: "none", title: "", value: "", deltaText: "" },
      comicOnomatopoeia: "¡PARADÓN!",
      sfx: "crowd_cheer",
    },
    {
      id: "cs-14",
      durationSec: 3.0,
      speaker: "narrator",
      narration: "Cada like suma un balón y cada follow llena la grada.",
      background: "packed_stadium",
      cameraZoom: "normal",
      protagonistState: { pose: "standing", expression: "determined", outfit: "jersey", props: ["new_gloves"], bruisedEye: true },
      secondaryActor: "none",
      interactiveProp: {
        type: "community_scoreboard",
        title: "Cada like = 1 punto | Cada follow = +1 en grada",
        value: "0 vs 600.000",
        deltaText: "TU VOTO DECIDE",
      },
      comicOnomatopoeia: "none",
      sfx: "crowd_cheer",
    },
    {
      id: "cs-15",
      durationSec: 2.9,
      speaker: "narrator",
      narration: `¿Qué hace ${name} mañana primero? Comenta ya y sígueme hoy.`,
      background: "stadium_pitch",
      cameraZoom: "normal",
      protagonistState: { pose: "standing", expression: "determined", outfit: "jersey", props: ["new_gloves"], bruisedEye: true },
      secondaryActor: "none",
      interactiveProp: { type: "none", title: "", value: "", deltaText: "" },
      comicOnomatopoeia: "none",
      sfx: "level_up",
    },
  ];

  return {
    handle,
    protagonistName: name,
    jerseyColor,
    jerseyNumber,
    dayBadge: cfg.dayBadge || "DÍA 1",
    progressLabel: cfg.progressLabel || "PRIMER EQUIPO",
    progressPercent: Math.max(0, Math.min(100, Number(cfg.progressPercent) || 22)),
    scenes: enforceCinematicVariety(
      rawScenes.map((s) => {
        const bg =
          s.background === "bedroom"
            ? "bedroom_rich"
            : s.background === "stadium_pitch"
            ? "stadium_pitch_night"
            : s.background === "living_room"
            ? "living_room_cozy"
            : s.background === "night_street"
            ? "night_street_pov"
            : s.background === "locker_room"
            ? "locker_room_pro"
            : s.background === "packed_stadium"
            ? "packed_stadium_crowd"
            : s.background;
        return {
          ...s,
          background: bg,
          cameraMotion: inferCameraMotion(
            s.cameraMotion,
            s.cameraZoom || "normal",
            s.protagonistState.pose,
            bg,
            s.secondaryActor,
            s.interactiveProp.type,
            s.comicOnomatopoeia
          ),
          framing: inferSceneFraming(
            s.framing,
            s.speaker,
            s.protagonistState.pose,
            s.protagonistState.expression,
            s.interactiveProp.type
          ),
          spokenWordCount: s.narration.split(/\s+/).filter(Boolean).length,
        };
      })
    ),
    finalVote: {
      optionA: "Colarse de noche a por el maletín",
      optionB: "Entrenar a muerte con Manolo",
      badgeA: "OPCIÓN A",
      badgeB: "OPCIÓN B",
      multiplierBanner: "¡COMENTA! · SÍGUEME PARA EL SIGUIENTE DÍA",
    },
    crowdShoutout: {
      countText: "+38.703 en la grada",
      milestoneGoal: "Meta 50K: Manolo se afeita el bigote",
      sampleUsernames: ["@16.dvmian_", "@pablomf", "@ana_gol13", "@carlos_fut"],
    },
    script: rawScenes.map((s) => s.narration).join(" "),
    usedAI: false,
  };
}

function persistCartoonSeriesMemory(result: CartoonEpisodePlanResult, yesterdayWinner: string) {
  const dayMatch = String(result.dayBadge || "").match(/\d+/);
  const parsedDay = dayMatch ? parseInt(dayMatch[0], 10) : 1;
  const lastScenes = result.scenes.slice(-3);
  const tailSummary = lastScenes.slice(0, 2).map((s) => s.narration).join("\n");
  const lastState = result.scenes[result.scenes.length - 1]?.protagonistState;
  const physicalParts: string[] = [];
  if (lastState?.bruisedEye) physicalParts.push("Ojo morado persistente");
  if (lastState?.expression === "tired") physicalParts.push("Cansado");
  else if (lastState?.expression === "determined") physicalParts.push("Motivado");
  else if (lastState?.expression === "sad") physicalParts.push("Cabizbajo");
  if (physicalParts.length === 0) physicalParts.push("En forma de partido");

  writeSeriesMemory({
    dayNumber: parsedDay,
    physicalState: physicalParts.join("; "),
    progressPercent: result.progressPercent,
    lastEpisodeSummary:
      tailSummary ||
      `${result.protagonistName} cerró el ${result.dayBadge} con ${result.progressPercent}% de progreso.`,
    protagonistName: result.protagonistName,
    jerseyNumber: result.jerseyNumber,
    jerseyColor: result.jerseyColor,
    handle: result.handle,
    yesterdayWinner,
  });
}

export async function planCartoonEpisode(
  seriesConfig: CartoonSeriesConfig
): Promise<CartoonEpisodePlanResult> {
  const handle = seriesConfig.handle?.trim() || "@elmurodelfilial";

  if (hasAIKey()) {
    const prompt = `Eres guionista estrella de series virales diarias en animación 2D para TikTok y YouTube Shorts ("cartoon-series").
Configuración de continuidad:
- Canal: ${handle}
- Protagonista: ${seriesConfig.protagonistName} (dorsal ${seriesConfig.jerseyNumber}, color camiseta ${seriesConfig.jerseyColor})
- Día actual: ${seriesConfig.dayBadge}
- Meta y progreso actual: ${seriesConfig.progressLabel} (${seriesConfig.progressPercent}%)
- Lo que votó la audiencia ayer: ${seriesConfig.yesterdayWinner}
- Premisa de hoy: ${seriesConfig.premise}

REQUISITOS DE RITMO, DIRECCIÓN DE CÁMARA Y ESTILO:
- Genera EXACTAMENTE 13 a 15 escenas rápidas (cortes cada 2-3 segundos para garantizar duración final entre 48 y 57 segundos en YouTube Shorts, nunca más de 58s).
- Cada 'narration' debe ser corta y con gancho (7 a 11 palabras máximo).
- Alterna "framing": "medium_closeup" en escenas de diálogo o reacción emocional y "full_scene" en escenas de acción o tarjetas grandes.
- Dirección de cámara cinematográfica ("cameraMotion"): elige en cada escena entre "push_in_tension" (acercamiento lento de tensión), "snap_zoom_in" (salto rápido con rebote en revelaciones/datos clave), "camera_shake" (sacudida fuerte en golpes o alarmas), "pan_to_rival" (paneo horizontal de protagonista a rival/mentor), "pov_night_ride" (avanzando en bici por la calle nocturna) y "dramatic_pull_back" (apertura épica mostrando grada/estadio/club).
- REGLA CRÍTICA DE VARIEDAD: NO repitas dos escenas seguidas con el mismo "framing" ni con el mismo "cameraMotion".
- Muestra consecuencias reales de lo que votó ayer la audiencia.
- Si el protagonista recibe un golpe (pose "knocked_out_ground" o "¡BONK!" / "¡PAAM!"), pon "bruisedEye": true en las escenas siguientes.
- La PENÚLTIMA escena debe usar "background": "packed_stadium_crowd" y "interactiveProp.type": "community_scoreboard".
- La ÚLTIMA escena debe presentar la disyuntiva para votar en comentarios.

Devuelve ÚNICAMENTE un JSON válido (sin markdown ni texto extra) con esta estructura:
{
  "dayBadge": "${seriesConfig.dayBadge}",
  "progressLabel": "${seriesConfig.progressLabel}",
  "progressPercent": ${seriesConfig.progressPercent},
  "scenes": [
    {
      "speaker": "narrator" | "protagonist" | "mentor" | "girl" | "rival" | "grandma",
      "narration": "Frase de 7 a 11 palabras",
      "background": "bedroom_rich" | "stadium_pitch_night" | "living_room_cozy" | "night_street_pov" | "locker_room_pro" | "packed_stadium_crowd" | "sports_shop" | "school_classroom" | "club_gates" | "boardroom" | "parking_lot" | "hedge_hiding" | "kitchen_table" | "hospital_room" | "gym_training" | "courtroom",
      "cameraZoom": "normal" | "zoom_in" | "extreme_closeup" | "shake",
      "cameraMotion": "push_in_tension" | "snap_zoom_in" | "camera_shake" | "pan_to_rival" | "pov_night_ride" | "dramatic_pull_back",
      "framing": "full_scene" | "medium_closeup",
      "protagonistState": {
        "pose": "standing" | "sleeping_bed" | "knocked_out_ground" | "driving_mower" | "riding_bike" | "peeking_hedge" | "diving_save" | "on_scale",
        "expression": "neutral" | "tired" | "sad" | "shocked" | "angry" | "bruised_eye" | "determined",
        "outfit": "jersey" | "pajamas" | "bad_boy_jacket",
        "props": ["none" | "new_gloves" | "holding_phone" | "milk_shake" | "whistle_bathrobe" | "sweat_drops" | "sunglasses"],
        "bruisedEye": false
      },
      "secondaryActor": "none" | "mentor_normal" | "mentor_bathrobe_whistle" | "girl_clerk" | "rival_smug" | "grandma" | "security_guard" | "board_4_members",
      "interactiveProp": {
        "type": "none" | "alarm_clock" | "weight_scale" | "skill_bars_rpg" | "yesterday_poll_result" | "bank_phone" | "official_document" | "push_notification" | "viral_tiktok_phone" | "secret_briefcase" | "community_scoreboard",
        "title": "Título tarjeta",
        "value": "Cifra o texto principal",
        "deltaText": "Detalle o variación",
        "stampText": "Sello opcional ej. 90 DÍAS",
        "items": ["Item 1|+20", "Item 2|-10"]
      },
      "comicOnomatopoeia": "none" | "¡PAAM!" | "¡BONK!" | "¡PLOF!" | "¡PFFFT!" | "¡CRASH!" | "¡PIIII!" | "¡PARADÓN!",
      "sfx": "none" | "alarm_beep" | "bonk" | "whistle" | "lawnmower" | "cash_register" | "glass_break" | "crowd_cheer" | "level_up"
    }
  ],
  "finalVote": {
    "optionA": "Opción A (máximo 7 palabras)",
    "optionB": "Opción B (máximo 7 palabras)",
    "badgeA": "OPCIÓN A",
    "badgeB": "OPCIÓN B",
    "multiplierBanner": "¡COMENTA! · SÍGUEME PARA EL SIGUIENTE DÍA"
  },
  "crowdShoutout": {
    "countText": "+38.703 en la grada",
    "milestoneGoal": "Meta 50K seguidores",
    "sampleUsernames": ["@user1", "@user2", "@user3", "@user4"]
  }
}`;

    const raw = await callAITextPrompt(prompt, 4800);
    if (raw) {
      const parsed = extractJsonObject(raw) as Record<string, any> | null;
      if (parsed && Array.isArray(parsed.scenes) && parsed.scenes.length >= 6) {
        const scenes = sanitizeCartoonScenes(parsed.scenes);
        const fv = (parsed.finalVote || {}) as Record<string, any>;
        const cs = (parsed.crowdShoutout || {}) as Record<string, any>;
          const result: CartoonEpisodePlanResult = {
            handle,
            protagonistName: seriesConfig.protagonistName || "Axel",
            jerseyColor: seriesConfig.jerseyColor || "#84cc16",
            jerseyNumber: seriesConfig.jerseyNumber || "13",
            dayBadge: String(parsed.dayBadge || seriesConfig.dayBadge || "DÍA 1"),
            progressLabel: String(parsed.progressLabel || seriesConfig.progressLabel || "PRIMER EQUIPO"),
            progressPercent: Math.max(0, Math.min(100, Number(parsed.progressPercent ?? seriesConfig.progressPercent) || 22)),
            scenes,
            finalVote: {
              optionA: String(fv.optionA || "Aceptar el reto nocturno"),
              optionB: String(fv.optionB || "Enfrentarse al rival hoy"),
              badgeA: String(fv.badgeA || "OPCIÓN A"),
              badgeB: String(fv.badgeB || "OPCIÓN B"),
              multiplierBanner: String(fv.multiplierBanner || "¡COMENTA! · SÍGUEME PARA EL SIGUIENTE DÍA"),
            },
            crowdShoutout: {
              countText: String(cs.countText || "+38.703 en la grada"),
              milestoneGoal: String(cs.milestoneGoal || "Meta 50K"),
              sampleUsernames: Array.isArray(cs.sampleUsernames)
                ? cs.sampleUsernames.map(String).slice(0, 4)
                : ["@axel_13", "@marta_99", "@carlos_gol", "@ana_top"],
            },
            script: scenes.map((s) => s.narration).join(" "),
            usedAI: true,
          };
          persistCartoonSeriesMemory(result, seriesConfig.yesterdayWinner);
          return result;
        }
      }
    }

  const fallbackResult = buildFallbackEpisode(seriesConfig);
  persistCartoonSeriesMemory(fallbackResult, seriesConfig.yesterdayWinner);
  return fallbackResult;
}
