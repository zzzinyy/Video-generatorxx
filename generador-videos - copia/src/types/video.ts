export type StyleId =
  | "minimalistic-graphics"
  | "graph"
  | "breakdown"
  | "map-route"
  | "stick-figure"
  | "explainer-3d"
  | "roblox-story"
  | "educational-3d"
  | "flat-explainer"
  | "chat-story"
  | "what-happens-if"
  | "cartoon-series";

export interface WordTiming {
  word: string;
  startMs: number;
  endMs: number;
  startSec: number;
  endSec: number;
}

export interface SceneTimingBase {
  id: string;
  durationSec: number;
  brollImage?: string;
  brollLabel?: string;
}

export type WatermarkPosition =
  | "center"
  | "top-center"
  | "bottom-center"
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right";

export interface WatermarkConfig {
  enabled: boolean;
  type: "text" | "image";
  text: string;
  imageSrc?: string;
  position: WatermarkPosition;
  opacity: number; // 5..100
  scale: number; // 0.5..2.2
  antiTheftMotion: boolean;
}

export interface BaseVideoProps {
  [key: string]: unknown;
  title: string;
  subtitle?: string;
  script: string;
  audioFile?: string; // e.g. "audio/voice_123.mp3" served from public/
  words: WordTiming[];
  durationInSeconds: number;
  accentColor?: string;
  /** Rendering quality – high (default) or low for faster renders */
  quality?: "high" | "low";
  watermark?: WatermarkConfig;
  highContrast?: boolean;
  useAutoBroll?: boolean;
  coverVariant?: "impact" | "question" | "data";
  coverHeadlineOverride?: string;
  coverRenderMode?: "A" | "B" | "C";
  coverChannelBadge?: string;
  disableAutoCoverIntro?: boolean;
}

// --- 1. MINIMALISTIC GRAPHICS ---
export type MinimalSceneMode =
  | "typographic-impact"
  | "bars"
  | "dots"
  | "orbit"
  | "split-compare"
  | "timeline-step"
  | "counter-ring"
  | "grid-pulse"
  | "wave-line"
  | "closing-statement";

export type MinimalCameraScale = "wide" | "closeup" | "zoom-out" | "split" | "aerial";

export interface MinimalScene extends SceneTimingBase {
  kicker: string;
  headline: string;
  subline?: string;
  visualMode: MinimalSceneMode;
  cameraScale: MinimalCameraScale;
  accentValue?: string;
  items?: string[];
  semanticIcon?: string;
}

export interface MinimalisticGraphicsProps extends BaseVideoProps {
  keyPoints: string[];
  visualMode: "dots" | "bars" | "orbit";
  scenes?: MinimalScene[];
}

// --- 2. GRAPH & DATA ---
export interface GraphPoint {
  label: string;
  value: number;
}

export type GraphSceneVisual =
  | "kpi-hero"
  | "line-growth"
  | "bars-compare"
  | "spike-zoom"
  | "donut-share"
  | "forecast-cone"
  | "milestone-grid"
  | "delta-split";

export interface GraphScene extends SceneTimingBase {
  visualType: GraphSceneVisual;
  cameraScale: "wide" | "closeup" | "pan-right" | "aerial";
  headline: string;
  metricLabel: string;
  startValue: number;
  endValue: number;
  metricPrefix?: string;
  metricSuffix?: string;
  points: GraphPoint[];
  highlightIndex?: number;
  deltaLabel?: string;
  accentColor?: string;
  semanticIcon?: string;
}

export interface GraphProps extends BaseVideoProps {
  chartType: "line" | "bars";
  metricLabel: string;
  metricPrefix?: string;
  metricSuffix?: string;
  targetValue: number;
  points: GraphPoint[];
  scenes?: GraphScene[];
}

// --- 3. BREAKDOWN ---
export interface BreakdownLayer {
  number: string; // "01", "02", "03"
  name: string;
  detail: string;
  color: string;
  icon?: string;
}

export type BreakdownSceneMode =
  | "assembled"
  | "exploded-overview"
  | "focus-layer"
  | "internal-flow"
  | "blueprint-aerial"
  | "stress-test"
  | "reassembled";

