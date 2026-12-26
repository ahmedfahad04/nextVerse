"use client";

import { useEffect, useState } from "react";
import AudioPlayer from "@/components/AudioPlayer";
import Icon from "@/components/Icon";
import { Recording, deleteRecording, getRecording, onRecordingChange } from "@/lib/recordings";

const time = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });

/** The user's latest recording of an ayah, next to the Qari's to compare. Nothing if there is none. */
export default function MyRecitation({ surah, ayah }: { surah: number; ayah: number }) {
  const [loaded, setLoaded] = useState<{ recording: Recording; url: string } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    let url = "";
    const load = () =>
      getRecording(surah, ayah).then((recording) => {
        if (!live) return;
        URL.revokeObjectURL(url);
        url = recording ? URL.createObjectURL(recording.blob) : "";
        setLoaded(recording && { recording, url });
      });
    load();
    const stop = onRecordingChange(surah, ayah, load);
    return () => {
      live = false;
      stop();
      URL.revokeObjectURL(url);
    };
  }, [surah, ayah]);

  if (!loaded) return null;
  const { from, to, at } = loaded.recording;
  return (
    <div className="mt-3 rounded-xl bg-mist p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0">
          <span className="block font-bold text-ink">
            My recitation{to > from && `, ayahs ${from} to ${to}`}
          </span>
          <span className="block text-xs text-muted">{time.format(at)}</span>
        </p>
        <div className="flex shrink-0 gap-2">
          <button
            className="btn btn-quiet min-w-11 px-2"
            aria-label={`Delete my recording of ayah ${ayah}`}
            onClick={() => deleteRecording(surah, ayah).catch(() => setFailed(true))}
          >
            <Icon name="delete" />
          </button>
          <AudioPlayer key={loaded.url} url={loaded.url} label={`my recitation of ayah ${ayah}`} />
        </div>
      </div>
      {failed && (
        <p role="alert" className="mt-2 text-sm text-failed">
          Could not delete it. Try again.
        </p>
      )}
    </div>
  );
}
