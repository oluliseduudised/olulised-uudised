"""Check the packed preview, then exercise the next two builds in isolation."""
import json
import shutil
import subprocess
import sys
import tempfile
from datetime import date, timedelta
from pathlib import Path

root = Path(__file__).resolve().parents[1]
preview = Path(sys.argv[1])


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def check_current(news):
    days = sorted(read(news / "reports.json")["reports"],
                  key=lambda day: day["date"], reverse=True)
    expected = []
    if days:
        latest = date.fromisoformat(days[0]["date"])
        monday = (latest - timedelta(days=latest.weekday())).isoformat()
        expected = [day for day in days if day["date"] >= monday]
    assert read(news / "current.json") == expected


def check_archive(news):
    days = sorted(read(news / "reports.json")["reports"],
                  key=lambda day: day["date"], reverse=True)
    dates = [day["date"] for day in days]
    assert read(news / "dates.json") == dates
    search_days = read(news / "search.json")
    assert [day for day, entries in search_days] == dates
    for report, (_, entries) in zip(days, search_days):
        assert read(news / "days" / (report["date"] + ".json")) == report
        expected = [(i, s) for i, s in enumerate(report["stories"])
                    if isinstance(s, dict) and s.get("title")]
        assert len(entries) == len(expected)
        for (index, title, topic, text), (i, story) in zip(entries, expected):
            assert (index, title, topic) == (i, story["title"], story.get("category", ""))
            assert (story.get("detail") or "").lower() in text


for name in ("index.html", "style.css", "app.js", "news/reports.json"):
    assert (preview / name).read_bytes() == (root / name).read_bytes(), name
check_current(preview / "news")
check_archive(preview / "news")
print("Packaged preview matches the publication source.")

with tempfile.TemporaryDirectory() as work:
    folder = Path(work)
    news = folder / "news"
    news.mkdir()
    scripts = folder / "scripts"
    scripts.mkdir()
    builder = scripts / "prepare_editions.py"
    shutil.copyfile(root / "scripts" / builder.name, builder)
    source = read(preview / "news/reports.json")
    archive = list(source["reports"])
    last_date = max((day["date"] for day in archive), default="2000-01-01")
    next_day = (date.fromisoformat(last_date) + timedelta(days=1)).isoformat()
    new_report = {"date": next_day, "stories": [{"title": "Test – uus päev"}]}
    source["reports"].append(new_report)
    for title in ("Test – uus päev", "Test – parandatud"):
        new_report["stories"][0]["title"] = title
        path = news / "reports.json"
        path.write_text(json.dumps(source), encoding="utf-8")
        subprocess.run([sys.executable, str(builder)], check=True)
        assert read(path) == source
        assert read(path)["reports"][:-1] == archive
        check_current(news)
        check_archive(news)
        assert read(news / "current.json")[0] == new_report
        print(f"{next_day}: {title} OK")