export interface BreakdownScene extends SceneTimingBase {
  mode: BreakdownSceneMode;
  cameraAngle: "iso-wide" | "closeup-layer" | "top-aerial" | "side-cutaway";
  title: string;
  kicker: string;
  focusLayerIndex?: number;
  layers: BreakdownLayer[];
  flowNote?: string;
  isConceptual?: boolean;
}

export interface BreakdownProps extends BaseVideoProps {
  objectTitle: string;
  layers: BreakdownLayer[];
  isConceptual?: boolean;
  scenes?: BreakdownScene[];
}

// --- 4. MAP ROUTE ---
export type MapSceneMode =
  | "global-overview"
  | "origin-closeup"
  | "departure-climb"
  | "midroute-aerial"
  | "waypoint-flyover"
  | "descent-approach"
  | "destination-closeup"
  | "route-summary";

export interface MapScene extends SceneTimingBase {
  mode: MapSceneMode;
  badge: string;
  headline: string;
  centerCoords: [number, number];
  zoom: number;
  pitch: number;
  bearing: number;
  routeProgressStart: number;
  routeProgressEnd: number;
  statLabel: string;
  statValue: string;
}

export interface MapRouteProps extends BaseVideoProps {
  fromName: string;
  toName: string;
  fromCoords: [number, number]; // [lng, lat]
  toCoords: [number, number];   // [lng, lat]
  distanceLabel: string;
  etaLabel: string;
  waypoints?: Array<{ name: string; coords: [number, number] }>;
  scenes?: MapScene[];
}

// --- 5. STICK FIGURE ---
export type StickMood = "neutral" | "happy" | "surprised" | "thinking" | "determined" | "angry";

export type StickSceneTheme = "sunrise" | "studio" | "night" | "blueprint" | "office" | "city";

export type StickPose =
  | "standing"
  | "walking"
  | "running"
  | "jumping"
  | "sitting-desk"
  | "celebrating"
  | "pointing"
  | "scared";

export type StickCameraFraming = "wide" | "medium" | "closeup" | "low-angle" | "split";

export type StickProp =
  | "idea"
  | "chart"
  | "warning"
  | "heart"
  | "rocket"
  | "clock"
  | "checklist"
  | "trophy"
  | "none";

export interface StickBeat {
  text: string;
  mood: StickMood;
  prop: "idea" | "chart" | "warning" | "heart" | "rocket" | "none";
}

export interface StickScene extends SceneTimingBase {
  text: string;
  badge: string;
  theme: StickSceneTheme;
  cameraFraming: StickCameraFraming;
  pose: StickPose;
  mood: StickMood;
  prop: StickProp;
  semanticIcon?: string;
}

export interface StickFigureProps extends BaseVideoProps {
  sceneTheme: "sunrise" | "studio" | "night" | "blueprint";
  beats: StickBeat[];
  scenes?: StickScene[];
}

// --- 6. EXPLAINER 3D ---
export interface Explainer3DShape {
  kind: "torus" | "icosahedron" | "octahedron" | "cylinder" | "box";
  label: string;
  color: string;
}

export type Explainer3DLayout =
  | "orbit-system"
  | "pipeline-flow"
  | "hero-closeup"
  | "network-cluster"
  | "stacked-layers"
  | "aerial-radar"
  | "convergence";

export type Explainer3DCameraPreset =
  | "wide-orbit"
  | "closeup-hero"
  | "aerial-top"
  | "low-angle"
  | "side-tracking"
  | "push-in";

export interface Explainer3DScene extends SceneTimingBase {
  kicker: string;
  headline: string;
  layout: Explainer3DLayout;
  cameraPreset: Explainer3DCameraPreset;
  focusIndex: number;
  shapes: Explainer3DShape[];
  semanticIcon?: string;
}

export interface Explainer3DProps extends BaseVideoProps {
  kicker: string;
  shapes: Explainer3DShape[];
  scenes?: Explainer3DScene[];
}

// --- 7. ROBLOX STORY ENGINE TYPES ---
export type RobloxSubgenre = "fantasy_powers" | "creepy_rules";

export type RobloxEnvironmentType =
  | "school"
  | "city"
  | "bank"
  | "night-forest"
  | "night-town"
  | "cafe"
  | "house"
  | "basement"
  | "hill_town"
  | "dark_cave"
  | "crystal_temple";

