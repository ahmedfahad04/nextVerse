"use client";

import { useEffect, useRef, useState } from "react";
import { pauseAudio } from "@/components/AudioPlayer";
import { saveRecording } from "@/lib/recordings";

/** Shorter than this is a mistaken tap, which must not replace a real recording. */
const MIN_MS = 500;

interface Take {
  recorder: MediaRecorder;
  from: number;
  to: number;
  keep: boolean;
}

/** Ends the recording in progress, for when its controls go out of sight. */
let stopActive: (() => void) | null = null;
export const stopRecording = () => stopActive?.();

/** Records one take per ayah from a single microphone session. */
export function useRecorder(surah: number) {
  /** The ayah being recorded */
  const [ayah, setAyah] = useState<number | null>(null);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");
  const stream = useRef<MediaStream | null>(null);
  const take = useRef<Take | null>(null);
  const mounted = useRef(true);

  const release = () => {
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    take.current = null;
    stopActive = null;
  };

  const end = (keep: boolean, to?: number) => {
    const current = take.current;
    if (!current) return;
    current.keep = keep;
    if (to) current.to = to;
    if (current.recorder.state !== "inactive") current.recorder.stop();
    release();
    if (mounted.current) setAyah(null);
  };

  const begin = (from: number) => {
    const recorder = new MediaRecorder(stream.current!, { audioBitsPerSecond: 64000 });
    const current: Take = { recorder, from, to: from, keep: true };
    const chunks: Blob[] = [];
    const startedAt = Date.now();
    recorder.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    recorder.onstop = () => {
      // Stopped from outside, for example by a phone call or an unplugged microphone.
      if (take.current === current) end(true);
      if (!current.keep || !chunks.length || Date.now() - startedAt < MIN_MS) return;
      const blob = new Blob(chunks, { type: recorder.mimeType });
      saveRecording({ surah, from, to: current.to, blob, at: Date.now() }).then((stored) => {
        if (!stored && mounted.current) {
          setError(
            "This browser could not store the recording, so it will be gone when you close the app.",
          );
        }
      });
    };
    recorder.start();
    take.current = current;
    stopActive = () => end(true);
    setAyah(from);
  };

  const replace = (from: number, keep: boolean) => {
    const previous = take.current;
    if (!previous) return;
    previous.keep = keep;
    // Stopped first because some phones allow only one recorder at a time.
    previous.recorder.stop();
    begin(from);
  };

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      // Leaving halfway: an unfinished recitation is not worth keeping.
      end(false);
    };
    // Only on unmount; `end` works on refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    ayah,
    starting,
    error,
    start: async (from: number) => {
      end(false);
      setError("");
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
        setError("This browser cannot record. Open the app in Chrome or Safari.");
        return;
      }
      setStarting(true);
      try {
        const opened = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.current = opened;
        if (!mounted.current) {
          release();
          return;
        }
        pauseAudio();
        begin(from);
      } catch (err) {
        release();
        setError(
          err instanceof DOMException && err.name === "NotAllowedError"
            ? "The microphone is blocked. Allow it for this site in your browser settings, then try again."
            : "The microphone could not be used. Check that it is connected and free, then try again.",
        );
      }
      setStarting(false);
    },
    /** Move on to another ayah in the same microphone session. */
    next: (from: number) => replace(from, true),
    /** Throw away the current take and record again. */
    restart: (from: number) => replace(from, false),
    /** Finish. `to` is the last ayah recited when the takes were not split. */
    finish: (to?: number) => end(true, to),
  };
}

export type Recorder = ReturnType<typeof useRecorder>;
