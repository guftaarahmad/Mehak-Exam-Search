"""Build data/practice-<subject>.json for the Practice MCQs page.

Reads the generated practice MCQ files (one JSON per chapter, as written by
the practice-MCQ build script) and writes one compact file for practice.js.

Usage: python3 tools/make_practice.py practice-src/biology data/practice-biology.json
       python3 tools/make_practice.py practice-src/chemistry data/practice-chemistry.json
       python3 tools/make_practice.py practice-src/physics data/practice-physics.json
"""
import glob
import json
import os
import sys

L = "ABCD"


def main(src, out):
    questions = []
    label = ""
    for path in sorted(glob.glob(os.path.join(src, "ch*.json"))):
        with open(path, encoding="utf-8") as f:
            d = json.load(f)
        label = d["meta"]["label"]
        for q in d["questions"]:
            if q.get("is_past_paper") is not False:
                raise SystemExit(f"{q['id']}: not marked as generated practice")
            questions.append({
                "id": q["id"],
                "chapter": q["chapter"],
                "topic": q["topic"],
                "text": q["stem"],
                "options": [q["options"][k] for k in L],
                "answer": L.index(q["answer"]),
                "why": q["justification"],
                "source": q["source"],
                "conf": q["confidence"],
                "note": q.get("confidence_note", ""),
                # FBISE Assessment Framework flags (tools/apply_formative.py); pages skip formative ones.
                "formative": q.get("formative", False),
                "practical": q.get("practical", False),
                "af_status": q.get("af_status", ""),
                "af_slo": q.get("af_slo") or ([q["slo_id"]] if q.get("slo_id") else []),
                "af_ambiguous": q.get("af_ambiguous", False),
                "af_note": q.get("af_note", ""),
            })
    with open(out, "w", encoding="utf-8") as f:
        json.dump({"label": label, "origin": "generated-practice", "questions": questions},
                  f, ensure_ascii=False, separators=(",", ":"))
    print(out, len(questions))


if __name__ == "__main__":
    main(*sys.argv[1:3])