export type RobloxExpression =
  | "neutral"
  | "happy"
  | "smile"
  | "worried"
  | "terrified"
  | "crying"
  | "glowing_eyes"
  | "shocked"
  | "scared"
  | "angry"
  | "screaming"
  | "sad";

export type RobloxAction =
  | "idle"
  | "walk"
  | "run"
  | "running"
  | "waving"
  | "kneeling"
  | "trembling"
  | "floating_power"
  | "jump"
  | "surprised"
  | "scared"
  | "turnHead"
  | "talk"
  | "cheer";

export type RobloxCameraShot =
  | "wide_establishing"
  | "over_monster_shoulder"
  | "character_back_looking_up"
  | "monster_closeup"
  | "prop_focus"
  | "hero_medium_front"
  | "wide"
  | "closeup"
  | "over-shoulder"
  | "aerial"
  | "low-angle"
  | "hero_low_angle"
  | "giant_reveal_tilt"
  | "dramatic_zoom"
  | "shake_impact"
  | "side-track";

export type RobloxHeldItem =
  | "none"
  | "flashlight"
  | "glowing_crystal"
  | "torn_page"
  | "golden_key"
  | "pickaxe"
  | "white_glove";

export type RobloxAccessory =
  | "none"
  | "cap"
  | "glasses"
  | "crown"
  | "backpack"
  | "headphones"
  | "miner_helmet"
  | "white_gloves";

export type RobloxHairStyle = "short" | "spiky" | "long" | "bob" | "messy" | "ponytail";

export type RobloxOutfitPattern =
  | "hoodie"
  | "jacket"
  | "striped"
  | "striped_sweater"
  | "vest"
  | "uniform";

export type RobloxEntityPresence =
  | "none"
  | "hill_waver_entity"
  | "edge_giant_hands"
  | "giant_reveal_eyes"
  | "crystal_portal";

export interface RobloxAvatarConfig {
  id: string;
  name: string;
  skinColor: string;
  shirtColor: string;
  pantsColor: string;
  hairColor: string;
  hairStyle: RobloxHairStyle;
  outfitPattern?: RobloxOutfitPattern;
  heldItem?: RobloxHeldItem;
  heldProp?: "none" | "flashlight" | "key" | "book" | "phone" | "crystal" | "pickaxe";
  accessory: RobloxAccessory;
  whiteGloves?: boolean;
  auraColor?: string;
  expression: RobloxExpression;
  position: [number, number, number];
  rotationY: number;
  action: RobloxAction;
  overheadCounter?: string; // ONLY populated if plot involves counters (money, level, time)
}

export interface RobloxScene extends SceneTimingBase {
  environment: RobloxEnvironmentType;
  cameraShot: RobloxCameraShot;
  focusCharacterId: string;
  captionLine: string; // Always English
  sceneLabel?: string;
  entityPresence?: RobloxEntityPresence;
  elementColor?: string;
  avatars: RobloxAvatarConfig[];
}

export interface RobloxStoryProps extends BaseVideoProps {
  // script & words MUST always be English
  subgenre?: RobloxSubgenre;
  showCounters: boolean; // False by default; true ONLY when plot involves money/level/time counters
  scenes: RobloxScene[];
}

// --- 8. EDUCATIONAL 3D INFOGRAPHIC TYPES ---
export type EducationalModelType = "volcano" | "submarine" | "engine" | "cell" | "earth-core";

export type EducationalCameraPreset =
  | "exterior-wide"
  | "cutaway-front"
  | "closeup-detail"
  | "side-profile"
  | "aerial-top"
  | "low-dramatic"
  | "orbit-sweep";

export type EducationalVisualStage =
  | "exterior"
  | "cutaway-rise"
  | "pressure-cracks"
  | "eruption-action"
  | "flow-advance"
  | "failure-alert"
  | "rewind-fix"
  | "success-result";

export type EducationalStatusBadge = "none" | "fail" | "success" | "rewind";

export interface EducationalArrow {
  direction: "up" | "down" | "left" | "right" | "inward" | "outward";
  color: "red" | "blue";
  label: string;
  xPct: number;
  yPct: number;
}

export interface EducationalGauge {
  label: string;
  unit: string;
  minValue: number;
  maxValue: number;
  targetValue: number;
  color: string;
}

export interface EducationalCallout {
  label: string;
  yOffset: number;
  color: string;
}

