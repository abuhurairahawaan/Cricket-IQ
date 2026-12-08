

import csv
import os
import re
import sys
import time
from urllib import robotparser

import requests
from bs4 import BeautifulSoup


USER_AGENT = "abuhurairahawaan@gmail.com"

BASE_URL = "https://en.wikipedia.org/wiki/"

PAGES = [
    ("India",        "List_of_India_Test_cricketers",        "Test"),
    ("Australia",    "List_of_Australia_Test_cricketers",    "Test"),
    ("England",      "List_of_England_Test_cricketers",      "Test"),
    ("Pakistan",     "List_of_Pakistan_Test_cricketers",     "Test"),
    ("South Africa", "List_of_South_Africa_Test_cricketers", "Test"),
    ("New Zealand",  "List_of_New_Zealand_Test_cricketers",  "Test"),
    ("West Indies",  "List_of_West_Indies_Test_cricketers",  "Test"),
    ("Sri Lanka",    "List_of_Sri_Lanka_Test_cricketers",    "Test"),
    ("Bangladesh",   "List_of_Bangladesh_Test_cricketers",   "Test"),
    ("Zimbabwe",     "List_of_Zimbabwe_Test_cricketers",     "Test"),
    ("Afghanistan",  "List_of_Afghanistan_Test_cricketers",  "Test"),
    ("Ireland",      "List_of_Ireland_Test_cricketers",      "Test"),
]

DELAY_SECONDS = 3         
MAX_RETRIES = 3
TIMEOUT = 30

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE_DIR = os.path.join(HERE, "cache")
OUTPUT_CSV = os.path.join(HERE, "scraped_raw.csv")

OUTPUT_COLUMNS = [
    "Player Name", "Country", "Format", "Years Active", "First_Year", "Last_Year",
    "Matches", "Runs", "High Score", "Batting Average", "Hundreds", "Fifties",
    "Source_Page",
]

# Different pages name their columns slightly differently, so we accept
# several spellings for each thing we need.
ALIASES = {
    "name":    {"name", "player", "player name"},
    "matches": {"mat", "matches", "m", "tests"},
    "runs":    {"runs"},
    "hs":      {"hs", "high score", "highest score"},
    "avg":     {"avg", "ave", "average", "batting average", "bat avg"},
    "first":   {"first", "debut", "first test"},
    "last":    {"last", "final", "last test"},
    "span":    {"span", "career", "years", "period"},
    "h50_100": {"100/50", "100s/50s", "100s / 50s"},
    "hundreds": {"100", "100s", "hundreds"},
    "fifties":  {"50", "50s", "fifties"},
}


# ----------------------------------------------------------------------
# SMALL HELPER FUNCTIONS
# ----------------------------------------------------------------------

def clean_text(text):
    """Remove footnote markers like [a] or [12], odd spaces and symbols."""
    text = re.sub(r"\[[^\]]*\]", "", text)          # [1], [a], [note 2]
    text = text.replace("\xa0", " ").replace("\u200b", "")
    return text.strip()


def to_number(text, as_int=True):
    """Turn '15,921' / '4*' / '—' into a number (or None if it is not one)."""
    if text is None:
        return None
    text = clean_text(text).replace(",", "").replace("*", "").strip()
    if text in ("", "—", "–", "-", "N/A", "n/a"):
        return None
    try:
        value = float(text)
    except ValueError:
        return None
    return int(value) if as_int else value


def normalise_header(text):
    return clean_text(text).lower().strip()


def find_column(header_cells, key):
    """Return the index of the FIRST header cell matching one of the aliases.
    (First match = the batting column, because Batting comes before Bowling.)"""
    for i, cell in enumerate(header_cells):
        if normalise_header(cell) in ALIASES[key]:
            return i
    return None


# ----------------------------------------------------------------------
# DOWNLOADING (robots.txt + cache + polite delay)
# ----------------------------------------------------------------------

def load_robots():
    rp = robotparser.RobotFileParser()
    rp.set_url("https://en.wikipedia.org/robots.txt")
    # robotparser uses its own User-Agent for this one request, so we download
    # robots.txt ourselves with ours and feed it in.
    try:
        resp = requests.get(rp.url, headers={"User-Agent": USER_AGENT}, timeout=TIMEOUT)
        resp.raise_for_status()
        rp.parse(resp.text.splitlines())
        print("[robots] robots.txt loaded.")
        return rp
    except Exception as exc:
        print(f"[robots] Could not read robots.txt ({exc}). Stopping to be safe.")
        sys.exit(1)


