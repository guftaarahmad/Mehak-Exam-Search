"""Build data/short-<subject>.json for the Advanced Short Question Test page.

Reads the generated practice short questions (one JSON per chapter), checks
them and writes one compact file for short.js.

Usage: python3 tools/make_short.py short-src/biology data/short-biology.json assessment-framework/biology-slos.json
"""
import glob
import json
import os
import sys


def check(q, slos):
    if q.get("is_past_paper") is not False:
        raise SystemExit(f"{q['id']}: not marked as generated practice")
    slo = slos.get(q["slo_id"])
    if not slo or slo["form"] != "summative" or slo["pba"]:
        raise SystemExit(f"{q['id']}: SLO {q['slo_id']} is not examined in the written paper")
    if sum(g["need"] for g in q["marking"]) != q["marks"]:
        raise SystemExit(f"{q['id']}: marking points do not add up to {q['marks']} marks")
    for g in q["marking"]:
        if sum(p["marks"] for p in g["points"]) < g["need"]:
            raise SystemExit(f"{q['id']}: a group has too few points")


def main(src, out, slo_file):
    with open(slo_file, encoding="utf-8") as f:
        slos = {s["id"]: s for s in json.load(f)["slos"]}
    questions = []
    for path in sorted(glob.glob(os.path.join(src, "ch*.json"))):
        with open(path, encoding="utf-8") as f:
            chapter = json.load(f)
        for q in chapter:
            check(q, slos)
            questions.append({
                "id": q["id"],
                "chapter": q["chapter"],
                "topic": q["topic"],
                "slo": q["slo_id"],
                "level": q["level"],
                "marks": q["marks"],
                "split": q["mark_split"],
                "text": q["question"],
                "table": q["table"],
                # Each group: `need` marks can be earned from its points; more points than needed = "any N".
                "groups": [{"need": g["need"], "points": [[p["text"], p["marks"]] for p in g["points"]]}
                           for g in q["marking"]],
                "pages": q["pages"],
                "conf": q["confidence"],
                "note": q["confidence_note"],
            })
    with open(out, "w", encoding="utf-8") as f:
        json.dump({"label": "Generated practice short questions, not past paper questions",
                   "origin": "generated-practice", "questions": questions},
                  f, ensure_ascii=False, separators=(",", ":"))
    print(out, len(questions))


if __name__ == "__main__":
    main(*sys.argv[1:4])
