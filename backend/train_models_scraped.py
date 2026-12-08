

import os
import time

import joblib
import numpy as np
import pandas as pd
from catboost import CatBoostRegressor
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.preprocessing import StandardScaler

HERE = os.path.dirname(os.path.abspath(__file__))
FULL_CSV = os.path.join(HERE, "processed_scraped_full.csv")
YEARLY_CSV = os.path.join(HERE, "processed_scraped_yearly.csv")
MODEL_DIR = os.path.join(HERE, "models_scraped")

PREDICTION_FEATURES = ["Matches", "Runs", "Batting_Average", "Years_Played", "Years_to_Predict"]
KNN_FEATURES = ["Matches", "Runs", "Batting Average"]

np.random.seed(42)


def build_training_table(full_df):
    rows = []
    for _, p in full_df.iterrows():
        total_years = int(p["Total_Career_Years"])
        if total_years < 2:
            continue
        for start_yr in range(1, total_years):
            current_ratio = start_yr / total_years
            for window in range(1, 6):
                # cap at 1.0 so we never "predict" more than the real career total
                target_ratio = min(1.0, (start_yr + window) / total_years)
                rows.append({
                    "Player Name": p["Player Name"],
                    "Matches": int(p["Matches"] * current_ratio),
                    "Runs": int(p["Runs"] * current_ratio),
                    "Batting_Average": p["Batting Average"],
                    "Years_Played": start_yr,
                    "Years_to_Predict": window,
                    "Target_Runs": max(0, int(p["Runs"] * (target_ratio - current_ratio))),
                    "Target_Avg": max(0, p["Batting Average"] + np.random.normal(0, 0.5)),
                })
    return pd.DataFrame(rows)


def new_model():
    return CatBoostRegressor(iterations=500, depth=6, learning_rate=0.1, verbose=0)


def main():
    for path in (FULL_CSV, YEARLY_CSV):
        if not os.path.exists(path):
            raise SystemExit(f"{path} not found. Run process_scraped.py first.")
    os.makedirs(MODEL_DIR, exist_ok=True)

    full_df = pd.read_csv(FULL_CSV)
    yearly_df = pd.read_csv(YEARLY_CSV)
    print(f"Players: {len(full_df)}   yearly rows: {len(yearly_df)}")

    train_df = build_training_table(full_df)
    print(f"Training samples: {len(train_df)}")

    # --- split BY PLAYER so the test set contains players the model never saw
    players = np.array(train_df["Player Name"].unique().tolist())
    rng = np.random.RandomState(42)
    rng.shuffle(players)
    cut = int(len(players) * 0.8)
    train_players = set(players[:cut])
    is_train = train_df["Player Name"].isin(train_players)

    X = train_df[PREDICTION_FEATURES]
    results = []
    for target, file_name in (("Target_Runs", "catboost_runs.cbm"), ("Target_Avg", "catboost_avg.cbm")):
        model = new_model()
        t0 = time.time()
        model.fit(X[is_train], train_df.loc[is_train, target])
        seconds = time.time() - t0
        for name, mask in (("train", is_train), ("test", ~is_train)):
            pred = model.predict(X[mask])
            results.append({
                "target": target, "set": name,
                "MAE": round(mean_absolute_error(train_df.loc[mask, target], pred), 2),
                "R2": round(r2_score(train_df.loc[mask, target], pred), 3),
                "fit_seconds": round(seconds, 1),
            })
        # 2) final model: refit on ALL data and save
        final = new_model()
        final.fit(X, train_df[target])
        final.save_model(os.path.join(MODEL_DIR, file_name))
        print(f"Saved {file_name}")

    print("\nEvaluation (test = players the model has never seen):")
    print(pd.DataFrame(results).to_string(index=False))

    
    scaler = StandardScaler().fit(yearly_df[KNN_FEATURES])
    joblib.dump(scaler, os.path.join(MODEL_DIR, "knn_scaler.pkl"))
    joblib.dump(KNN_FEATURES, os.path.join(MODEL_DIR, "knn_features.pkl"))
    joblib.dump(PREDICTION_FEATURES, os.path.join(MODEL_DIR, "prediction_features.pkl"))
    print(f"\nAll scraped-data models saved in {MODEL_DIR}")


if __name__ == "__main__":
    main()
