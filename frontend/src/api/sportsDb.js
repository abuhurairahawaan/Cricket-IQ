const SPORTSDB_KEY = "123";
const SPORTSDB = `https://www.thesportsdb.com/api/v1/json/${SPORTSDB_KEY}/searchplayers.php`;
const WIKI_API = "https://en.wikipedia.org/w/api.php";
export const FALLBACK_PHOTO = "/silhouette.svg";

const cache = new Map();
let sportsDbDisabled = false;

const emptyProfile = () => ({
  found: false,
  hasRealPhoto: false,
  photo: FALLBACK_PHOTO,
  name: "",
  nationality: "",
  team: "",
  position: "",
  born: "",
  height: "",
  description: "",
  source: "none",
});

const toHttps = (url) => (url ? url.replace(/^http:\/\//i, "https://") : "");

const isAbort = (err) => err?.name === "AbortError";

function parseName(raw) {
  let n = raw
    .replace(/\(.*?\)/g, "")
    .replace(/[†*]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (n.includes(",")) {
    const [last, first = ""] = n.split(",").map((s) => s.trim());
    n = `${first} ${last}`.trim();
  }

  const parts = n.split(" ").filter(Boolean);
  const surname = parts[parts.length - 1] || n;
  const first = parts.length > 1 ? parts[0] : "";
  const initialsOnly =
    Boolean(first) && /^[A-Z]{1,3}$/.test(first.replace(/\./g, ""));

  const queries = [n];
  if (parts.length > 2 && !initialsOnly) queries.push(`${parts[0]} ${surname}`);
  if (parts.length > 1) queries.push(surname);

  return {
    full: n,
    surname,
    first,
    initialsOnly,
    queries: [...new Set(queries)],
  };
}

async function queryDb(name, signal) {
  if (sportsDbDisabled) return [];

  try {
    const res = await fetch(`${SPORTSDB}?p=${encodeURIComponent(name)}`, {
      signal,
    });
    if (!res.ok) {
      if (res.status === 401 || res.status === 403 || res.status === 429) {
        sportsDbDisabled = true;
      }
      return [];
    }
    const json = await res.json();
    return Array.isArray(json?.player) ? json.player : [];
  } catch (err) {
    if (isAbort(err)) throw err;
    sportsDbDisabled = true;
    return [];
  }
}

function pickCricketer(list, target) {
  const surname = target.surname.toLowerCase();

  const pool = list.filter((p) => {
    if ((p.strSport || "").toLowerCase() !== "cricket") return false;
    const candidate = (p.strPlayer || "").toLowerCase();
    if (!candidate.includes(surname)) return false;
    if (!target.first) return true;
    if (target.initialsOnly) {
      return candidate.startsWith(target.first[0].toLowerCase());
    }
    return candidate.includes(target.first.toLowerCase());
  });

  if (pool.length === 0) return null;
  return pool.find((p) => p.strCutout || p.strThumb || p.strRender) || pool[0];
}

function fromDb(player) {
  const image = player.strCutout || player.strThumb || player.strRender || "";
  return {
    found: true,
    hasRealPhoto: Boolean(image),
    photo: image ? toHttps(image) : FALLBACK_PHOTO,
    name: player.strPlayer || "",
    nationality: player.strNationality || "",
    team: player.strTeam || "",
    position: player.strPosition || "",
    born: player.dateBorn || "",
    height: player.strHeight || "",
    description: player.strDescriptionEN || "",
    source: "thesportsdb",
  };
}

async function wikiLookup(target, signal) {
  try {
    const params = new URLSearchParams({
      action: "query",
      format: "json",
      origin: "*",
      generator: "search",
      gsrsearch: `${target.full} cricketer`,
      gsrlimit: "5",
      prop: "pageimages|description",
      piprop: "thumbnail",
      pithumbsize: "600",
    });

    const res = await fetch(`${WIKI_API}?${params.toString()}`, { signal });
    if (!res.ok) return null;

    const json = await res.json();
    const pages = Object.values(json?.query?.pages || {}).sort(
      (a, b) => (a.index || 0) - (b.index || 0),
    );

    const surname = target.surname.toLowerCase();

    return (
      pages.find(
        (p) =>
          p.thumbnail?.source &&
          /cricket/i.test(p.description || "") &&
          (p.title || "").toLowerCase().includes(surname),
      ) || null
    );
  } catch (err) {
    if (isAbort(err)) throw err;
    return null;
  }
}

/**
 * Fetches portrait + metadata for a cricketer.
 * 1) TheSportsDB (skipped for the session if it errors out)
 * 2) Wikipedia thumbnail fallback (always attempted when no photo yet)
 * Always resolves with a usable photo URL (silhouette if nothing is found).
 */
export async function fetchPlayerProfile(playerName, signal) {
  const raw = (playerName || "").trim();
  if (!raw) return emptyProfile();

  const key = raw.toLowerCase();
  if (cache.has(key)) return cache.get(key);

  try {
    const target = parseName(raw);
    let profile = null;

    for (const q of target.queries) {
      if (sportsDbDisabled) break;
      const hit = pickCricketer(await queryDb(q, signal), target);
      if (hit) {
        profile = fromDb(hit);
        if (profile.hasRealPhoto) break;
      }
    }

    if (!profile?.hasRealPhoto) {
      const wiki = await wikiLookup(target, signal);
      if (wiki) {
        const base = profile || emptyProfile();
        profile = {
          ...base,
          found: true,
          hasRealPhoto: true,
          photo: toHttps(wiki.thumbnail.source),
          name: base.name || wiki.title,
          description: base.description || wiki.description || "",
          source:
            base.source === "thesportsdb"
              ? "thesportsdb+wikipedia"
              : "wikipedia",
        };
      }
    }

    const result = profile || emptyProfile();
    cache.set(key, result);
    return result;
  } catch (err) {
    if (isAbort(err)) throw err;
    return emptyProfile();
  }
}
