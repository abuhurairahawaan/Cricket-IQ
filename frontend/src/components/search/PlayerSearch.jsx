import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Search, X } from "lucide-react";
import { searchPlayers } from "../../api/cricketApi";
import { fetchPlayerProfile } from "../../api/sportsDb";
import useDebounce from "../../hooks/useDebounce";

const isCancel = (err) =>
  err?.code === "ERR_CANCELED" ||
  err?.name === "AbortError" ||
  err?.name === "CanceledError";

const initials = (name = "") =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

const MAX_PARALLEL = 2;
let activeJobs = 0;
const waiting = [];

function schedule(task) {
  return new Promise((resolve, reject) => {
    const run = () => {
      activeJobs += 1;
      task()
        .then(resolve, reject)
        .finally(() => {
          activeJobs -= 1;
          const next = waiting.shift();
          if (next) next();
        });
    };
    if (activeJobs < MAX_PARALLEL) run();
    else waiting.push(run);
  });
}

function RowAvatar({ name }) {
  const [photo, setPhoto] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    setPhoto(null);

    schedule(() =>
      controller.signal.aborted
        ? Promise.resolve(null)
        : fetchPlayerProfile(name, controller.signal),
    )
      .then((profile) => {
        if (!controller.signal.aborted && profile?.hasRealPhoto) {
          setPhoto(profile.photo);
        }
      })
      .catch(() => {});

    return () => controller.abort();
  }, [name]);

  return (
    <span className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden bg-obsidian font-display text-lg font-bold text-white">
      {initials(name)}
      {photo && (
        <img
          src={photo}
          alt=""
          draggable="false"
          onError={() => setPhoto(null)}
          className="absolute inset-0 h-full w-full object-cover object-top"
        />
      )}
    </span>
  );
}

export default function PlayerSearch({
  onSelect,
  placeholder = "Search a cricketer, e.g. Babar Azam",
  autoFocus = false,
  className = "",
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const wrapRef = useRef(null);
  const skipValueRef = useRef(null);
  const debounced = useDebounce(query, 300);

  useEffect(() => {
    if (skipValueRef.current !== null && debounced === skipValueRef.current) {
      return undefined;
    }

    const term = debounced.trim();

    if (term.length < 2) {
      setResults([]);
      setLoading(false);
      setSearched(false);
      setError("");
      return undefined;
    }

    const controller = new AbortController();
    setLoading(true);
    setError("");

    searchPlayers(term, controller.signal)
      .then((players) => {
        if (controller.signal.aborted) return;
        setResults(players);
        setSearched(true);
        setActive(-1);
      })
      .catch((err) => {
        if (isCancel(err)) return;
        setResults([]);
        setSearched(true);
        setError(err?.message || "Search failed.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [debounced]);

  useEffect(() => {
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const handleChange = (e) => {
    skipValueRef.current = null;
    setQuery(e.target.value);
    setOpen(true);
  };

  const handleSelect = (player) => {
    skipValueRef.current = player.player_name;
    setQuery(player.player_name);
    setOpen(false);
    setActive(-1);
    onSelect?.(player);
  };

  const handleClear = () => {
    skipValueRef.current = null;
    setQuery("");
    setResults([]);
    setSearched(false);
    setError("");
    setOpen(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Escape") {
      setOpen(false);
      return;
    }
    if (!results.length) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (i + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (i <= 0 ? results.length - 1 : i - 1));
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      handleSelect(results[active]);
    }
  };

  const showPanel =
    open && query.trim().length >= 2 && (loading || searched || error);

  return (
    <div ref={wrapRef} className={`relative w-full ${className}`}>
      <div className="flex items-center gap-3 border-2 border-obsidian bg-white px-5 py-4 transition focus-within:border-crimson focus-within:shadow-[0_0_0_4px_rgba(228,17,47,0.14)]">
        <Search size={22} className="shrink-0 text-crimson" strokeWidth={2.5} />
        <input
          type="text"
          role="combobox"
          aria-expanded={showPanel ? "true" : "false"}
          aria-controls="player-search-list"
          aria-autocomplete="list"
          aria-activedescendant={
            active >= 0 ? `player-option-${active}` : undefined
          }
          autoFocus={autoFocus}
          autoComplete="off"
          spellCheck="false"
          value={query}
          onChange={handleChange}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="w-full bg-transparent text-lg text-obsidian placeholder-chrome-500 outline-none"
        />
        {loading && (
          <Loader2
            size={18}
            className="shrink-0 animate-spin text-chrome-500"
          />
        )}
        {query && !loading && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear search"
            className="shrink-0 p-1 text-chrome-500 transition hover:text-crimson"
          >
            <X size={18} />
          </button>
        )}
      </div>

      <AnimatePresence>
        {showPanel && (
          <motion.ul
            id="player-search-list"
            role="listbox"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="absolute inset-x-0 top-full z-30 mt-1 max-h-96 overflow-y-auto border border-chrome-300 border-t-[3px] border-t-crimson bg-white shadow-[0_20px_50px_rgba(11,11,14,0.18)]"
          >
            {loading && results.length === 0 && (
              <li className="px-4 py-3 text-sm text-chrome-600">Searching…</li>
            )}

            {error && (
              <li
                role="alert"
                className="px-4 py-3 text-sm font-medium text-crimson-deep"
              >
                {error}
              </li>
            )}

            {!loading && !error && searched && results.length === 0 && (
              <li className="px-4 py-3 text-sm text-chrome-600">
                No players found for “{query.trim()}”.
              </li>
            )}

            {results.map((player, i) => {
              const isActive = i === active;
              return (
                <li
                  key={`${player.player_name}-${i}`}
                  id={`player-option-${i}`}
                  role="option"
                  aria-selected={isActive}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleSelect(player)}
                  className={`flex cursor-pointer items-center gap-4 border-l-4 px-4 py-3 transition ${
                    isActive
                      ? "border-crimson bg-chrome-100"
                      : "border-transparent hover:bg-chrome-50"
                  }`}
                >
                  <RowAvatar name={player.player_name} />

                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-obsidian">
                      {player.player_name}
                    </span>
                    <span className="block truncate text-xs text-chrome-600">
                      {player.country || "Unknown"} · {player.years_played} yrs
                      · {player.matches} matches
                    </span>
                  </span>

                  <span className="shrink-0 text-right">
                    <span className="block font-display text-2xl font-extrabold leading-none text-obsidian">
                      {player.runs.toLocaleString("en-US")}
                    </span>
                    <span className="label">runs</span>
                  </span>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
