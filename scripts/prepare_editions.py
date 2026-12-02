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

# Calendar and search are loaded independently; full articles are fetched by date.
def write_feed(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n",
                    encoding="utf-8")


day_folder = news / "days"
day_folder.mkdir(exist_ok=True)
dates = []
search_days = []
for day in days:
    key = date.fromisoformat(day["date"]).isoformat()
    dates.append(key)
    write_feed(day_folder / (key + ".json"), day)
    entries = []
    for index, story in enumerate(day["stories"]):
        if not isinstance(story, dict) or not story.get("title"):
            continue
        fields = [story.get(field) for field in ("summary", "why", "detail")]
        fields.extend(source.get("name") for source in story.get("sources", []) or []
                      if isinstance(source, dict))
        text = " ".join(field for field in fields if isinstance(field, str)).lower()
        entries.append([index, story["title"], story.get("category", ""), text])
    search_days.append([key, entries])

active_dates = set(dates)
for generated in day_folder.glob("????-??-??.json"):
    if generated.stem not in active_dates:
        generated.unlink()

write_feed(news / "dates.json", dates)
write_feed(news / "search.json", search_days)

# A weekly report's date is the Monday of the period it covers.
weeks = sorted(source.get("weeks", []), key=lambda report: report["date"], reverse=True)
latest_week = [dict(weeks[0], previous=weeks[1]["date"] if len(weeks) > 1 else None)] if weeks else []
for name, data in [("current", current), ("latest-week", latest_week), ("weeks", weeks)]:
    write_feed(news / (name + ".json"), data)
