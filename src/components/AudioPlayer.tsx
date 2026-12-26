"use client";

import Icon from "@/components/Icon";
import { useEffect, useRef, useState } from "react";

/** The one recitation allowed to play at a time. */
let playing: HTMLAudioElement | null = null;

export const pauseAudio = () => playing?.pause();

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
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const audio = ref.current;
    // Memorize and Practice stay mounted while hidden; they must not start playing.
    if (autoplay && audio?.parentElement?.offsetParent) audio.play().catch(() => {});
    return () => audio?.pause();
    // Only on first appearance: later setting changes should not start playback.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggle = () => {
    const audio = ref.current;
    if (!audio) return;
    if (audio.paused) audio.play().catch(() => {});
    else audio.pause();
  };

  if (failed) return <span className="text-sm text-failed">Audio unavailable</span>;

  return (
    <>
      <audio
        ref={ref}
        src={url}
        preload="none"
        onPlay={(e) => {
          if (playing !== e.currentTarget) playing?.pause();
          playing = e.currentTarget;
          setIsPlaying(true);
        }}
        onPause={() => setIsPlaying(false)}
        onError={() => {
          setIsPlaying(false);
          setFailed(true);
        }}
      />
      <button className="btn btn-quiet" onClick={toggle} aria-label={`${isPlaying ? "Pause" : "Listen to"} ${label}`}>
        <Icon name={isPlaying ? "pause" : "play_arrow"} />
        {isPlaying ? "Pause" : "Listen"}
      </button>
    </>
  );
}
