"""One-off: turn an answer sheet (index letter chapter [~|?]) into keys/<subject>.json."""
import json, sys
data, ans, out = sys.argv[1:4]
official = set(sys.argv[4].split(';')) if len(sys.argv) > 4 else set()
mcqs = [q for q in json.load(open(data))['questions'] if q['type'] == 'MCQ']
keys = {}
for line in open(ans):
    p = line.split()
    q = mcqs[int(p[0])]
    k = f"{q['paper']}|{q['number']}"
    ch = int(p[2])
    if p[1] == 'X':
        keys[k] = {"answer": None, "chapter": ch, "conf": "none"}
        continue
    conf = 'low' if '?' in p[3:] else 'medium' if '~' in p[3:] else 'high'
    if q['paper'] in official:
        conf = 'official'
    keys[k] = {"answer": "ABCD".index(p[1]), "chapter": ch, "conf": conf}
json.dump(keys, open(out, 'w'), ensure_ascii=False, indent=0)
print(out, len(keys))
