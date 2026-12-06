import React, { useEffect, useState } from "react";
import { Audio, staticFile, useRemotionEnvironment } from "remotion";

class AudioErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    // Prevent audio load failures from crashing the entire composition preview
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function resolveSafeAudioSrc(audioFile: string): string | null {
  const clean = audioFile.trim();
  if (!clean) return null;
  if (
    clean.startsWith("http://") ||
    clean.startsWith("https://") ||
    clean.startsWith("data:") ||
    clean.startsWith("blob:")
  ) {
    return clean;
  }
  try {
    return staticFile(clean.replace(/^\/+/, ""));
  } catch {
    return null;
  }
}

export const VoiceoverAudio: React.FC<{ audioFile?: string }> = ({ audioFile }) => {
  const { isRendering } = useRemotionEnvironment();
  const src = typeof audioFile === "string" ? resolveSafeAudioSrc(audioFile) : null;
  const [verified, setVerified] = useState<boolean>(isRendering);
  const [failed, setFailed] = useState<boolean>(false);

  useEffect(() => {
    setFailed(false);
    if (!src) {
      setVerified(false);
      return;
    }
    if (isRendering || src.startsWith("data:") || src.startsWith("blob:")) {
      setVerified(true);
      return;
    }

    let cancelled = false;
    setVerified(false);

    fetch(src, { method: "HEAD" })
      .then((res) => {
        if (cancelled) return;
        const lenHeader = res.headers.get("content-length");
        const hasBody = lenHeader === null || Number(lenHeader) > 0;
        if (res.ok && hasBody) {
          setVerified(true);
        } else {
          setFailed(true);
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [src, isRendering]);

  if (!src || failed || !verified) return null;

  return (
    <AudioErrorBoundary>
      <Audio src={src} onError={() => setFailed(true)} />
    </AudioErrorBoundary>
  );
};
