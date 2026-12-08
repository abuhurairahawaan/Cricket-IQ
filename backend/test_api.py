import requests
import json

BASE = "http://localhost:8000"

data = {
    "career_runs": 3000,
    "player_years": 4,
    "strike_rate": 85.5,
    "avg_run": 42.0,
    "matches_played": 60,
    "years_to_predict": 3
}

# Which data sources does the server have?
try:
    sources = requests.get(f"{BASE}/sources").json()["available"]
except Exception as e:
    print(f"Failed to connect: {e}")
    raise SystemExit(1)

print("Available data sources:", sources)

for source in sources:
    payload = {**data, "source": source}
    print(f"\n=== Testing /analyze with source='{source}' ===")
    print(json.dumps(payload, indent=2))

    response = requests.post(f"{BASE}/analyze", json=payload)
    if response.status_code == 200:
        print("Success!")
        print(json.dumps(response.json(), indent=2))
    else:
        print(f"Error {response.status_code}: {response.text}")
