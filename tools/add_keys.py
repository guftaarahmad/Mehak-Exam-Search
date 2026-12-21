"""Add answers, chapters and confidence from keys/<subject>.json to the MCQs in a data file.

Run after build.py:  python3 tools/add_keys.py data/physics.json keys/physics.json
Each MCQ gets "answer" (0-3, or null when it can't be used in tests), "chapter"
(number in the NBF 11th book for the National Curriculum 2022-23, 0 = not in that
book) and "conf" ("official", "high", "medium", "low" or "none").
"""
import json, sys

data_path, keys_path = sys.argv[1], sys.argv[2]
data = json.load(open(data_path))
keys = json.load(open(keys_path))
missing = 0
for q in data["questions"]:
    if q["type"] != "MCQ":
        continue
    k = keys.get(f"{q['paper']}|{q['number']}")
    if not k:
        missing += 1
        q.update(answer=None, chapter=0, conf="none")
        continue
    q.update(answer=k["answer"], chapter=k["chapter"], conf=k["conf"])
json.dump(data, open(data_path, "w"), ensure_ascii=False, indent=0)
print(data_path, "MCQs without a key:", missing)
