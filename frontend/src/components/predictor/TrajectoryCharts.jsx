import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import GlassCard from "../ui/GlassCard";
import Reveal from "../ui/Reveal";
import AnimatedNumber from "../ui/AnimatedNumber";

const CRIMSON = "#e4112f";
const OBSIDIAN = "#0b0b0e";
const GRID = "#dfe2e6";
const AXIS = "#80868f";
const INITIAL = { width: 480, height: 256 };

const axisProps = {
  tick: { fill: AXIS, fontSize: 12 },
  axisLine: false,
  tickLine: false,
};

const compact = (v) =>
  Math.abs(v) >= 1000 ? `${Math.round((v / 1000) * 10) / 10}k` : String(v);

function ChartTooltip({ active, payload, label, decimals = 0, suffix = "" }) {
  if (!active || !payload?.length) return null;
  const value = Number(payload[0].value);
  return (
    <div className="border-t-2 border-crimson bg-obsidian px-3 py-2 shadow-xl">
      <p className="text-[10px] font-semibold uppercase tracking-widest text-chrome-400">
        {label}
      </p>
      <p className="font-display text-2xl font-extrabold text-white">
        {value.toLocaleString("en-US", {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        })}
        {suffix}
      </p>
    </div>
  );
}

function Delta({ value }) {
  if (!Number.isFinite(value)) return null;
  const up = value >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-chrome-600">
      <Icon size={14} className="text-crimson" strokeWidth={3} />
      {up ? "+" : ""}
      {value.toFixed(2)} vs current
    </span>
  );
}

function StatTile({ label, children, footer, dark = false }) {
  return (
    <GlassCard tone={dark ? "dark" : "light"} accent className="p-5">
      <p
        className={`text-[11px] font-semibold uppercase tracking-[0.22em] ${
          dark ? "text-chrome-400" : "text-chrome-500"
        }`}
      >
        {label}
      </p>
      <p
        className={`mt-2 font-display text-6xl font-black leading-none ${
          dark ? "text-white" : "text-obsidian"
        }`}
      >
        {children}
      </p>
      <div className="mt-3 min-h-[1.1rem]">{footer}</div>
    </GlassCard>
  );
}

function ChartCard({ title, subtitle, children, className = "" }) {
  return (
    <GlassCard className={`p-5 sm:p-6 ${className}`}>
      <div className="mb-4">
        <h4 className="font-display text-3xl font-extrabold uppercase leading-none text-obsidian">
          {title}
        </h4>
        <p className="mt-1 text-xs text-chrome-500">{subtitle}</p>
      </div>
      <div className="h-64 w-full">{children}</div>
    </GlassCard>
  );
}

