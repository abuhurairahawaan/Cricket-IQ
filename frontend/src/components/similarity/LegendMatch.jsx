import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fetchPlayerProfile, FALLBACK_PHOTO } from "../../api/sportsDb";
import GlassCard from "../ui/GlassCard";
import Reveal from "../ui/Reveal";
import AnimatedNumber from "../ui/AnimatedNumber";

const CRIMSON = "#e4112f";
const OBSIDIAN = "#0b0b0e";
const GRID = "#dfe2e6";
const AXIS = "#80868f";

function CompareTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="border-t-2 border-crimson bg-obsidian px-3 py-2 shadow-xl">
      <p className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-chrome-400">
        {label}
      </p>
      {payload.map((p) => (
        <p key={p.dataKey} className="text-sm text-chrome-200">
          <span
            className="mr-2 inline-block h-2 w-2"
            style={{
              backgroundColor: p.dataKey === "you" ? CRIMSON : "#ffffff",
            }}
          />
          {p.name}:{" "}
          <span className="font-display text-lg font-bold text-white">
            {Number(p.value).toFixed(2)}
          </span>
        </p>
      ))}
    </div>
  );
}

function TotalTile({ label, value, decimals = 0, missing = false }) {
  return (
    <div className="border border-[#2a2a31] bg-obsidian-3 px-4 py-3">
      <div className="font-display text-4xl font-extrabold leading-none text-white">
        {missing ? "\u2014" : <AnimatedNumber value={value} decimals={decimals} />}
      </div>
      <div className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-chrome-400">
        {label}
      </div>
    </div>
  );
}

export default function LegendMatch({ comparison, input }) {
  const [profile, setProfile] = useState(null);
  const [imgFailed, setImgFailed] = useState(false);

  const legendName = comparison?.similar_player_name;

  useEffect(() => {
    if (!legendName) return undefined;

    const controller = new AbortController();
    setProfile(null);
    setImgFailed(false);

    fetchPlayerProfile(legendName, controller.signal)
      .then((p) => {
        if (!controller.signal.aborted) setProfile(p);
      })
      .catch(() => {});

    return () => controller.abort();
  }, [legendName]);

  if (!comparison || !legendName) return null;

  const stage = comparison.similar_player_stage_stats || {};
  const total = comparison.similar_player_total_career_stats || {};

  const you = {
    runs: Number(input?.career_runs) || 0,
    avg: Number(input?.avg_run) || 0,
    sr: Number(input?.strike_rate) || 0,
  };

  const hasSr = stage.sr !== null && stage.sr !== undefined;
  const hasTotalSr = total.total_sr !== null && total.total_sr !== undefined;

  const chartData = [
    { metric: "Batting average", you: you.avg, legend: Number(stage.avg) || 0 },
    ...(hasSr
      ? [{ metric: "Strike rate", you: you.sr, legend: Number(stage.sr) || 0 }]
      : []),
  ];

  const photo = !imgFailed && profile?.photo ? profile.photo : FALLBACK_PHOTO;
  const photoLoading = profile === null;
  const subline = [profile?.nationality, profile?.team]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <Reveal className="lg:col-span-2" x={-30} y={0}>
        <GlassCard tone="dark" accent className="h-full p-6">
          <p className="kicker">Closest match</p>

          <div className="mt-5 flex items-center gap-5">
            <div className="relative h-28 w-28 shrink-0 overflow-hidden border-2 border-crimson bg-obsidian">
              <img
                src={photo}
                alt={`${legendName} portrait`}
                onError={() => setImgFailed(true)}
                draggable="false"
                className={`h-full w-full object-cover object-top transition-opacity duration-500 ${
                  photoLoading ? "opacity-0" : "opacity-100"
                }`}
              />
              {photoLoading && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 animate-pulse bg-white/5"
                />
              )}
            </div>

            <div className="min-w-0">
              <h3 className="font-display text-5xl font-black uppercase leading-[0.9] text-white">
                {legendName}
              </h3>
              {subline && (
                <p className="mt-2 truncate text-sm text-chrome-400">
                  {subline}
                </p>
              )}
            </div>
          </div>

          <p className="mt-6 text-sm leading-relaxed text-chrome-300">
            At career year{" "}
            <span className="font-bold text-white">
              {stage.career_year ?? "—"}
            </span>
            , this player had the most similar numbers to yours across matches,
            runs, batting average and strike rate.
          </p>

          <div className="mt-6">
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.25em] text-chrome-400">
              Full career
            </p>
            <div className="grid grid-cols-2 gap-3">
              <TotalTile label="Years" value={Number(total.total_years) || 0} />
              <TotalTile label="Runs" value={Number(total.total_runs) || 0} />
              <TotalTile
                label="Average"
                value={Number(total.total_avg) || 0}
                decimals={2}
              />
              <TotalTile
                label="Strike rate"
                value={Number(total.total_sr) || 0}
                missing={!hasTotalSr}
                decimals={2}
              />
            </div>
          </div>
        </GlassCard>
      </Reveal>

      <Reveal className="lg:col-span-3" x={30} y={0} delay={0.1}>
        <GlassCard accent className="h-full p-6">
          <h4 className="font-display text-3xl font-extrabold uppercase leading-none text-obsidian">
            Same career stage
          </h4>
          <p className="mt-1 text-xs text-chrome-500">
            Your player vs {legendName} at career year{" "}
            {stage.career_year ?? "—"}
          </p>

          <div className="mt-5 h-72 w-full">
            <ResponsiveContainer
              width="100%"
              height="100%"
              initialDimension={{ width: 520, height: 288 }}
            >
              <BarChart
                data={chartData}
                margin={{ top: 8, right: 8, left: -8, bottom: 0 }}
                barGap={6}
              >
                <CartesianGrid stroke={GRID} vertical={false} />
                <XAxis
                  dataKey="metric"
                  tick={{ fill: AXIS, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: AXIS, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={44}
                />
                <Tooltip
                  cursor={{ fill: "rgba(11,11,14,0.05)" }}
                  content={<CompareTooltip />}
                />
                <Legend
                  iconType="square"
                  wrapperStyle={{ color: "#40454c", fontSize: 12 }}
                />
                <Bar
                  dataKey="you"
                  name="Your player"
                  fill={CRIMSON}
                  animationDuration={1000}
                />
                <Bar
                  dataKey="legend"
                  name={legendName}
                  fill={OBSIDIAN}
                  animationDuration={1000}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="border-l-4 border-crimson bg-chrome-100 px-4 py-3">
              <div className="font-display text-4xl font-extrabold leading-none text-obsidian">
                <AnimatedNumber value={you.runs} />
              </div>
              <div className="label mt-1.5">Your career runs</div>
            </div>
            <div className="border-l-4 border-obsidian bg-chrome-100 px-4 py-3">
              <div className="font-display text-4xl font-extrabold leading-none text-obsidian">
                <AnimatedNumber value={Number(stage.runs) || 0} />
              </div>
              <div className="label mt-1.5">
                Their runs at year {stage.career_year ?? "—"}
              </div>
            </div>
          </div>
        </GlassCard>
      </Reveal>
    </div>
  );
}