export interface EducationalScene extends SceneTimingBase {
  bannerTopRed: string;
  bannerTopYellow: string;
  stepBadge: string;
  cameraPreset: EducationalCameraPreset;
  visualStage: EducationalVisualStage;
  cutawayAmount: number;
  statusBadge: EducationalStatusBadge;
  gaugeStartValue: number;
  gaugeEndValue: number;
  arrows: EducationalArrow[];
  callouts: EducationalCallout[];
  captionLine: string;
}

export interface Educational3DProps extends BaseVideoProps {
  bannerTopRed: string;
  bannerTopYellow: string;
  modelType: EducationalModelType;
  cutawayAmount: number; // 0 to 1
  gauge: EducationalGauge;
  callouts: EducationalCallout[];
  scenes?: EducationalScene[];
}

// --- 9. FLAT EXPLAINER (2D STICKER INFOGRAPHIC) ---
export type FlatStickerKind =
  | "pawn-citizen"
  | "pawn-group"
  | "pawn-family"
  | "pawn-worker"
  | "pawn-elder"
  | "spain-map"
  | "world-route"
  | "gibraltar-rock"
  | "cargo-ship"
  | "airplane"
  | "car"
  | "fuel-pump"
  | "house"
  | "key"
  | "door"
  | "school-building"
  | "hospital"
  | "ballot-box"
  | "electoral-table"
  | "analog-clock"
  | "calendar"
  | "piggy-bank"
  | "banknote"
  | "coin"
  | "document"
  | "passport"
  | "id-card"
  | "gavel"
  | "magnifying-glass"
  | "padlock"
  | "megaphone"
  | "hemicycle-seats"
  | "bar-chart"
  | "factory"
  | "nuclear-plant"
  | "lightbulb-bolt"
  | "shopping-basket"
  | "stroller"
  | "briefcase"
  | "bookshelf"
  | "calculator"
  | "prison-bars"
  | "border-fence"
  | "heart"
  | "flower"
  | "plant-sprout"
  | "magnet"
  | "shield-check"
  | "prohibited-stamp"
  | "envelope"
  | "youtube-card"
  | "contract-paper"
  | "wax-envelope"
  | "case-folder"
  | "sticky-note"
  | "receipt-ticket"
  | "diploma-scroll"
  | "smartphone"
  | "laptop"
  | "microchip"
  | "robot"
  | "satellite"
  | "wifi-signal"
  | "rocket"
  | "battery-bolt"
  | "credit-card"
  | "gold-bars"
  | "stock-candles"
  | "money-bag"
  | "ambulance"
  | "pill-capsule"
  | "justice-scale"
  | "grad-cap"
  | "microphone"
  | "newspaper"
  | "train"
  | "globe"
  | "flag-eu"
  | "flag-us"
  | "traffic-sign"
  | "pawn-police"
  | "pawn-doctor"
  | "comment-box"
  | "subscribe-button";

export type FlatSceneLayout =
  | "sunburst-intro"
  | "multi-stage"
  | "diagonal-flow"
  | "horizontal-compare"
  | "hero-counter-top"
  | "feature-card-list"
  | "schedule-timeline"
  | "comparison-rows"
  | "summary-grid"
  | "poll-card"
  | "closing-card";

export type FlatStickerSlot =
  | "center"
  | "left"
  | "right"
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right";

export type FlatStickerOverlay =
  | "prohibited"
  | "check"
  | "cross"
  | "arrow-down"
  | "arrow-up"
  | "stamp-red"
  | "stamp-green";

export interface FlatStickerObject {
  kind: FlatStickerKind;
  label?: string;
  sublabel?: string;
  color?: string;
  regionIds?: string[];
  overlayBadge?: FlatStickerOverlay;
  overlayText?: string;
  mood?: "alert" | "positive" | "neutral";
  slot: FlatStickerSlot;
  scale?: number;
  enterDelayFrames?: number;
  motion?: "float" | "bob" | "slide-right" | "pulse" | "swing" | "none";
}

export interface FlatCardItem {
  title: string;
  value?: string;
  accentColor?: string;
  textColor?: string;
  variant: "party" | "counter" | "pill" | "stamp";
  counterStart?: number;
  counterEnd?: number;
  counterPrefix?: string;
  counterSuffix?: string;
  crossedOut?: boolean;
}

