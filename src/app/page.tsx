"use client";

import dynamic from "next/dynamic";

// Everything on screen depends on data saved in this browser, so render client-side only.
const App = dynamic(() => import("@/components/App"), {
  ssr: false,
  loading: () => <p className="p-8 text-center text-lg">Loading nextVerse…</p>,
});

export default function Home() {
  return <App />;
}