def download_page(url, cache_path, robots):
    """Return the HTML of a page, using the cache when possible."""
    if os.path.exists(cache_path):
        print(f"  (cache) {os.path.basename(cache_path)}")
        with open(cache_path, "r", encoding="utf-8") as f:
            return f.read()

    if not robots.can_fetch(USER_AGENT, url):
        print(f"  [skip] robots.txt does not allow fetching {url}")
        return None

    for attempt in range(1, MAX_RETRIES + 1):
        try:
            print(f"  downloading {url}  (attempt {attempt})")
            resp = requests.get(url, headers={"User-Agent": USER_AGENT}, timeout=TIMEOUT)
            if resp.status_code == 404:
                print("  [skip] page not found (404). Check the page title in PAGES.")
                return None
            if resp.status_code == 429:               # "slow down"
                wait = int(resp.headers.get("Retry-After", 30))
                print(f"  server asked us to slow down - waiting {wait}s")
                time.sleep(wait)
                continue
            resp.raise_for_status()
            os.makedirs(CACHE_DIR, exist_ok=True)
            with open(cache_path, "w", encoding="utf-8") as f:
                f.write(resp.text)
            time.sleep(DELAY_SECONDS)                 # be polite
            return resp.text
        except requests.RequestException as exc:
            print(f"  request failed: {exc}")
            time.sleep(DELAY_SECONDS * attempt)
    return None


# ----------------------------------------------------------------------
# PARSING (BeautifulSoup)
# ----------------------------------------------------------------------

def row_cells(tr):
    """All cell texts of a table row (names are sometimes <th>, so take both)."""
    return [clean_text(c.get_text(" ", strip=True)) for c in tr.find_all(["th", "td"])]


def parse_batting_table(table, country, fmt, page_title):
    """Extract player rows from ONE <table>. Returns [] if it is not a batting table."""
    rows = table.find_all("tr")

    # 1) find the header row: the row that has both a Name column and a Runs column
    header_idx, header = None, None
    for i, tr in enumerate(rows[:6]):
        cells = row_cells(tr)
        if find_column(cells, "name") is not None and find_column(cells, "runs") is not None:
            header_idx, header = i, cells
            break
    if header is None:
        return []

    col = {key: find_column(header, key) for key in ALIASES}
    if col["matches"] is None:
        return []

    players = []
    for tr in rows[header_idx + 1:]:
        cells = row_cells(tr)
        if len(cells) < len(header) - 2:      # separator / note rows
            continue

        def get(key):
            idx = col[key]
            return cells[idx] if idx is not None and idx < len(cells) else None

        name = get("name")
        runs = to_number(get("runs"))
        matches = to_number(get("matches"))
        if not name or runs is None or matches is None:
            continue

        # career years: either First/Last columns, or one "1932-1936" column
        first_year = last_year = None
        if col["first"] is not None and col["last"] is not None:
            first_year = to_number(re.sub(r"\D", "", get("first") or "")[:4] or None)
            last_year = to_number(re.sub(r"\D", "", get("last") or "")[:4] or None)
        elif col["span"] is not None:
            years = re.findall(r"\d{4}", get("span") or "")
            if years:
                first_year, last_year = int(years[0]), int(years[-1])

        # hundreds and fifties: either "100/50" in one cell or two separate cells
        hundreds = fifties = None
        if col["h50_100"] is not None:
            parts = re.split(r"\s*/\s*", clean_text(get("h50_100") or ""))
            if len(parts) == 2:
                hundreds, fifties = to_number(parts[0]), to_number(parts[1])
        else:
            hundreds, fifties = to_number(get("hundreds")), to_number(get("fifties"))

        name = re.sub(r"[†‡§*]+$", "", name).strip()      # remove trailing symbols
        players.append({
            "Player Name": name,
            "Country": country,
            "Format": fmt,
            "Years Active": f"{first_year}-{last_year}" if first_year and last_year else "",
            "First_Year": first_year,
            "Last_Year": last_year,
            "Matches": matches,
            "Runs": runs,
            "High Score": clean_text(get("hs") or "").replace("—", ""),
            "Batting Average": to_number(get("avg"), as_int=False),
            "Hundreds": hundreds,
            "Fifties": fifties,
            "Source_Page": page_title,
        })
    return players


def parse_page(html, country, fmt, page_title):
    """Look at every <table> on the page and keep the rows of batting tables."""
    soup = BeautifulSoup(html, "lxml")
    all_players = []
    for table in soup.find_all("table"):
        all_players.extend(parse_batting_table(table, country, fmt, page_title))
    return all_players


# ----------------------------------------------------------------------
# MAIN
# ----------------------------------------------------------------------

def main():
    print("=== CricketIQ web scraper ===")
    robots = load_robots()
    all_rows = []

    for country, title, fmt in PAGES:
        print(f"\n{country}: {title}")
        url = BASE_URL + title
        html = download_page(url, os.path.join(CACHE_DIR, f"{title}.html"), robots)
        if html is None:
            continue
        rows = parse_page(html, country, fmt, title)
        print(f"  -> {len(rows)} players found")
        all_rows.extend(rows)

    if not all_rows:
        print("\nNo data scraped. Check your internet connection and the PAGES list.")
        sys.exit(1)

    with open(OUTPUT_CSV, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=OUTPUT_COLUMNS)
        writer.writeheader()
        writer.writerows(all_rows)

    print(f"\nDone. Saved {len(all_rows)} rows to {OUTPUT_CSV}")
    print("Data source: Wikipedia (CC BY-SA 4.0). Please credit it in your report.")


if __name__ == "__main__":
    main()
