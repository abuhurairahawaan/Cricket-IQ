from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import joblib
import pandas as pd
import numpy as np
from catboost import CatBoostRegressor
import os
from sklearn.neighbors import NearestNeighbors


app = FastAPI(
    title="Cricket Performance Predictor API",
    description="Predict next 1-5 year runs, SR, and Avg, and compare with past players. "
                "Works with two data sources: the original CSV dataset ('csv') and "
                "data scraped from Wikipedia ('scraped').",
    version="3.0"
)



app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)



BASE_DIR = os.path.dirname(os.path.abspath(__file__))



SOURCES = {}


def load_csv_source():
    """Original CSV-trained models (unchanged behaviour)."""
    return {
        "models": {
            "runs": CatBoostRegressor().load_model(os.path.join(BASE_DIR, "catboost_runs.cbm")),
            "sr": CatBoostRegressor().load_model(os.path.join(BASE_DIR, "catboost_sr.cbm")),
            "avg": CatBoostRegressor().load_model(os.path.join(BASE_DIR, "catboost_avg.cbm")),
        },
        "prediction_features": joblib.load(os.path.join(BASE_DIR, "prediction_features.pkl")),
        "knn_scaler": joblib.load(os.path.join(BASE_DIR, "knn_career_scaler.pkl")),
        "knn_features": joblib.load(os.path.join(BASE_DIR, "knn_features.pkl")),
        "yearly_df": pd.read_csv(os.path.join(BASE_DIR, "processed_players_yearly.csv")),
        "full_df": pd.read_csv(os.path.join(BASE_DIR, "processed_players_full.csv")),
    }


def load_scraped_source():
    """Models trained on the Wikipedia-scraped data. Returns None if not built yet."""
    model_dir = os.path.join(BASE_DIR, "models_scraped")
    needed = [
        os.path.join(model_dir, "catboost_runs.cbm"),
        os.path.join(model_dir, "catboost_avg.cbm"),
        os.path.join(model_dir, "knn_scaler.pkl"),
        os.path.join(model_dir, "knn_features.pkl"),
        os.path.join(model_dir, "prediction_features.pkl"),
        os.path.join(BASE_DIR, "processed_scraped_full.csv"),
        os.path.join(BASE_DIR, "processed_scraped_yearly.csv"),
    ]
    if not all(os.path.exists(p) for p in needed):
        return None
    return {
        "models": {
            "runs": CatBoostRegressor().load_model(os.path.join(model_dir, "catboost_runs.cbm")),
            "avg": CatBoostRegressor().load_model(os.path.join(model_dir, "catboost_avg.cbm")),
            # no "sr" model: the scraped data has no strike rate
        },
        "prediction_features": joblib.load(os.path.join(model_dir, "prediction_features.pkl")),
        "knn_scaler": joblib.load(os.path.join(model_dir, "knn_scaler.pkl")),
        "knn_features": joblib.load(os.path.join(model_dir, "knn_features.pkl")),
        "yearly_df": pd.read_csv(os.path.join(BASE_DIR, "processed_scraped_yearly.csv")),
        "full_df": pd.read_csv(os.path.join(BASE_DIR, "processed_scraped_full.csv")),
    }


SOURCES["csv"] = load_csv_source()

_scraped = load_scraped_source()
if _scraped is not None:
    SOURCES["scraped"] = _scraped
    print("Data sources loaded: csv, scraped")
else:
    print("Data sources loaded: csv  (scraped models not found - run the scraping pipeline to enable them)")


def get_source(source: str):
    """Return the bundle for a data source, or raise a clear HTTP error."""
    source = (source or "csv").strip().lower()
    if source not in ("csv", "scraped"):
        raise HTTPException(status_code=400, detail="source must be 'csv' or 'scraped'")
    if source not in SOURCES:
        raise HTTPException(
            status_code=503,
            detail="Scraped data source is not available yet. Run: "
                   "python scraping/scrape_data.py, python process_scraped.py, "
                   "python train_models_scraped.py"
        )
    return SOURCES[source]


class PlayerInput(BaseModel):
    career_runs: int
    player_years: int
    strike_rate: float
    avg_run: float
    matches_played: int
    years_to_predict: int
    source: str = "csv"     


@app.get("/")
def health_check():

    return {
        "status": "running",
        "message": "Cricket Performance Predictor API is active"
    }



@app.get("/sources")
def list_sources():

    return {
        "available": list(SOURCES.keys()),
        "default": "csv"
    }



