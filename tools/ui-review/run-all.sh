#!/bin/bash
# Runs every probe file from a clean results.json, then prints a summary.
cd "$(dirname "$0")"
rm -f results.json
for f in conf1 conf2 conf3 conf4 conf5 conf6; do bash run.sh $f.py > /tmp/ui-review-$f.log 2>&1; echo "$f done"; done
python3 - << 'PY'
import json, collections
d = json.load(open('results.json'))
print(collections.Counter(x['status'] for x in d), len(d), 'checks')
for x in d:
    if x['status'] != 'PASS': print(f"[{x['status']}] {x['id']}: {x['title'][:100]}")
PY
