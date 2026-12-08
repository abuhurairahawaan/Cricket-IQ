import { useEffect, useState } from "react";
import { Loader2, TriangleAlert } from "lucide-react";
import { playerToAnalyzeInput, predictTrajectory } from "../api/cricketApi";
import PageHero from "../components/hero/PageHero";
import PlayerSearch from "../components/search/PlayerSearch";
import PlayerCard from "../components/search/PlayerCard";
import PredictorForm from "../components/predictor/PredictorForm";
import LegendMatch from "../components/similarity/LegendMatch";
import Reveal from "../components/ui/Reveal";

const isCancel = (err) =>
  err?.code === "ERR_CANCELED" ||
  err?.name === "AbortError" ||
  err?.name === "CanceledError";

const MODES = [
  { id: "search", label: "Search player" },
  { id: "manual", label: "Enter stats" },
];

export default function CricketAnalyzer() {
  const [mode, setMode] = useState("search");
  const [player, setPlayer] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (mode !== "search" || !player) return undefined;

    const controller = new AbortController();
    setLoading(true);
    setError("");
    setResult(null);

    predictTrajectory(playerToAnalyzeInput(player, 1), 1, controller.signal)
      .then((r) => {
        if (!controller.signal.aborted) setResult(r);
      })
      .catch((err) => {
        if (isCancel(err)) return;
        setError(err?.message || "Could not find a match.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [player, mode]);

  const switchMode = (next) => {
    if (next === mode) return;
    setMode(next);
    setPlayer(null);
    setResult(null);
    setError("");
    setLoading(false);
  };

  return (
    <main>
      <PageHero
        eyebrow="Compare"
        title="Find the closest"
        highlight="match"
        subtitle="Pick a player and see which past cricketer had the most similar numbers at the same career stage."
      />

      <div className="brushed min-h-[60vh] px-6 pb-28 pt-14 sm:px-10">
        <div className="mx-auto max-w-7xl space-y-14">
          <Reveal
            className="relative z-20 w-full max-w-2xl space-y-5"
            y={24}
            scale={1}
          >
            <div
              role="group"
              aria-label="Input mode"
              className="grid max-w-sm grid-cols-2 border border-obsidian"
            >
              {MODES.map((m) => {
                const active = mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => switchMode(m.id)}
                    className={`py-3 font-display text-xl font-bold uppercase tracking-wider transition ${
                      active
                        ? "bg-obsidian text-white"
                        : "bg-white text-obsidian hover:bg-chrome-100"
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>

            {mode === "search" && <PlayerSearch onSelect={setPlayer} />}
          </Reveal>

          {mode === "manual" && (
            <Reveal className="relative z-10 max-w-4xl">
              <PredictorForm
                onStart={() => {
                  setLoading(true);
                  setError("");
                }}
                onResult={(r) => {
                  setResult(r);
                  setLoading(false);
                }}
                onError={() => setLoading(false)}
              />
              <p className="mt-3 text-xs text-chrome-500">
                The closest match is the same for every forecast horizon.
              </p>
            </Reveal>
          )}

          {error && (
            <div
              role="alert"
              className="flex max-w-2xl items-start gap-2.5 border-l-4 border-crimson bg-white px-4 py-3 text-sm text-crimson-deep"
            >
              <TriangleAlert size={17} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loading && (
            <div className="flex items-center gap-3 text-chrome-600">
              <Loader2 size={20} className="animate-spin text-crimson" />
              <span className="text-sm">Looking for the closest match…</span>
            </div>
          )}

          {mode === "search" && player && !loading && !error && (
            <PlayerCard player={player} trajectory={result} className="!mx-0" />
          )}

          {result?.comparison && !loading && (
            <LegendMatch comparison={result.comparison} input={result.input} />
          )}
        </div>
      </div>
    </main>
  );
}
