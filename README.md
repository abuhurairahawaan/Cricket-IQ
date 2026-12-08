<div align="center">

# 🏏 CricketIQ

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=22&pause=1200&color=F7B500&center=true&vCenter=true&width=700&lines=Predict+a+batsman's+next+1-5+years;Find+the+most+similar+player+in+cricket+history;Machine+learning+%2B+web+scraping+%2B+React" alt="Typing animation" />

<br/>

![Python](https://img.shields.io/badge/Python-3.10--3.12-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)

![CatBoost](https://img.shields.io/badge/CatBoost-FFCC00?style=for-the-badge&logoColor=black)
![scikit-learn](https://img.shields.io/badge/scikit--learn-F7931E?style=for-the-badge&logo=scikitlearn&logoColor=white)
![pandas](https://img.shields.io/badge/pandas-150458?style=for-the-badge&logo=pandas&logoColor=white)
![BeautifulSoup](https://img.shields.io/badge/BeautifulSoup-Web%20Scraping-43B02A?style=for-the-badge)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![Hugging Face](https://img.shields.io/badge/Hugging%20Face-Spaces-FFD21E?style=for-the-badge&logo=huggingface&logoColor=black)

**Cricket batsman performance predictor and similar-player finder.**
An Introduction to Data Science project: a Python machine learning backend and a React website that work together.

</div>

You enter a batsman's career stats (or search for a real player). The app then does two things:

1. 🔮 **Predicts the future.** It estimates the extra runs the player will score, and their batting average and strike rate, over the next 1 to 5 years.
2. 🧬 **Finds a look-alike.** It finds the past player whose career was most similar at the same career stage, and shows that player's full career so you can see how someone like them turned out.

---

## ✨ Features

- Player search with autocomplete.
- Forecast of runs, batting average and strike rate for 1 to 5 years ahead, with charts.
- Closest past player at the same career stage, with a side-by-side comparison and that player's full career.
- Manual stats form, for players who are not in the dataset.
- A **Data** dropdown in the navbar to switch between the original dataset and the scraped Wikipedia data.
- Web scraper built with `requests` and `BeautifulSoup`.
- Models are saved to disk, so the server answers instantly without training.

## 🗂️ Two data sources

| Source | Where it comes from | Default? | Strike rate |
|---|---|---|---|
| `csv` (Original dataset) | The CSV dataset the project started with (about 2,057 batsmen) | **Yes, always** | Available |
| `scraped` (Scraped, Wikipedia) | Scraped by us from Wikipedia's "List of <country> Test cricketers" pages | No, optional | Not available (shown as a dash) |

The original pipeline and its trained models are never overwritten. The scraped pipeline has its own scripts, its own CSV files and its own models, so both sources can run side by side. The website always starts on the original dataset.

## 🛠️ Tech stack

**Backend** (`backend/`)
- Python 3.10 to 3.12
- FastAPI and Uvicorn (the web server)
- CatBoost (prediction models)
- scikit-learn (StandardScaler and NearestNeighbors for similarity)
- pandas, numpy, joblib
- requests, BeautifulSoup4 and lxml (web scraping)

**Frontend** (`frontend/`)
- React 19 and Vite
- React Router
- axios (API calls)
- Recharts (charts)
- Tailwind CSS, Sass and Framer Motion (styling and animation)

## 📁 Project structure

```
CricketIQ/
├── README.md
├── .gitignore
├── backend/
│   ├── main.py                     FastAPI server (serves both data sources)
│   ├── process_data.py             cleans the original CSV data
│   ├── train_models.py             trains the original models
│   ├── process_scraped.py          cleans the scraped data
│   ├── train_models_scraped.py     trains models on the scraped data
│   ├── scraping/
│   │   └── scrape_data.py          BeautifulSoup scraper (Wikipedia)
│   ├── models_scraped/             models made from scraped data (created by you)
│   ├── processed_players_full.csv      original data: one row per player
│   ├── processed_players_yearly.csv    original data: one row per player per career year
│   ├── catboost_runs.cbm, catboost_sr.cbm, catboost_avg.cbm   original models
│   ├── knn_career_scaler.pkl, knn_features.pkl, prediction_features.pkl
│   ├── test_api.py                 quick API test
│   ├── requirements.txt
│   └── Dockerfile
└── frontend/
    ├── package.json
    ├── index.html
    ├── public/                     images and hero video
    └── src/
        ├── api/                    client.js, cricketApi.js, dataSource.js, sportsDb.js
        ├── context/                SessionContext.jsx, DataSourceContext.jsx
        ├── components/             Navbar, hero, search, predictor, similarity, ui
        ├── Pages/                  Home, CricketAnalyzer (/compare), PredictionPage (/predict), Login, Register, Account
        └── styles/
```

Files created by running the scraper (`scraping/scraped_raw.csv`, `processed_scraped_*.csv`, `models_scraped/`) appear after you follow [Building the scraped data](#building-the-scraped-data).

## ⚙️ How it works

### 1. Data preparation
`process_data.py` reads the raw batsman records and cleans them: it removes the `*` from high scores such as `248*`, treats `-` as missing, and filters out players with too few innings. It then builds two files:

- **Full file:** one row per player with career totals (matches, innings, runs, average, hundreds, fifties, ducks, years).
- **Yearly file:** one row per player per career year, which is a snapshot of the player at each stage of the career. This is what lets us compare players at the *same stage*.

### 2. Prediction (CatBoost)
`train_models.py` trains CatBoost regressors that take the player's current stats and "years to predict" and output the extra runs, the average and the strike rate. The models are saved as `.cbm` files and loaded once when the server starts.

### 3. Similar player (KNN)
When you analyse a player, the server:
1. Keeps only past players at the same career year as your player.
2. Scales the numbers with a `StandardScaler`, so that runs (thousands) do not drown out the average (tens).
3. Uses nearest neighbours (Euclidean distance) to find the single closest match.
4. Looks up that player's full career and returns it for comparison.

### 4. Web scraping
`scraping/scrape_data.py` downloads Wikipedia's "List of <country> Test cricketers" pages and extracts batting tables with BeautifulSoup. It checks `robots.txt` first, sends an identifying User-Agent, waits between requests, and caches every downloaded page so reruns do not hit the site again. `process_scraped.py` and `train_models_scraped.py` then repeat steps 1 to 3 on this data.

### 5. Choosing a source
The website sends the chosen source (`csv` or `scraped`) with each request. If nothing is chosen, the backend uses `csv`.

## 🚀 Getting started

**You need:** Python 3.10 to 3.12, Node.js 18 or newer, and two terminals.

### Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate            # Mac/Linux: source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
```

The API runs at `http://localhost:8000`. Interactive docs are at `http://localhost:8000/docs`. Check `http://localhost:8000/sources` to see which data sources are loaded.

### Frontend (second terminal)

```bash
cd frontend
npm install
npm run dev
```

Open the link Vite prints, usually `http://localhost:5173`.

By default the website talks to `http://127.0.0.1:8000`. To use another address, create `frontend/.env` containing:

```
VITE_API_URL=http://your-server:8000
```

## 🕷️ Building the scraped data

This step is optional. Without it, only the original dataset is available. Run these from inside `backend/`, in this order:

1. Open `scraping/scrape_data.py` and replace the contact email in `USER_AGENT` with your real name and email. Wikipedia asks every script to identify itself.
2. Run:

```bash
python scraping/scrape_data.py     # downloads pages, writes scraping/scraped_raw.csv
python process_scraped.py          # cleans data, writes processed_scraped_full.csv and _yearly.csv
python train_models_scraped.py     # trains models, saves them in models_scraped/
```

3. Restart the server. `/sources` should now list both `csv` and `scraped`, and the dropdown on the website shows the scraped option.

Notes:
- Run the scraper **once, on your own machine**. Never scrape while the app is running.
- If a country's page name is wrong or has a different layout, the scraper prints a warning and skips it. You can fix or add countries in the `PAGES` list.
- Commit `models_scraped/` and the processed CSV files to Git, so whoever deploys does not need to scrape.

## 📡 API reference

| Method | Path | Description |
|---|---|---|
| GET | `/` | Health check |
| GET | `/sources` | Lists loaded sources and the default (`csv`) |
| GET | `/players/search?name=<text>&source=csv\|scraped` | Finds up to 10 players whose name contains the text |
| POST | `/analyze` | Prediction plus most similar past player |

### POST `/analyze`

Request body:

```json
{
  "career_runs": 12000,
  "player_years": 10,
  "strike_rate": 85.5,
  "avg_run": 45.2,
  "matches_played": 180,
  "years_to_predict": 3,
  "source": "csv"
}
```

`source` is optional and defaults to `"csv"`.

Response (shape):

```json
{
  "data_source": "csv",
  "input_stats": { "...": "the numbers you sent" },
  "predicted_performance": {
    "next_years": 3,
    "predicted_additional_runs": 0,
    "predicted_strike_rate": 0.0,
    "predicted_average": 0.0
  },
  "comparison_with_past_player": {
    "similar_player_name": "...",
    "similar_player_stage_stats": { "career_year": 10, "runs": 0, "avg": 0.0, "sr": 0.0 },
    "similar_player_total_career_stats": { "total_years": 0, "total_runs": 0, "total_avg": 0.0, "total_sr": 0.0 }
  }
}
```

(The numbers above are placeholders, not real results.) For `source: "scraped"`, `predicted_strike_rate`, `sr` and `total_sr` are `null`, because the scraped data has no strike rate.

Errors: `400` for an unknown source, `503` if `scraped` is requested but has not been built yet.

## 🖥️ Using the website

- **Home:** introduction and a quick search.
- **Compare (`/compare`):** search for a player, then see the forecast and the closest past player.
- **Forecast (`/predict`):** type in stats by hand and choose a horizon of 1 to 5 years.
- **Data dropdown (navbar):** switch between "Original dataset" and "Scraped (Wikipedia)". The page reloads on switching. The dropdown always starts on the original dataset.
- **Sign in / Account:** a demo only. It keeps a name in the browser's local storage and has no real authentication, so do not enter real passwords.

## 🐙 Pushing to GitHub

From the top `CricketIQ` folder:

```bash
git init
git add .
git commit -m "CricketIQ: backend, frontend, web scraping"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/CricketIQ.git
git push -u origin main
```

Create the empty repository on GitHub first (leave "Add a README" unchecked). The `.gitignore` already keeps `node_modules`, `venv` and scraper cache files out. Make sure there is no hidden `.git` folder inside `backend/` or `frontend/`.

## ☁️ Deployment (Hugging Face)

The backend has a `Dockerfile`, so it can run as a Docker Space on Hugging Face. The contents of `backend/` go at the root of the Space repository. For the frontend, set `VITE_API_URL` to the deployed backend address before building (`npm run build`).

## ⚠️ Known limitations (please read)

These matter for the report and the presentation:

- **The training data is partly synthetic.** The original raw dataset has no balls-faced column, so the original pipeline *generated* strike rates (from batting average plus random noise). The yearly snapshots are career totals spread across years in a straight line, and the training targets are built the same way. The models therefore mostly learn that formula, not real career patterns. Treat predictions as a demonstration of the method, not as real forecasts.
- **Scraped data has no strike rate or innings.** Wikipedia's tables do not include them, so we left strike rate out instead of inventing it.
- **Scraped data is smaller and different**, so its results will differ from the original dataset. This is why the original dataset is the default.
- **Test-cricket only** for the scraped source.
- **The saved KNN model is not used at runtime.** Only its scaler is reused. The server fits a small KNN on each request, on the players at the same career year.
- **Login is not real.** There is no server-side authentication.
- **Player photos** come from TheSportsDB and Wikipedia and may be missing for some players.
- Forecasts are statistical estimates, not guarantees.

## 🩹 Troubleshooting

| Problem | Fix |
|---|---|
| "Cannot reach the API" on the website | The backend is not running. Start it with `uvicorn main:app --reload`. |
| `pip install` fails on `catboost` | Use Python 3.10 to 3.12. Newer versions often have no CatBoost build yet. |
| `InconsistentVersionWarning` or an unpickling error | Your scikit-learn version differs from the one used to save the models. Install the matching version, or retrain. |
| Scraped option missing in the dropdown | The scraped models are not built, or the backend was not restarted. Run the three scraping steps, then restart. |
| Port 8000 already in use | Run `uvicorn main:app --reload --port 8001` and set `VITE_API_URL` to match. |
| Scraper skips a country | That Wikipedia page name or layout differs. Fix the `PAGES` list in `scrape_data.py`. |
| Scraper gets blocked | Check your `USER_AGENT`, wait a while, and rerun. Cached pages are not downloaded again. |

## 🙏 Credits and data licence

- Original batsman dataset: add the source name and link here (the project started from a file called `runs_of_batsmen.csv`; confirm where it came from).
- Scraped data: text from **Wikipedia**, licensed under **CC BY-SA 4.0**. Please credit Wikipedia wherever the scraped data is shown or reported.
- Player photos: TheSportsDB and Wikipedia.
