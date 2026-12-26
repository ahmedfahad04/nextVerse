import type { ReactNode } from "react";
import Icon from "@/components/Icon";
import type { Recorder } from "@/components/useRecorder";

/** Starts a recording; while it runs, shows that it does, with `children` as the controls. */
export default function RecordControls({
  recorder,
  from,
  status,
  children,
}: {
  recorder: Recorder;
  /** The ayah a new recording starts with */
  from: number;
  status: string;
  children: ReactNode;
}) {
  return (
    <div className="mb-3">
      {recorder.ayah === null ? (
        <button
          className="btn btn-quiet w-full"
          disabled={recorder.starting}
          onClick={() => recorder.start(from)}
        >
          <Icon name="mic" />
          Record my recitation
        </button>
      ) : (
        <div className="rounded-2xl bg-mist p-3 text-center">
          <p
            role="status"
            className="mb-3 flex items-center justify-center gap-2 font-bold text-ink"
          >
            <span
              aria-hidden
              className="h-3 w-3 rounded-full bg-failed motion-safe:animate-pulse"
            />
            {status}
          </p>
          <div className="flex gap-2">{children}</div>
        </div>
      )}
      {recorder.error && (
        <p role="alert" className="mt-2 text-sm text-failed">
          {recorder.error}
        </p>
      )}
    </div>
  );
}
