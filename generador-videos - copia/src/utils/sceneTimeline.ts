import { SceneTimingBase } from "../types/video";

export interface ResolvedScene<T extends SceneTimingBase> {
  scene: T;
  sceneIndex: number;
  totalScenes: number;
  sceneStartFrame: number;
  sceneDurationFrames: number;
  sceneFrame: number;
  sceneProgress: number; // 0..1
}

/**
 * Deterministically maps the current Remotion frame to the active scene
 * using cumulative declared scene durations so rounding errors never drift onto the last scene.
 */
export function resolveActiveScene<T extends SceneTimingBase>(
  scenes: T[],
  frame: number,
  durationInFrames: number
): ResolvedScene<T> {
  const safeDuration = Math.max(1, durationInFrames);
  const totalDeclaredSec = scenes.reduce(
    (acc, s) => acc + Math.max(0.25, s.durationSec),
    0
  );

  let activeIndex = 0;
  let sceneStartFrame = 0;
  let sceneDurationFrames = safeDuration;
  let cumSec = 0;

  for (let i = 0; i < scenes.length; i++) {
    const s = scenes[i];
    const isLast = i === scenes.length - 1;
    const prevStart = Math.round((cumSec / Math.max(0.25, totalDeclaredSec)) * safeDuration);
    cumSec += Math.max(0.25, s.durationSec);
    const nextEnd = isLast
      ? safeDuration
      : Math.max(
          prevStart + 1,
          Math.min(
            safeDuration,
            Math.round((cumSec / Math.max(0.25, totalDeclaredSec)) * safeDuration)
          )
        );
    const len = Math.max(1, nextEnd - prevStart);

    if (frame < nextEnd || isLast) {
      activeIndex = i;
      sceneStartFrame = prevStart;
      sceneDurationFrames = len;
      break;
    }
  }

  const sceneFrame = Math.max(0, frame - sceneStartFrame);
  const sceneProgress = Math.min(
    1,
    Math.max(0, sceneFrame / Math.max(1, sceneDurationFrames - 1))
  );

  return {
    scene: scenes[activeIndex],
    sceneIndex: activeIndex,
    totalScenes: scenes.length,
    sceneStartFrame,
    sceneDurationFrames,
    sceneFrame,
    sceneProgress,
  };
}
