---
title: Cricket Score Predictor
emoji: 🏏
colorFrom: green
colorTo: blue
sdk: docker
pinned: false
app_port: 7860
---

# Cricket Score Predictor API

This is a FastAPI-based API for predicting cricket scores and finding similar players based on historical data.

## Deployment

This API is ready to be deployed on Hugging Face Spaces using the Docker SDK.

## Endpoints

### 1. Root
- **Method**: `GET`
- **Path**: `/`
- **Description**: Health check.

### 2. Data sources
- **Method**: `GET`
- **Path**: `/sources`
- **Description**: Lists the available data sources (`csv`, and `scraped` once built).

### 3. Player search
- **Method**: `GET`
- **Path**: `/players/search?name=<text>&source=csv|scraped`
- **Description**: Finds up to 10 players whose name contains the text.

### 4. Analyze player
- **Method**: `POST`
- **Path**: `/analyze`
- **Body**: `career_runs`, `player_years`, `strike_rate`, `avg_run`, `matches_played`, `years_to_predict` (1-5), optional `source`
- **Description**: Predicts the next N years (additional runs, average, strike rate) and finds the most similar past player at the same career stage.

## Local Setup

1. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
2. Run the server:
   ```bash
   uvicorn main:app --reload
   ```

## Two Data Sources (CSV + Web Scraping)

The API can answer using models trained on **two different datasets**:

| `source` | Data | Models live in |
|----------|------|----------------|
| `csv` (default) | Original CSV dataset (`processed_players_*.csv`) | project root (`catboost_*.cbm`, `*.pkl`) |
| `scraped` | Test cricketers scraped from Wikipedia with BeautifulSoup | `models_scraped/` |

`GET /sources` lists which sources are available. Pass `"source": "scraped"` in the
body of `POST /analyze` (or `?source=scraped` on `GET /players/search`) to use the scraped
data. If `source` is left out, the original CSV models are used, so existing clients keep working.

The scraped data has no innings or strike-rate columns, so for `source="scraped"` the response
returns `null` for `predicted_strike_rate` and the similar player's `sr`.

### Build the scraped data source (run from the project root)

```bash
python scraping/scrape_data.py      # 1. download + parse Wikipedia  -> scraping/scraped_raw.csv
python process_scraped.py           # 2. clean + build yearly data   -> processed_scraped_*.csv
python train_models_scraped.py      # 3. train + save                -> models_scraped/
```

Before the first run, open `scraping/scrape_data.py` and put your real name/email in `USER_AGENT`
(Wikimedia requires scripts to identify themselves). The scraper checks `robots.txt`, waits
between requests, and caches pages in `scraping/cache/`.

Data source: Wikipedia "List of <country> Test cricketers" pages, licensed CC BY-SA 4.0.

## Frontend Integration

For details on how to connect a React frontend to this API, please refer to the [Frontend Setup Guide](./frontend_setup_guide.md).