export default function TrajectoryCharts({ trajectory, loading = false }) {
  if (loading && !trajectory) {
    return (
      <div className="space-y-6" aria-busy="true">
        <div className="grid gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-36 animate-pulse bg-chrome-200" />
          ))}
        </div>
        <div className="h-80 animate-pulse bg-chrome-200" />
      </div>
    );
  }

  const points = trajectory?.points;
  if (!points?.length) return null;

  const input = trajectory.input || {};
  const last = points[points.length - 1];
  const avgDelta = last.average - Number(input.avg_run);
  const hasSr = last.strikeRate !== null && last.strikeRate !== undefined;
  const srDelta = hasSr ? last.strikeRate - Number(input.strike_rate) : NaN;

  return (
    <div className="space-y-6">
      <Reveal>
        <div className="grid gap-4 sm:grid-cols-3">
          <StatTile
            dark
            label={`Predicted runs · ${last.label}`}
            footer={
              <span className="text-xs text-chrome-400">
                Model output for a {last.year}-year horizon
              </span>
            }
          >
            <AnimatedNumber value={last.runs} />
          </StatTile>

          <StatTile
            label="Predicted average"
            footer={<Delta value={avgDelta} />}
          >
            <AnimatedNumber value={last.average} decimals={2} />
          </StatTile>

          <StatTile
            label="Predicted strike rate"
            footer={
              hasSr ? (
                <Delta value={srDelta} />
              ) : (
                <span className="text-xs text-chrome-500">
                  Not available for this data source
                </span>
              )
            }
          >
            {hasSr ? (
              <AnimatedNumber value={last.strikeRate} decimals={2} />
            ) : (
              "\u2014"
            )}
          </StatTile>
        </div>
      </Reveal>

      <Reveal delay={0.05}>
        <ChartCard
          title="Predicted runs"
          subtitle="Additional runs predicted by the model for each forecast horizon"
        >
          <ResponsiveContainer
            width="100%"
            height="100%"
            initialDimension={INITIAL}
          >
            <BarChart
              data={points}
              margin={{ top: 8, right: 8, left: -8, bottom: 0 }}
            >
              <CartesianGrid stroke={GRID} vertical={false} />
              <XAxis dataKey="label" {...axisProps} />
              <YAxis {...axisProps} tickFormatter={compact} width={52} />
              <Tooltip
                cursor={{ fill: "rgba(11,11,14,0.05)" }}
                content={<ChartTooltip suffix=" runs" />}
              />
              <Bar dataKey="runs" animationDuration={1000}>
                {points.map((p, i) => (
                  <Cell
                    key={p.label}
                    fill={i === points.length - 1 ? CRIMSON : OBSIDIAN}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </Reveal>

      <div className="grid gap-6 lg:grid-cols-2">
        <Reveal delay={0.05}>
          <ChartCard
            title="Batting average"
            subtitle="Dashed line marks the current average"
          >
            <ResponsiveContainer
              width="100%"
              height="100%"
              initialDimension={INITIAL}
            >
              <AreaChart
                data={points}
                margin={{ top: 8, right: 12, left: -8, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="fillAvg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={CRIMSON} stopOpacity={0.22} />
                    <stop offset="100%" stopColor={CRIMSON} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={GRID} vertical={false} />
                <XAxis dataKey="label" {...axisProps} />
                <YAxis
                  {...axisProps}
                  width={44}
                  domain={["dataMin - 2", "dataMax + 2"]}
                  tickFormatter={(v) => Math.round(v * 10) / 10}
                />
                <Tooltip content={<ChartTooltip decimals={2} />} />
                {Number.isFinite(Number(input.avg_run)) && (
                  <ReferenceLine
                    y={Number(input.avg_run)}
                    stroke={OBSIDIAN}
                    strokeDasharray="5 5"
                    label={{
                      value: "Current",
                      fill: AXIS,
                      fontSize: 11,
                      position: "insideTopRight",
                    }}
                  />
                )}
                <Area
                  type="monotone"
                  dataKey="average"
                  stroke={CRIMSON}
                  strokeWidth={3}
                  fill="url(#fillAvg)"
                  dot={{
                    r: 4,
                    fill: CRIMSON,
                    stroke: "#ffffff",
                    strokeWidth: 2,
                  }}
                  activeDot={{ r: 6 }}
                  animationDuration={1000}
                />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>
        </Reveal>

        {hasSr && (
        <Reveal delay={0.12}>
          <ChartCard
            title="Strike rate"
            subtitle="Dashed line marks the current strike rate"
          >
            <ResponsiveContainer
              width="100%"
              height="100%"
              initialDimension={INITIAL}
            >
              <LineChart
                data={points}
                margin={{ top: 8, right: 12, left: -8, bottom: 0 }}
              >
                <CartesianGrid stroke={GRID} vertical={false} />
                <XAxis dataKey="label" {...axisProps} />
                <YAxis
                  {...axisProps}
                  width={44}
                  domain={["dataMin - 3", "dataMax + 3"]}
                  tickFormatter={(v) => Math.round(v * 10) / 10}
                />
                <Tooltip content={<ChartTooltip decimals={2} />} />
                {Number.isFinite(Number(input.strike_rate)) && (
                  <ReferenceLine
                    y={Number(input.strike_rate)}
                    stroke={CRIMSON}
                    strokeDasharray="5 5"
                    label={{
                      value: "Current",
                      fill: AXIS,
                      fontSize: 11,
                      position: "insideTopRight",
                    }}
                  />
                )}
                <Line
                  type="monotone"
                  dataKey="strikeRate"
                  stroke={OBSIDIAN}
                  strokeWidth={3}
                  dot={{
                    r: 4,
                    fill: OBSIDIAN,
                    stroke: "#ffffff",
                    strokeWidth: 2,
                  }}
                  activeDot={{ r: 6, fill: CRIMSON }}
                  animationDuration={1000}
                />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>
        </Reveal>
        )}
      </div>
    </div>
  );
}
