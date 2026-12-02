"""Prepare the small static feeds after reading Dot's publication file."""
import json
from datetime import date, timedelta
from pathlib import Path

news = Path(__file__).resolve().parents[1] / "news"
source = json.loads((news / "reports.json").read_text(encoding="utf-8"))
days = sorted(source["reports"], key=lambda report: report["date"], reverse=True)
current = []
if days:
    latest = date.fromisoformat(days[0]["date"])
    monday = latest - timedelta(days=latest.weekday())
    current = [r for r in days if r["date"] >= monday.isoformat()]

# A weekly report's date is the Monday of the period it covers.
weeks = sorted(source.get("weeks", []), key=lambda report: report["date"], reverse=True)
latest_week = [dict(weeks[0], previous=weeks[1]["date"] if len(weeks) > 1 else None)] if weeks else []
for name, data in [("current", current), ("latest-week", latest_week), ("weeks", weeks)]:
    path = news / (name + ".json")
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n",
                    encoding="utf-8")
