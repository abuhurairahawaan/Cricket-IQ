import { useEffect, useRef, useState } from "react";
import { Loader2, TriangleAlert } from "lucide-react";
import { predictTrajectory } from "../../api/cricketApi";
import { useDataSource } from "../../context/DataSourceContext";
import GlassCard from "../ui/GlassCard";

const HORIZONS = [1, 2, 3, 4, 5];

const FIELDS = [
  {
    name: "career_runs",
    label: "Career runs",
    placeholder: "e.g. 12000",
    min: 0,
    max: 100000,
    step: 1,
    int: true,
  },
  {
    name: "matches_played",
    label: "Matches played",
    placeholder: "e.g. 250",
    min: 1,
    max: 1500,
    step: 1,
    int: true,
  },
  {
    name: "avg_run",
    label: "Batting average",
    placeholder: "e.g. 45.5",
    min: 0,
    max: 200,
    step: 0.01,
    int: false,
  },
  {
    name: "strike_rate",
    label: "Strike rate",
    placeholder: "e.g. 88.2",
    min: 1,
    max: 400,
    step: 0.01,
    int: false,
  },
  {
    name: "player_years",
    label: "Years played",
    placeholder: "e.g. 8",
    min: 1,
    max: 30,
    step: 1,
    int: true,
  },
];

const isCancel = (err) =>
  err?.code === "ERR_CANCELED" ||
  err?.name === "AbortError" ||
  err?.name === "CanceledError";

const str = (v) => {
  if (v === undefined || v === null || Number.isNaN(Number(v))) return "";
  return String(Math.round(Number(v) * 100) / 100);
};

const toFormValues = (src) => ({
  career_runs: str(src?.career_runs),
  matches_played: str(src?.matches_played),
  avg_run: str(src?.avg_run),
  strike_rate: str(src?.strike_rate),
  player_years: str(src?.player_years),
});

const toPayload = (values) => ({
  career_runs: Math.round(Number(values.career_runs)),
  matches_played: Math.round(Number(values.matches_played)),
  avg_run: Number(values.avg_run),
  strike_rate: Number(values.strike_rate) || 0,
  player_years: Math.round(Number(values.player_years)),
});

function validate(values, source = "csv") {
  const errors = {};
  FIELDS.forEach((f) => {
    const raw = String(values[f.name] ?? "").trim();
    // The scraped data has no strike rate, so it is optional there.
    if (raw === "" && f.name === "strike_rate" && source === "scraped") return;
    if (raw === "") {
      errors[f.name] = "Required";
      return;
    }
    const n = Number(raw);
    if (!Number.isFinite(n)) {
      errors[f.name] = "Enter a valid number";
    } else if (f.int && !Number.isInteger(n)) {
      errors[f.name] = "Whole numbers only";
    } else if (n < f.min) {
      errors[f.name] = `Minimum is ${f.min}`;
    } else if (n > f.max) {
      errors[f.name] = `Maximum is ${f.max.toLocaleString("en-US")}`;
    }
  });
  return errors;
}

export default function PredictorForm({
  initialValues,
  autoRun = false,
  onManualInput,
  onStart,
  onResult,
  onError,
  className = "",
}) {
  const { source } = useDataSource();
  const initKey = initialValues ? JSON.stringify(initialValues) : "";

  const [values, setValues] = useState(() => toFormValues(initialValues));
  const [errors, setErrors] = useState({});
  const [horizon, setHorizon] = useState(5);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState("");

  const abortRef = useRef(null);
  const horizonRef = useRef(5);
  const cbRef = useRef({ onStart, onResult, onError, onManualInput });

  useEffect(() => {
    cbRef.current = { onStart, onResult, onError, onManualInput };
  });

  useEffect(() => () => abortRef.current?.abort(), []);

  async function execute(payload) {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setFormError("");
    cbRef.current.onStart?.(payload);

    try {
      const result = await predictTrajectory(
        payload,
        horizonRef.current,
        controller.signal,
      );
      if (controller.signal.aborted) return;
      cbRef.current.onResult?.(result, payload);
    } catch (err) {
      if (isCancel(err)) return;
      setFormError(err?.message || "Forecast failed. Please try again.");
      cbRef.current.onError?.(err);
    } finally {
      if (abortRef.current === controller) setLoading(false);
    }
  }

  useEffect(() => {
    if (!initKey) return;
    const next = toFormValues(JSON.parse(initKey));
    setValues(next);
    setErrors({});
    setFormError("");

    if (autoRun && Object.keys(validate(next, source)).length === 0) {
      execute(toPayload(next));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initKey]);

  const handleChange = (name) => (e) => {
    const value = e.target.value;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
    cbRef.current.onManualInput?.();
  };

  const handleHorizon = (h) => {
    horizonRef.current = h;
    setHorizon(h);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const found = validate(values, source);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    execute(toPayload(values));
  };

  return (
    <GlassCard accent className={`p-6 sm:p-8 ${className}`}>
      <form onSubmit={handleSubmit} noValidate>
        <div className="grid gap-5 sm:grid-cols-2">
          {FIELDS.map((f) => (
            <div key={f.name}>
              <label htmlFor={`pf-${f.name}`} className="label mb-1.5 block">
                {f.label}
              </label>
              <input
                id={`pf-${f.name}`}
                type="number"
                inputMode={f.int ? "numeric" : "decimal"}
                step={f.step}
                min={f.min}
                max={f.max}
                value={values[f.name]}
                onChange={handleChange(f.name)}
                placeholder={f.placeholder}
                aria-invalid={errors[f.name] ? "true" : "false"}
                className={`field ${
                  errors[f.name]
                    ? "!border-crimson !shadow-[0_0_0_3px_rgba(228,17,47,0.16)]"
                    : ""
                }`}
              />
              {errors[f.name] && (
                <p
                  role="alert"
                  className="mt-1.5 text-xs font-medium text-crimson-deep"
                >
                  {errors[f.name]}
                </p>
              )}
            </div>
          ))}

          <div>
            <span className="label mb-1.5 block">Forecast horizon</span>
            <div
              role="group"
              aria-label="Forecast horizon in years"
              className="grid grid-cols-5 border border-obsidian"
            >
              {HORIZONS.map((h) => {
                const selected = h === horizon;
                return (
                  <button
                    key={h}
                    type="button"
                    onClick={() => handleHorizon(h)}
                    aria-pressed={selected}
                    className={`py-2.5 font-display text-xl font-extrabold transition ${
                      selected
                        ? "bg-obsidian text-white"
                        : "bg-white text-obsidian hover:bg-chrome-100"
                    }`}
                  >
                    {h}Y
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {formError && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 border-l-4 border-crimson bg-crimson/5 px-4 py-3 text-sm text-crimson-deep"
          >
            <TriangleAlert size={17} className="mt-0.5 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="btn btn-crimson mt-7 w-full !py-4 !text-2xl"
        >
          {loading ? (
            <>
              <Loader2 size={22} className="animate-spin" />
              Calculating…
            </>
          ) : (
            `Forecast ${horizon} ${horizon === 1 ? "year" : "years"}`
          )}
        </button>
      </form>
    </GlassCard>
  );
}
