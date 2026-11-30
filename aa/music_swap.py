"""Replace ONLY the 'music' list in a props file (voice, sfx, slots, overlays untouched). Content ID swap 2026-11-30.
Usage: py aa/music_swap.py <props_in.json> <props_out.json>"""
import json, sys
sys.path.insert(0, "aa"); from music_props import music_props
p = json.load(open(sys.argv[1], encoding="utf-8")); MUS = json.load(open("out/adult-actresses-then-vs-now/music.json", encoding="utf-8"))
p["music"] = music_props(MUS)
import os
claimed = {os.path.splitext(f)[0] for f in os.listdir("public/audio/_claimed")} if os.path.isdir("public/audio/_claimed") else set()
bad = [m["file"] for m in p["music"] if os.path.splitext(os.path.basename(m["file"]))[0] in claimed]
assert not bad, bad
json.dump(p, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False)
print(sys.argv[2], "music entries:", len(p["music"]))
