import React, { useEffect, useState } from "react";
import { Audio, Sequence, staticFile, useCurrentFrame, useRemotionEnvironment, useVideoConfig } from "remotion";
import { WordTiming } from "../../types/video";

class SfxErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    // Ignore audio glitch without crashing visuals
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

const SafeSfxAudio: React.FC<{
  srcPath: string;
  volume: number | ((frame: number) => number);
  loop?: boolean;
}> = ({ srcPath, volume, loop = false }) => {
  const { isRendering } = useRemotionEnvironment();
  const src = staticFile(srcPath);
  const [ready, setReady] = useState<boolean>(isRendering);
  const [failed, setFailed] = useState<boolean>(false);

  useEffect(() => {
    setFailed(false);
    if (isRendering) {
      setReady(true);
      return;
    }
    let cancelled = false;
    fetch(src, { method: "HEAD" })
      .then((res) => {
        if (!cancelled) {
          if (res.ok) setReady(true);
          else setFailed(true);
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [src, isRendering]);

  if (failed || !ready) return null;
  return (
    <SfxErrorBoundary>
      <Audio src={src} volume={volume} loop={loop} onError={() => setFailed(true)} />
    </SfxErrorBoundary>
  );
};

interface FlatAudioLayerProps {
  sceneIndex?: number;
  sceneStartFrame: number;
  sceneFrame: number;
  sceneDurationFrames: number;
  objectCount: number;
  isClosing: boolean;
  hasSunburstBurst?: boolean;
  hasImpactStamp?: boolean;
  isPollCard?: boolean;
  words?: WordTiming[];
}

/**
 * Renders subtle ambient music with automatic ducking (8-10% during voiceover, 16% in silence)
 * plus whoosh, pop, bass_drop (stamps), and click (poll) SFX without exceeding shared tag limits.
 */
export const FlatAudioLayer: React.FC<FlatAudioLayerProps> = ({
  sceneIndex = 0,
  sceneStartFrame,
  sceneFrame,
  sceneDurationFrames,
  objectCount,
  isClosing,
  hasSunburstBurst = false,
  hasImpactStamp = false,
  isPollCard = false,
  words = [],
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec = frame / fps;
  const isSpeaking =
    words.length === 0
      ? !isClosing
      : words.some((w) => currentSec >= w.startSec - 0.12 && currentSec <= w.endSec + 0.2);
  const ambientVol = isSpeaking ? 0.085 : 0.16;

  const whooshActive = (sceneStartFrame > 0 || hasSunburstBurst) && sceneFrame < 12;
  const whooshVolume = hasSunburstBurst || sceneIndex === 1 ? 0.22 : 0.14;

  const count = Math.max(1, objectCount);
  let activePopStart: number | null = null;
  if (!isClosing) {
    for (let idx = 0; idx < count; idx++) {
      const stagger = Math.min(
        Math.max(0, sceneDurationFrames - 18),
        Math.round((idx / count) * sceneDurationFrames * 0.52)
      );
      if (sceneFrame >= stagger && sceneFrame < stagger + 8) {
        activePopStart = sceneStartFrame + stagger;
        break;
      }
    }
  }

  const impactFrame = sceneStartFrame + 6;
  const impactActive = hasImpactStamp && sceneFrame >= 6 && sceneFrame < 20;

  const pollClickLocal = Math.max(16, Math.round(sceneDurationFrames * 0.42));
  const pollClickActive = isPollCard && sceneFrame >= pollClickLocal && sceneFrame < pollClickLocal + 6;

  return (
    <>
      <SafeSfxAudio srcPath="sfx/ambient_loop.wav" volume={ambientVol} loop />
      {whooshActive && (
        <Sequence from={sceneStartFrame} durationInFrames={12} layout="none">
          <SafeSfxAudio srcPath="sfx/whoosh.wav" volume={whooshVolume} />
        </Sequence>
      )}
      {activePopStart !== null && (
        <Sequence from={activePopStart} durationInFrames={8} layout="none">
          <SafeSfxAudio srcPath="sfx/pop.wav" volume={0.16} />
        </Sequence>
      )}
      {impactActive && (
        <Sequence from={impactFrame} durationInFrames={14} layout="none">
          <SafeSfxAudio srcPath="sfx/bass_drop.wav" volume={0.22} />
        </Sequence>
      )}
      {pollClickActive && (
        <Sequence from={sceneStartFrame + pollClickLocal} durationInFrames={6} layout="none">
          <SafeSfxAudio srcPath="sfx/click.wav" volume={0.24} />
        </Sequence>
      )}
    </>
  );
};
