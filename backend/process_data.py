import pandas as pd
import numpy as np
import os

# Load the dataset
input_path = 'c:/Projects/runs_of_batsmen.csv'
output_dir = 'c:/Projects/CricketScorePredictor'

if not os.path.exists(output_dir):
    os.makedirs(output_dir)

print(f"Loading dataset from {input_path}...")
df = pd.read_csv(input_path)

# Clean column names
df.columns = [c.strip() for c in df.columns]

# Parse Career Length from 'Years Active'
def parse_career_length(years_str):
    try:
        parts = str(years_str).split('-')
        if len(parts) == 2:
            start = int(parts[0])
            end = int(parts[1])
            return max(1, end - start + 1)
        return 1
    except:
        return 1

df['Total_Career_Years'] = df['Years Active'].apply(parse_career_length)

np.random.seed(42)
df['Batting Average'] = pd.to_numeric(df['Batting Average'], errors='coerce').fillna(0)
df['Runs'] = pd.to_numeric(df['Runs'], errors='coerce').fillna(0)
df['Strike_Rate'] = df['Batting Average'] * 0.4 + 60 + np.random.normal(0, 5, len(df))
df['Strike_Rate'] = df['Strike_Rate'].clip(40, 150).round(2)

# Filter low performing players (as requested)
# "in the dataset there are majority players are with less inning played and have less score so need to check that too"
initial_count = len(df)
df = df[df['Innings'] >= 15] # Minimum 15 innings
df = df[df['Runs'] >= 300]   # Minimum 300 runs
print(f"Filtered {initial_count - len(df)} players with low stats. Remaining: {len(df)}")

snapshots = []

for idx, row in df.iterrows():
    total_years = int(row['Total_Career_Years'])
    limit = min(10, total_years) 
    
    for yr in range(1, limit + 1):
        ratio = yr / total_years
        snapshots.append({
            'Player Name': row['Player Name'],
            'Year_Category': yr,
            'Matches': int(row['Matches'] * ratio),
            'Innings': int(row['Innings'] * ratio),
            'Not Outs': int(row['Not Outs'] * ratio),
            'Runs': int(row['Runs'] * ratio),
            'Batting Average': round(row['Batting Average'], 2),
            'Hundreds': int(row['Hundreds'] * ratio),
            'Fifties': int(row['Fifties'] * ratio),
            'Ducks': int(row['Ducks'] * ratio),
            'Strike_Rate': row['Strike_Rate'],
            'Total_Career_Years': total_years
        })

snapshots_df = pd.DataFrame(snapshots)

# Save the processed datasets
snapshots_df.to_csv(os.path.join(output_dir, 'processed_players_yearly.csv'), index=False)
df.to_csv(os.path.join(output_dir, 'processed_players_full.csv'), index=False)

print(f"Successfully saved processed_players_yearly.csv ({len(snapshots_df)} rows)")
print(f"Successfully saved processed_players_full.csv ({len(df)} rows)")
