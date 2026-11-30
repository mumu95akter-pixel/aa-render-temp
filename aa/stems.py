"""Premix the VO segments and the SFX into two stems (ffmpeg, sample-accurate placement from the props), so Remotion's
audio render only has ~27 elements instead of 140 (each element costs a full-length temp WAV on the runner's disk).
Music keeps its volume curves inside Remotion. Writes public/audio/stems_aa/{vo,sfx}.wav + renders/adult-actresses-audio.json.
Usage (runner): python3 jdn/stems.py"""
import json, os, subprocess, tempfile
FPS = 30
p = json.load(open(os.environ.get("PROPS", "renders/adult-actresses.json"), encoding="utf-8")); T = p["totalF"] / FPS
os.makedirs("public/audio/stems_aa", exist_ok=True)
def mix(name, items, build):
    inputs, chains = [], []
    for i, it in enumerate(items):
        loop, src, filt = build(it)
        inputs += (["-stream_loop", "-1"] if loop else []) + ["-i", src]
        chains.append(f"[{i}:a]{filt},aresample=48000,aformat=channel_layouts=stereo,adelay={int(round(it['startF'] / FPS * 1000))}:all=1[a{i}]")
    graph = ";".join(chains) + ";" + "".join(f"[a{i}]" for i in range(len(items))) + f"amix=inputs={len(items)}:normalize=0:dropout_transition=0,apad,atrim=0:{T:.3f}[out]"
    open(os.path.join(tempfile.gettempdir(), f"{name}.txt"), "w").write(graph)
    gp = os.path.join(tempfile.gettempdir(), f"{name}.txt"); tail = ["-map", "[out]", "-c:a", "pcm_s16le", "-ar", "48000", f"public/audio/stems_aa/{name}.wav"]
    r = subprocess.run(["ffmpeg", "-y", "-v", "error", *inputs, "-filter_complex_script", gp, *tail], capture_output=True, text=True)
    if r.returncode != 0 and "filter_complex_script" in r.stderr:   # ffmpeg >= 7.1 renamed it
        r = subprocess.run(["ffmpeg", "-y", "-v", "error", *inputs, "-/filter_complex", gp, *tail], capture_output=True, text=True)
    if r.returncode != 0: raise SystemExit(f"stem {name} failed: {r.stderr[-800:]}")
def vo(v):  # segment of a scene file: from fromF for durF frames
    return False, "public/" + v["file"], f"atrim=start={v['fromF'] / FPS:.4f}:duration={v['durF'] / FPS:.4f},asetpts=PTS-STARTPTS"
def fx(x):
    d = x["durF"] / FPS; f = [f"atrim=0:{d:.4f}", "asetpts=PTS-STARTPTS", f"volume={x['vol']}"] + ([f"asetrate=44100*{x['rate']},aresample=44100"] if x.get("rate", 1) != 1 else [])
    if x.get("fadeF"): fd = x["fadeF"] / FPS; f += [f"afade=t=in:d={fd:.3f}", f"afade=t=out:st={max(0, d - fd):.3f}:d={fd:.3f}"]
    return bool(x.get("loop")), "public/" + x["file"], ",".join(f)
mix("vo", p["voice"], vo); mix("sfx", p["sfx"], fx)
q = dict(p, voice=[dict(file="audio/stems_aa/vo.wav", startF=0, fromF=0, durF=p["totalF"])], sfx=[dict(file="audio/stems_aa/sfx.wav", startF=0, durF=p["totalF"], vol=1, name="sfx_stem")])
json.dump(q, open("renders/adult-actresses-audio.json", "w"))
for n in ("vo", "sfx"): print(n, subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f"public/audio/stems_aa/{n}.wav"], capture_output=True, text=True).stdout.strip(), "s")
print("audio elements now:", len(q["voice"]) + len(q["sfx"]) + len(q["music"]) + sum(1 for s in q["slots"] if s.get("bite")))
