import React, { useEffect, useState } from "react";
import { Audio, Sequence, staticFile, useCurrentFrame, useRemotionEnvironment, useVideoConfig } from "remotion";
import { WordTiming } from "../types/video";

class GlobalAudioErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    // Prevent audio load glitch from crashing Remotion preview
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

const SafeAudioTrack: React.FC<{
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
    <GlobalAudioErrorBoundary>
      <Audio src={src} volume={volume} loop={loop} onError={() => setFailed(true)} />
    </GlobalAudioErrorBoundary>
  );
};

interface GlobalVipAudioProps {
  musicStyle?: "ambient" | "tech";
  words?: WordTiming[];
  sceneStartFrame?: number;
  sceneFrame?: number;
  impactFrame?: number | null;
  clickFrame?: number | null;
}

/**
 * Provides background music with automatic vocal ducking (drops to 8-10% when narrator speaks)
 * plus lightweight SFX triggers (whoosh on transitions, bass_drop on impacts, click on UI interactions).
 */
export const GlobalVipAudio: React.FC<GlobalVipAudioProps> = ({
  musicStyle = "ambient",
  words = [],
  sceneStartFrame = 0,
  sceneFrame = 0,
  impactFrame = null,
  clickFrame = null,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec = frame / fps;

  const isNarratorSpeaking =
    words.length === 0
      ? true
      : words.some((w) => currentSec >= w.startSec - 0.15 && currentSec <= w.endSec + 0.2);

  // Duck smoothly to 8.5% while speaking, rise gently to 17% during silent tails/intro
  const musicVol = isNarratorSpeaking ? 0.085 : 0.17;

  const musicFile = musicStyle === "tech" ? "sfx/tech_pulse_loop.wav" : "sfx/ambient_loop.wav";
  const whooshActive = sceneStartFrame > 0 && sceneFrame < 11;
  const impactActive = impactFrame !== null && frame >= impactFrame && frame < impactFrame + 14;
  const clickActive = clickFrame !== null && frame >= clickFrame && frame < clickFrame + 6;

  return (
    <>
      <SafeAudioTrack srcPath={musicFile} volume={musicVol} loop />
      {whooshActive && (
        <Sequence from={sceneStartFrame} durationInFrames={11} layout="none">
          <SafeAudioTrack srcPath="sfx/whoosh.wav" volume={0.14} />
        </Sequence>
      )}
      {impactActive && impactFrame !== null && (
        <Sequence from={impactFrame} durationInFrames={14} layout="none">
          <SafeAudioTrack srcPath="sfx/bass_drop.wav" volume={0.2} />
        </Sequence>
      )}
      {clickActive && clickFrame !== null && (
        <Sequence from={clickFrame} durationInFrames={6} layout="none">
          <SafeAudioTrack srcPath="sfx/click.wav" volume={0.22} />
        </Sequence>
      )}
    </>
  );
};