@app.get("/players/search")
def search_players(name: str, source: str = "csv"):

    full_df = get_source(source)["full_df"]

    search_name = name.strip().lower()

    # If search box is empty
    if not search_name:

        return {
            "success": True,
            "players": []
        }

    # Search Player Name
    matches = full_df[
        full_df["Player Name"]
        .astype(str)
        .str.lower()
        .str.contains(
            search_name,
            na=False,
            regex=False
        )
    ].copy()

    # Maximum 10 search results
    matches = matches.head(10)

    players = []

    for _, player in matches.iterrows():


        def get_value(column, default=None):

            if column not in player.index:
                return default

            value = player[column]

            if pd.isna(value):
                return default

            return value



        player_name = get_value("Player Name", "Unknown Player")

        country = get_value("Country", "")

        years_played = get_value(
            "Total_Career_Years",
            get_value("Years Active", 0)
        )

        matches_played = get_value(
            "Matches",
            get_value("Matches Played", 0)
        )

        runs = get_value("Runs", 0)

        average = get_value(
            "Batting Average",
            0
        )

        # Scraped data has no strike rate column -> None (shown as a dash)
        strike_rate = get_value(
            "Strike_Rate",
            None if "Strike_Rate" not in full_df.columns else 0
        )



        try:
            years_played = int(float(years_played))
        except:
            years_played = 0

        try:
            matches_played = int(float(matches_played))
        except:
            matches_played = 0

        try:
            runs = int(float(runs))
        except:
            runs = 0

        try:
            average = round(float(average), 2)
        except:
            average = 0

        if strike_rate is not None:
            try:
                strike_rate = round(float(strike_rate), 2)
            except:
                strike_rate = 0



        players.append({

            "player_name": player_name,

            "country": country,

            "years_played": years_played,

            "matches": matches_played,

            "runs": runs,

            "average": average,

            "strike_rate": strike_rate

        })


    return {

        "success": True,

        "players": players

    }



@app.post("/analyze")
def analyze_player(input_data: PlayerInput):

    # Pick the data source (default "csv" = original behaviour)
    src = get_source(input_data.source)
    models = src["models"]
    prediction_features = src["prediction_features"]
    knn_scaler = src["knn_scaler"]
    knn_features = src["knn_features"]
    yearly_df = src["yearly_df"]
    full_df = src["full_df"]


    years = min(
        10,
        max(1, input_data.player_years)
    )

    same_stage_players = yearly_df[
        yearly_df["Year_Category"] == years
    ].copy()



    if same_stage_players.empty:

        same_stage_players = yearly_df.copy()



    in_features = pd.DataFrame([{

        "Matches": input_data.matches_played,

        "Innings": int(
            input_data.matches_played * 1.1
        ),

        "Runs": input_data.career_runs,

        "Batting Average": input_data.avg_run,

        "Strike_Rate": input_data.strike_rate

    }])



    input_scaled = knn_scaler.transform(
        in_features[knn_features]
    )



    stage_knn = NearestNeighbors(
        n_neighbors=1,
        metric="euclidean"
    )


    stage_X = knn_scaler.transform(
        same_stage_players[knn_features]
    )


    stage_knn.fit(stage_X)


    dist, idx = stage_knn.kneighbors(
        input_scaled
    )


    similar_player_row = same_stage_players.iloc[
        idx[0][0]
    ]


    similar_player_name = (
        similar_player_row["Player Name"]
    )



    pred_in = pd.DataFrame([{

        "Matches": input_data.matches_played,

        "Innings": int(
            input_data.matches_played * 1.1
        ),

        "Runs": input_data.career_runs,

        "Batting_Average": input_data.avg_run,

        "Strike_Rate": input_data.strike_rate,

        "Years_Played": input_data.player_years,

        "Years_to_Predict": input_data.years_to_predict

    }])



    pred_runs = int(
        models["runs"].predict(
            pred_in[prediction_features]
        )[0]
    )

    pred_avg = round(
        float(
            models["avg"].predict(
                pred_in[prediction_features]
            )[0]
        ),
        2
    )

    # Strike-rate model only exists for the original CSV source
    if "sr" in models:

        pred_sr = round(
            float(
                models["sr"].predict(
                    pred_in[prediction_features]
                )[0]
            ),
            2
        )

    else:

        pred_sr = None



    similar_player_full = full_df[
        full_df["Player Name"] == similar_player_name
    ]


    if similar_player_full.empty:

        return {
            "error": "Similar player career data not found."
        }


    similar_player_full = (
        similar_player_full.iloc[0]
    )


    # Strike rate is missing for the scraped source -> None
    def optional_float(row, column):

        if column in row.index and not pd.isna(row[column]):
            return float(row[column])

        return None



    comparison = {

        "similar_player_name":
            similar_player_name,

        "similar_player_stage_stats": {

            "career_year":
                years,

            "runs":
                int(
                    similar_player_row["Runs"]
                ),

            "avg":
                float(
                    similar_player_row[
                        "Batting Average"
                    ]
                ),

            "sr":
                optional_float(
                    similar_player_row,
                    "Strike_Rate"
                )

        },

        "similar_player_total_career_stats": {

            "total_years":
                int(
                    similar_player_full[
                        "Total_Career_Years"
                    ]
                ),

            "total_runs":
                int(
                    similar_player_full[
                        "Runs"
                    ]
                ),

            "total_avg":
                float(
                    similar_player_full[
                        "Batting Average"
                    ]
                ),

            "total_sr":
                optional_float(
                    similar_player_full,
                    "Strike_Rate"
                )

        }

    }



    return {

        "data_source":
            input_data.source,

        "input_stats": {

            "career_runs":
                input_data.career_runs,

            "player_years":
                input_data.player_years,

            "strike_rate":
                input_data.strike_rate,

            "avg_run":
                input_data.avg_run,

            "matches_played":
                input_data.matches_played,

            "years_to_predict":
                input_data.years_to_predict

        },

        "predicted_performance": {

            "next_years":
                input_data.years_to_predict,

            "predicted_additional_runs":
                max(0, pred_runs),

            "predicted_strike_rate":
                max(0, pred_sr) if pred_sr is not None else None,

            "predicted_average":
                max(0, pred_avg)

        },

        "comparison_with_past_player":
            comparison

    }


if __name__ == "__main__":

    import uvicorn

    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8000
    )
