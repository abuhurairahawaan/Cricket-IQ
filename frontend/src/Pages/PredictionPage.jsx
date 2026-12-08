import { useMemo, useState } from "react";
import { playerToAnalyzeInput } from "../api/cricketApi";
import PageHero from "../components/hero/PageHero";
import PlayerSearch from "../components/search/PlayerSearch";
import PlayerCard from "../components/search/PlayerCard";
import PredictorForm from "../components/predictor/PredictorForm";
import TrajectoryCharts from "../components/predictor/TrajectoryCharts";
import LegendMatch from "../components/similarity/LegendMatch";
import Reveal from "../components/ui/Reveal";

function buildMatchedPlayer(trajectory) {
  const comp = trajectory?.comparison;
  const matchedName = comp?.similar_player_name;
  if (!matchedName) return null;

  const stage = comp.similar_player_stage_stats || {};
  const input = trajectory?.input || {};

  return {
    player_name: matchedName,
    country: "Nearest Match",
    years_played: stage.career_year ?? input.player_years ?? 1,
    matches: stage.matches ?? input.matches_played ?? 0,
    runs: stage.runs ?? input.career_runs ?? 0,
    average: stage.avg ?? input.avg_run ?? 0,
    strike_rate: stage.sr ?? input.strike_rate ?? 0,
  };
}

export default function PredictionPage() {
  const [player, setPlayer] = useState(null);
  const [formSeed, setFormSeed] = useState(undefined);
  const [formKey, setFormKey] = useState("manual");
  const [trajectory, setTrajectory] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSelect = (p) => {
    setPlayer(p);
    setFormSeed(playerToAnalyzeInput(p, 1));
    setFormKey(p.player_name);
    setTrajectory(null);
    setLoading(false);
  };

  const handleManualInput = () => {
    if (player) {
      setPlayer(null);
      setTrajectory(null);
    }
  };

  const cardPlayer = useMemo(
    () => player || buildMatchedPlayer(trajectory),
    [player, trajectory],
  );

  return (
    <main>
      <PageHero
        eyebrow="Forecast"
        title="Five-year"
        highlight="outlook"
        subtitle="Search a player to fill in the numbers, or type your own. The model runs once per forecast year."
      />

      <div className="brushed min-h-[60vh] px-6 pb-28 pt-14 sm:px-10">
        <div className="mx-auto max-w-7xl space-y-14">
          <Reveal className="relative z-20 max-w-2xl" y={24} scale={1}>
            <PlayerSearch onSelect={handleSelect} />
            <p className="mt-3 text-xs text-chrome-500">
              Optional. Or enter custom stats below to find and display the
              nearest historical match.
            </p>
          </Reveal>

          <div className="relative z-10 grid items-start gap-8 lg:grid-cols-3">
            <Reveal className="lg:col-span-2" x={-30} y={0}>
              <PredictorForm
                key={formKey}
                initialValues={formSeed}
                autoRun={Boolean(player)}
                onManualInput={handleManualInput}
                onStart={() => setLoading(true)}
                onResult={(result) => {
                  setTrajectory(result);
                  setLoading(false);
                }}
                onError={() => setLoading(false)}
              />
            </Reveal>

            <Reveal x={30} y={0} delay={0.1}>
              {cardPlayer ? (
                <div>
                  {!player && (
                    <p className="mb-2 text-center text-[11px] font-bold uppercase tracking-[0.2em] text-crimson">
                      Nearest Historical Match
                    </p>
                  )}
                  <PlayerCard player={cardPlayer} trajectory={trajectory} />
                </div>
              ) : (
                <div className="flex aspect-[4/5] w-full max-w-sm flex-col items-center justify-center border-2 border-dashed border-chrome-400 p-8 text-center">
                  <p className="font-display text-3xl font-extrabold uppercase leading-none text-chrome-500">
                    No player selected
                  </p>
                  <p className="mt-3 text-sm text-chrome-500">
                    Search a player or enter manual stats to reveal the nearest
                    match card.
                  </p>
                </div>
              )}
            </Reveal>
          </div>

          <TrajectoryCharts trajectory={trajectory} loading={loading} />

          {trajectory?.comparison && (
            <LegendMatch
              comparison={trajectory.comparison}
              input={trajectory.input}
            />
          )}
        </div>
      </div>
    </main>
  );
}
