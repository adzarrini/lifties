#!/usr/bin/env python3
"""Download each exercise's demo photos (free-exercise-db, public domain), resize them for phones,
and regenerate src/data/demos.ts. Run after adding an exercise to data/program.json.
Needs ImageMagick (`magick`)."""
import json, os, subprocess, tempfile, urllib.request

root = os.path.join(os.path.dirname(__file__), '..')
os.chdir(root)
data = json.load(open('data/program.json'))
os.makedirs('assets/demos', exist_ok=True)
with tempfile.TemporaryDirectory() as tmp:
    for slug, ex in data['exercises'].items():
        for i in (0, 1):
            out = f'assets/demos/{slug}-{i}.jpg'
            if os.path.exists(out):
                continue
            src = os.path.join(tmp, f'{slug}-{i}.jpg')
            urllib.request.urlretrieve(
                f"https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/{ex['demo']}/{i}.jpg", src)
            subprocess.run(['magick', src, '-resize', '600x', '-strip', '-quality', '72', out], check=True)

lines = [
    '// Generated from data/program.json by scripts/gen-demos.py. Do not edit by hand.',
    '// Start and end photos of each exercise, from free-exercise-db (public domain).',
    "import type { ImageSourcePropType } from 'react-native';",
    '',
    'export const DEMOS: Record<string, [ImageSourcePropType, ImageSourcePropType]> = {',
]
for slug in data['exercises']:
    lines.append(f"  '{slug}': [require('../../assets/demos/{slug}-0.jpg'), require('../../assets/demos/{slug}-1.jpg')],")
lines.append('};')
open('src/data/demos.ts', 'w').write('\n'.join(lines) + '\n')
print(f"{len(data['exercises'])} exercises")
