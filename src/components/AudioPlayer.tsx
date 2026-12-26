"use client";

import { useEffect, useRef, useState } from "react";

/** The one recitation allowed to play at a time. */
let playing: HTMLAudioElement | null = null;

export default function AudioPlayer({
  url,
  label,
  autoplay = false,
}: {
  url: string;
  label: string;
  autoplay?: boolean;
}) {
  const ref = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [lowQuality, setLowQuality] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const audio = ref.current;
    return () => audio?.pause();
  }, []);

  const toggle = () => {
    const audio = ref.current;
    if (!audio) return;
    if (audio.paused) audio.play().catch(() => {});
    else audio.pause();
  };

  if (failed) return <span className="text-sm text-red-800">Audio unavailable</span>;

  return (
    <>
      <audio
        ref={ref}
        src={lowQuality ? url.replace("/128/", "/64/") : url}
        preload="none"
        autoPlay={autoplay}
        onPlay={(e) => {
          if (playing !== e.currentTarget) playing?.pause();
          playing = e.currentTarget;
          setIsPlaying(true);
        }}
        onPause={() => setIsPlaying(false)}
        onError={() => {
          setIsPlaying(false);
          if (lowQuality) setFailed(true);
          else setLowQuality(true);
        }}
      />
      <button className="btn btn-quiet" onClick={toggle} aria-label={`${isPlaying ? "Pause" : "Listen to"} ${label}`}>
        <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4 fill-current">
          <path d={isPlaying ? "M6 4h4v16H6zM14 4h4v16h-4z" : "M6 3l14 9-14 9z"} />
        </svg>
        {isPlaying ? "Pause" : "Listen"}
      </button>
    </>
  );
}
