import client from "./client";
import { getDataSource } from "./dataSource";

const toInt = (value) => Math.max(0, Math.round(Number(value) || 0));
const toFloat = (value) => Number(value) || 0;

/**
 * GET /players/search?name=
 * Returns: [{ player_name, country, years_played, matches, runs, average, strike_rate }]
 */
export async function searchPlayers(name, signal) {
  const query = (name || "").trim();
  if (!query) return [];

  const { data } = await client.get("/players/search", {
    params: { name: query, source: getDataSource() },
    signal,
  });

  return Array.isArray(data?.players) ? data.players : [];
}

/**
 * POST /analyze  (matches the PlayerInput Pydantic schema exactly)
 * {
 *   career_runs: int, player_years: int, strike_rate: float,
 *   avg_run: float, matches_played: int, years_to_predict: int
 * }
 */
export async function analyzePlayer(input, signal) {
  const payload = {
    career_runs: toInt(input.career_runs),
    player_years: Math.max(1, toInt(input.player_years)),
    strike_rate: toFloat(input.strike_rate),
    avg_run: toFloat(input.avg_run),
    matches_played: toInt(input.matches_played),
    years_to_predict: Math.max(1, toInt(input.years_to_predict)),
    source: getDataSource(),
  };

  const { data } = await client.post("/analyze", payload, { signal });

  if (data?.error) {
    throw new Error(data.error);
  }

  return data;
}

/**
 * /analyze returns one prediction per call for a single horizon.
 * This calls it for years_to_predict = 1..horizon in parallel and
 * assembles a series for charting.
 *
 * Returns:
 * {
 *   input,                 // echo of input stats from the API
 *   points: [{ year, label, runs, strikeRate, average }],
 *   comparison,            // KNN similar player (identical across horizons)
 * }
 */
export async function predictTrajectory(input, horizon = 5, signal) {
  const years = Array.from({ length: horizon }, (_, i) => i + 1);

  const responses = await Promise.all(
    years.map((y) => analyzePlayer({ ...input, years_to_predict: y }, signal)),
  );

  const points = responses.map((res, i) => ({
    year: years[i],
    label: `Year ${years[i]}`,
    runs: res.predicted_performance.predicted_additional_runs,
    strikeRate: res.predicted_performance.predicted_strike_rate,
    average: res.predicted_performance.predicted_average,
  }));

  return {
    input: responses[0].input_stats,
    points,
    comparison: responses[0].comparison_with_past_player,
  };
}

/**
 * Maps a /players/search result row to the /analyze input shape.
 */
export function playerToAnalyzeInput(player, yearsToPredict = 1) {
  return {
    career_runs: player.runs,
    player_years: Math.max(1, player.years_played),
    strike_rate: player.strike_rate ?? 0,
    avg_run: player.average,
    matches_played: player.matches,
    years_to_predict: yearsToPredict,
  };
}
