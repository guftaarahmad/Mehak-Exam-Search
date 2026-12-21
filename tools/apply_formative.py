"""Flag questions from FORMATIVE topics (not examined) using the FBISE Assessment Framework.

The FBISE Assessment Framework for Biology Grade XI (National Curriculum 2022-23) marks every
SLO as Summative (examined) or Formative (taught, but NOT in the annual examination).
Nothing is deleted: questions get a "formative" flag and the pages skip flagged ones
(EXCLUDE_FORMATIVE in practice.js and test.js; set it to false to bring them back).

Inputs (assessment-framework/):
  biology-slos.json            SLO list copied from pages 1-32 of the framework
  practice-topic-map.json      practice-MCQ topic -> SLO(s), plus per-question overrides
  test-formative.json          past-paper MCQs on formative SLOs ("paper|number" -> SLO)
  test-practical.json          past-paper MCQs on SLOs that are summative for the practical (PBA) only

Usage (run from the repo root):
  python3 tools/apply_formative.py            # updates practice-src/biology/*.json and keys/biology.json
  python3 tools/make_practice.py practice-src/biology data/practice-biology.json
  python3 tools/add_keys.py data/questions.json keys/biology.json
"""
import glob
import json
import re

AF = "assessment-framework/"
slos = {s["id"]: s for s in json.load(open(AF + "biology-slos.json"))["slos"]}
tm = json.load(open(AF + "practice-topic-map.json"))
topics, over = tm["topics"], tm["overrides"]


def status_of(ids):
    forms = {slos["B-11-" + i]["form"] for i in ids}
    pba = any(slos["B-11-" + i]["pba"] for i in ids)
    return forms, pba


# ---- practice MCQs ----
for path in sorted(glob.glob("practice-src/biology/ch*.json")):
    d = json.load(open(path, encoding="utf-8"))
    for q in d["questions"]:
        t = topics[f"{q['chapter']}|{q['topic']}"]
        o = over.get(q["id"])
        formative = {"S": False, "F": True, "U": False, "M": False}[t["status"]]
        ambiguous = t["status"] == "U" or "Ambiguous" in t["note"]
        note = t["note"]
        # Mixed topics (summative + formative SLOs) were reviewed question by question: the
        # overrides list the formative ones, every other question in them is summative.
        if o:
            formative, ambiguous = o["formative"], o["ambiguous"]
            note = o.get("note") or note
        forms, pba = status_of(t["slos"]) if t["slos"] else (set(), False)
        q["af_slo"] = ["B-11-" + s for s in t["slos"]]
        q["af_status"] = ("formative" if formative else "no-slo" if not t["slos"]
                          else "summative-practical-only" if pba and forms == {"summative"} else "summative")
        q["formative"] = formative
        # Summative for practical only (PBA): not in the 11th written MCQ pool, kept for class 12.
        q["practical"] = q["af_status"] == "summative-practical-only"
        q["af_ambiguous"] = ambiguous
        q["af_note"] = note
    with open(path, "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, indent=1)
        f.write("\n")

# ---- past paper MCQs ----
keys = json.load(open("keys/biology.json"))
flags = json.load(open(AF + "test-formative.json"))
practical = json.load(open(AF + "test-practical.json"))
for k, v in keys.items():
    v.pop("practical", None); v.pop("af_practical_slo", None)
    v.pop("formative", None); v.pop("af_slo", None); v.pop("af_ambiguous", None); v.pop("af_note", None)
for k, v in flags.items():
    if k not in keys:
        raise SystemExit(f"{k}: not in keys/biology.json")
    keys[k].update(formative=True, af_slo=v["slo"], af_ambiguous=v["ambiguous"], af_note=v["note"])
json.dump(keys, open("keys/biology.json", "w"), ensure_ascii=False, indent=0)
for k, v in practical.items():
    if k not in keys or keys[k].get("formative"):
        raise SystemExit(f"{k}: missing or already formative")
    keys[k].update(practical=True, af_practical_slo=v["slo"])
json.dump(keys, open("keys/biology.json", "w"), ensure_ascii=False, indent=0)
print("practice-src and keys updated; flagged past-paper MCQs:", len(flags))