export interface FlatScheduleBar {
  rangeLabels: number[];
  activeFrom: number;
  activeTo: number;
  highlightFrom?: number;
  highlightTo?: number;
  badgeText: string;
}

export interface FlatComparisonRow {
  leftLabel: string;
  rightIcons?: FlatStickerKind[];
  rightText?: string;
  isDenied?: boolean;
}

export interface FlatSummaryItem {
  icon: FlatStickerKind;
  text: string;
  color?: string;
}

export interface FlatExplainerScene extends SceneTimingBase {
  stepNumber: number; // 1..5
  totalSteps: number; // 5
  headline: string;
  highlightedKeyword: string;
  stickerIcon: string;
  stickerBadge: string;
  captionLine: string;
  cameraScale: "wide" | "closeup" | "pop-tilt";
  layout?: FlatSceneLayout;
  showStepCircles?: boolean;
  sunburstLabel?: string;
  sunburstSublabel?: string;
  scheduleBar?: FlatScheduleBar;
  objects?: FlatStickerObject[];
  cards?: FlatCardItem[];
  comparisonRows?: FlatComparisonRow[];
  summaryItems?: FlatSummaryItem[];
  featurePoints?: string[];
  compareLeftLabel?: string;
  compareRightLabel?: string;
  compareSymbol?: "VS" | "→";
  pollOptions?: string[];
  scanWithMagnifier?: boolean;
  impactShake?: boolean;
  sourcesLine?: string;
  closingIcon?: FlatStickerKind;
  spokenWordCount?: number;
}

export interface FlatExplainerProps extends BaseVideoProps {
  scenes?: FlatExplainerScene[];
}

// --- 10. CHAT STORY (WHATSAPP / IMESSAGE DIALOGUE) ---
export interface ChatMessage {
  id: string;
  sender: "me" | "other";
  text: string;
  timeLabel: string;
  startSec: number;
  endSec: number;
  showTypingBefore?: boolean;
  readReceipt?: boolean;
}

export interface ChatStoryProps extends BaseVideoProps {
  contactName: string;
  contactStatus?: string;
  avatarImage?: string;
  themeMode?: "light" | "dark";
  messages: ChatMessage[];
}

// --- 11. WHAT HAPPENS IF (POV SURVIVAL & SCIENCE) ---
export interface WhatHappensIfStage extends SceneTimingBase {
  narration: string;
  timeLabel: string;
  dangerLevel: number; // 20..100
  imagePrompt: string;
  mediaUrl?: string; // public relative path e.g. "stage-media/..." or data URL
  mediaType?: "image" | "video";
  spokenWordCount?: number;
}

export interface WhatHappensIfProps extends BaseVideoProps {
  scenarioTitle: string;
  vitalLabel?: string;
  stages: WhatHappensIfStage[];
}

// --- 12. CARTOON SERIES (INTERACTIVE 2D DAILY SERIES) ---
export type CartoonSpeaker =
  | "narrator"
  | "protagonist"
  | "mentor"
  | "girl"
  | "rival"
  | "grandma";

export type CartoonBackground =
  | "bedroom"
  | "bedroom_rich"
  | "bedroom_alarm"
  | "stadium_pitch"
  | "stadium_pitch_night"
  | "living_room"
  | "living_room_cozy"
  | "night_street"
  | "night_street_pov"
  | "locker_room"
  | "locker_room_pro"
  | "packed_stadium"
  | "packed_stadium_crowd"
  | "packed_crowd"
  | "sports_shop"
  | "school_classroom"
  | "club_gates"
  | "boardroom"
  | "parking_lot"
  | "hedge_hiding"
  | "kitchen_table"
  | "hospital_room"
  | "gym_training"
  | "courtroom"
  | "school_prom"
  | "medical_scale"
  | "chalkboard_class";

export type CartoonPose =
  | "sleeping_bed"
  | "standing"
  | "knocked_out_ground"
  | "driving_mower"
  | "riding_bike"
  | "peeking_hedge"
  | "diving_save"
  | "on_scale";

export type CartoonExpression =
  | "neutral"
  | "tired"
  | "sad"
  | "shocked"
  | "angry"
  | "crying"
  | "bruised_eye"
  | "blushing_hearts"
  | "sick_green"
  | "determined";

