import pandas as pd
import numpy as np
from catboost import CatBoostRegressor
from sklearn.neighbors import NearestNeighbors
from sklearn.preprocessing import StandardScaler
import joblib
import os

# Load processed datasets
full_df = pd.read_csv('c:/Projects/CricketScorePredictor/processed_players_full.csv')
yearly_df = pd.read_csv('c:/Projects/CricketScorePredictor/processed_players_yearly.csv')

predict_data = []
print("Generating training samples for prediction models...")

for idx, row in full_df.iterrows():
    total_years = row['Total_Career_Years']
    if total_years < 2: continue
    
    # Simple linear progression for synthetic labels
    for start_yr in range(1, total_years):
        current_ratio = start_yr / total_years
        
        current_stats = {
            'Matches': int(row['Matches'] * current_ratio),
            'Innings': int(row['Innings'] * current_ratio),
            'Runs': int(row['Runs'] * current_ratio),
            'Batting_Average': row['Batting Average'],
            'Strike_Rate': row['Strike_Rate'],
            'Years_Played': start_yr
        }
        
        for window in range(1, 6):
            target_ratio = (start_yr + window) / total_years
            
            # Predict increments
            target_runs = int(row['Runs'] * (target_ratio - current_ratio))
            target_sr = row['Strike_Rate'] + np.random.normal(0, 1)
            target_avg = row['Batting Average'] + np.random.normal(0, 0.5)
            
            predict_data.append({
                **current_stats,
                'Years_to_Predict': window,
                'Target_Runs': max(0, target_runs),
                'Target_SR': max(30, target_sr),
                'Target_Avg': max(0, target_avg)
            })

train_df = pd.DataFrame(predict_data)
X = train_df[['Matches', 'Innings', 'Runs', 'Batting_Average', 'Strike_Rate', 'Years_Played', 'Years_to_Predict']]

# Train 3 models
for target in ['Runs', 'SR', 'Avg']:
    print(f"Training Model for {target}...")
    model = CatBoostRegressor(iterations=500, depth=6, learning_rate=0.1, verbose=0)
    model.fit(X, train_df[f'Target_{target}'])
    model.save_model(f'c:/Projects/CricketScorePredictor/catboost_{target.lower()}.cbm')

joblib.dump(X.columns.tolist(), 'c:/Projects/CricketScorePredictor/prediction_features.pkl')

# 2. Prepare KNN for Step 2 Comparison (Categorized Similarity)
# We use the yearly snapshots to find neighbors at equivalent career stages.
print("Training KNN for career-stage similarity...")
knn_features = ['Matches', 'Innings', 'Runs', 'Batting Average', 'Strike_Rate']
knn_scaler = StandardScaler()
X_knn = yearly_df[knn_features]
X_knn_scaled = knn_scaler.fit_transform(X_knn)

knn_model = NearestNeighbors(n_neighbors=5, metric='euclidean')
knn_model.fit(X_knn_scaled)

# Save KNN objects
joblib.dump(knn_model, 'c:/Projects/CricketScorePredictor/knn_career_model.pkl')
joblib.dump(knn_scaler, 'c:/Projects/CricketScorePredictor/knn_career_scaler.pkl')
joblib.dump(knn_features, 'c:/Projects/CricketScorePredictor/knn_features.pkl')

# 3. Save full career data for Step 3 Comparison
joblib.dump(full_df, 'c:/Projects/CricketScorePredictor/full_career_reference.pkl')

print("All models trained and saved successfully.")
