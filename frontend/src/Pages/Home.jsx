import { useMemo, useState } from "react";
import { motion, useScroll, useSpring } from "framer-motion";
import { ArrowDown, Loader2 } from "lucide-react";
import { playerToAnalyzeInput } from "../api/cricketApi";
import HeroVideo from "../components/hero/HeroVideo";
import PlayerSearch from "../components/search/PlayerSearch";
import PlayerCard from "../components/search/PlayerCard";
import PredictorForm from "../components/predictor/PredictorForm";
import TrajectoryCharts from "../components/predictor/TrajectoryCharts";
import LegendMatch from "../components/similarity/LegendMatch";
import Reveal from "../components/ui/Reveal";
import SectionHeading from "../components/ui/SectionHeading";

const scrollToId = (id) =>
  document
    .getElementById(id)
    ?.scrollIntoView({ behavior: "smooth", block: "start" });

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

export default function Home() {
  const [player, setPlayer] = useState(null);
  const [formSeed, setFormSeed] = useState(undefined);
  const [formKey, setFormKey] = useState("manual");
  const [trajectory, setTrajectory] = useState(null);
  const [loading, setLoading] = useState(false);

  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 30,
    mass: 0.3,
  });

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
    <main className="relative">
      <motion.div
        aria-hidden="true"
        style={{ scaleX: progress }}
        className="fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-crimson"
      />

      <HeroVideo />

      <section
        id="search"
        className="brushed relative z-20 px-6 py-24 sm:px-10 sm:py-32"
      >
        <div className="mx-auto grid max-w-7xl items-start gap-14 lg:grid-cols-12">
          <div className="relative z-20 space-y-10 lg:col-span-7">
            <SectionHeading
              eyebrow="Player search"
              title="Find a"
              highlight="player"
              subtitle="Search the career database, pull up a player card, and send their numbers straight into the forecast."
            />

            <Reveal y={28} scale={1} delay={0.1}>
              <PlayerSearch onSelect={handleSelect} />
            </Reveal>

            {cardPlayer && (
              <button
                type="button"
                onClick={() => scrollToId("predictor")}
                className="btn btn-dark"
              >
                {loading ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <ArrowDown size={18} strokeWidth={3} />
                )}
                {loading
                  ? "Calculating…"
                  : trajectory
                    ? "See the forecast"
                    : "Go to forecast"}
              </button>
            )}
          </div>

          <Reveal
            x={40}
            y={0}
            delay={0.1}
            className="relative z-10 lg:col-span-5"
          >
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
              <div className="mx-auto flex aspect-[4/5] w-full max-w-sm flex-col items-center justify-center border-2 border-dashed border-chrome-400 p-8 text-center">
                <p className="font-display text-4xl font-extrabold uppercase leading-none text-chrome-500">
                  No player
                  <br />
                  selected
                </p>
                <p className="mt-4 text-sm text-chrome-500">
                  Search a player or enter manual stats below to build a profile
                  card.
                </p>
              </div>
            )}
          </Reveal>
        </div>
      </section>

      <section
        id="predictor"
        className="relative z-10 border-y border-chrome-300 bg-chrome-50 px-6 py-24 sm:px-10 sm:py-32"
      >
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="Forecast"
            title="Next"
            highlight="five years"
            subtitle={
              player
                ? `Forecast for ${player.player_name}. Change any value and run it again.`
                : "Pick a player above to fill in the numbers, or type your own."
            }
          />

          <Reveal className="mt-12 max-w-4xl" y={48}>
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

          <div className="mt-14">
            {trajectory || loading ? (
              <TrajectoryCharts trajectory={trajectory} loading={loading} />
            ) : (
              <p className="max-w-xl border-l-4 border-crimson bg-white px-5 py-4 text-sm text-chrome-600">
                Run the forecast to see projected runs, batting average and
                strike rate for each year.
              </p>
            )}
          </div>
        </div>
      </section>

      <section
        id="similarity"
        className="carbon relative z-10 px-6 pb-28 pt-24 sm:px-10 sm:pt-32"
      >
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            tone="dark"
            eyebrow="Comparison"
            title="Who played"
            highlight="like this?"
            subtitle="Every past player is compared at the same career stage. The closest match is shown here."
          />

          <div className="mt-12">
            {trajectory?.comparison ? (
              <LegendMatch
                comparison={trajectory.comparison}
                input={trajectory.input}
              />
            ) : (
              <p className="max-w-xl border-l-4 border-crimson bg-obsidian-2 px-5 py-4 text-sm text-chrome-300">
                Your closest match appears here once you run a forecast.
              </p>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