export type CartoonOutfit = "jersey" | "pajamas" | "bad_boy_jacket";

export type CartoonPropItem =
  | "none"
  | "new_gloves"
  | "holding_phone"
  | "milk_shake"
  | "whistle_bathrobe"
  | "puke_splash"
  | "sweat_drops"
  | "dandruff"
  | "sunglasses"
  | "lollipop";

export type CartoonSecondaryActor =
  | "none"
  | "mentor_normal"
  | "mentor_bathrobe_whistle"
  | "girl_clerk"
  | "rival_smug"
  | "grandma"
  | "security_guard"
  | "board_4_members";

export type CartoonInteractivePropType =
  | "none"
  | "alarm_clock"
  | "weight_scale"
  | "skill_bars_rpg"
  | "yesterday_poll_result"
  | "bank_phone"
  | "official_document"
  | "push_notification"
  | "viral_tiktok_phone"
  | "social_story_phone"
  | "dump_truck_balls"
  | "blender_shake"
  | "secret_briefcase"
  | "corkboard_photos"
  | "junk_food_counter"
  | "community_scoreboard";

export type CartoonCameraZoom = "normal" | "zoom_in" | "extreme_closeup" | "shake";

export type CartoonFraming = "full_scene" | "medium_closeup";

export type CartoonCameraMotion =
  | "push_in_tension"
  | "snap_zoom_in"
  | "camera_shake"
  | "pan_to_rival"
  | "pov_night_ride"
  | "dramatic_pull_back";

export type CartoonOnomatopoeia =
  | "none"
  | "¡PAAM!"
  | "¡BONK!"
  | "¡PLOF!"
  | "¡PFFFT!"
  | "¡PUAJ!"
  | "¡CRASH!"
  | "¡PIIII!"
  | "¡SQUEAK!"
  | "¡PARADÓN!";

export type CartoonSfx =
  | "none"
  | "alarm_beep"
  | "bonk"
  | "splash_puke"
  | "whistle"
  | "lawnmower"
  | "cash_register"
  | "glass_break"
  | "crowd_cheer"
  | "level_up";

export interface CartoonScene extends SceneTimingBase {
  speaker: CartoonSpeaker;
  narration: string;
  background: CartoonBackground;
  cameraZoom?: CartoonCameraZoom;
  cameraMotion?: CartoonCameraMotion;
  framing?: CartoonFraming;
  protagonistState: {
    pose: CartoonPose;
    expression: CartoonExpression;
    outfit: CartoonOutfit;
    props: CartoonPropItem[];
    bruisedEye?: boolean;
  };
  secondaryActor: CartoonSecondaryActor;
  interactiveProp: {
    type: CartoonInteractivePropType;
    title: string;
    value: string;
    deltaText: string;
    stampText?: string;
    items?: string[];
  };
  comicOnomatopoeia: CartoonOnomatopoeia;
  sfx: CartoonSfx;
  startSec?: number;
  endSec?: number;
  spokenWordCount?: number;
}

export interface CartoonSeriesConfig {
  handle?: string;
  protagonistName: string;
  jerseyColor: string;
  jerseyNumber: string;
  dayBadge: string;
  progressLabel: string;
  progressPercent: number;
  yesterdayWinner: string;
  premise: string;
}

export interface CartoonFinalVote {
  optionA: string;
  optionB: string;
  badgeA: string;
  badgeB: string;
  multiplierBanner: string;
}

export interface CartoonCrowdShoutout {
  countText: string;
  milestoneGoal: string;
  sampleUsernames: string[];
}

export interface CartoonSeriesProps extends BaseVideoProps {
  handle?: string;
  protagonistName: string;
  jerseyColor: string;
  jerseyNumber: string;
  dayBadge: string;
  progressLabel: string;
  progressPercent: number;
  scenes: CartoonScene[];
  finalVote: CartoonFinalVote;
  crowdShoutout: CartoonCrowdShoutout;
}

export type AnyCompositionProps =
  | MinimalisticGraphicsProps
  | GraphProps
  | BreakdownProps
  | MapRouteProps
  | StickFigureProps
  | Explainer3DProps
  | RobloxStoryProps
  | Educational3DProps
  | FlatExplainerProps
  | ChatStoryProps
  | WhatHappensIfProps
  | CartoonSeriesProps;
