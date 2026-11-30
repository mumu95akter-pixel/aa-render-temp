"""out/audio_timeline.json -> one WAV, built by ONE ffmpeg call with ONE filter_complex (no Remotion, no picture, low memory).
  python3 scripts/build_audio.py [--timeline out/audio_timeline.json] [--out out/new_audio.wav] [--only music]
                                  [--start S --dur D]      (slice for local listening tests)
Same maths as src/aa/AA.jsx: music gain = min(1, keyVol(keys, t)) * min(fadeIn, fadeOut) (sine fades on loop splices);
voice and sfx exactly as aa/stems.py placed them for v2 (sfx: trim, volume, asetrate*rate, fades). Sum with amix normalize=0 per 60 s block, then the blocks (same sum, far less silence to mix).
Every sound gets its own ffmpeg input (an asplit of one shared decode stalled ffmpeg); music inputs seek to 'from'. A stalled ffmpeg is killed and retried once.
Music never loops here: a segment that would run past the end of its file is an error (music.py splices long eras instead)."""
import argparse, json, os, subprocess, sys, tempfile
ap = argparse.ArgumentParser()
ap.add_argument("--timeline", default="out/audio_timeline.json"); ap.add_argument("--out", default="out/new_audio.wav")
ap.add_argument("--only", choices=["music", "voice", "sfx"]); ap.add_argument("--start", type=float, default=0.0); ap.add_argument("--dur", type=float)
ap.add_argument("--root", default="public"); ap.add_argument("--codec", default="pcm_f32le")
a = ap.parse_args(); BUCKET = 60.0
TL = json.load(open(a.timeline, encoding="utf-8")); A = a.start; B = min(A + a.dur, TL["total"]) if a.dur else TL["total"]
def probe(f, e):
    return subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a:0", "-show_entries", e, "-of", "csv=p=0", f], capture_output=True, text=True).stdout.strip().split("\n")[0]
DUR, SR, items = {}, {}, []
for e in TL["entries"]:
    if a.only and e["kind"] != a.only: continue
    s, d = e["start"], e["dur"]
    if s + d <= A or s >= B: continue
    path = os.path.join(a.root, e["file"])
    if not os.path.exists(path): sys.exit(f"missing file: {path}")
    if path not in DUR: DUR[path] = float(probe(path, "format=duration")); SR[path] = int(probe(path, "stream=sample_rate").split(",")[0])
    items.append(dict(e, path=path, o=max(0.0, A - s), at=max(s, A) - A, len=min(s + d, B) - max(s, A)))
if not items: sys.exit("nothing in this range")
f6 = lambda x: f"{x:.6f}"
def keyvol(keys):        # smoothstep interpolation, same as keyVol() in AA.jsx; ld(0) = absolute seconds
    ex = f"{keys[-1][1]}"
    for (t0, v0), (t1, v1) in reversed(list(zip(keys, keys[1:]))):
        u = f"clip((ld(0)-{t0})/{max(1e-6, t1 - t0)},0,1)"
        ex = f"if(lte(ld(0),{t1}),{v0}+({round(v1 - v0, 6)})*{u}*{u}*(3-2*{u}),{ex})"
    return f"if(lte(ld(0),{keys[0][0]}),{keys[0][1]},{ex})"
def music_gain(e):
    s, d = e["start"], e["dur"]
    fin = f"clip((ld(0)-{s})/{e['fadeIn']},0,1)"; fout = f"clip(({f6(s + d)}-ld(0))/{e['fadeOut']},0,1)"
    if e["xfIn"]: fin = f"sin({fin}*PI/2)"
    if e["xfOut"]: fout = f"sin({fout}*PI/2)"
    return f"st(0,if(isnan(t),0,t)+{f6(s + e['o'])});min(1,{keyvol(e['keys'])})*min({fin},{fout})"
inputs, chains, labels = [], [], []
def add_input(path, loop=False, ss=None):
    inputs.extend((["-stream_loop", "-1"] if loop else []) + (["-ss", f6(ss)] if ss else []) + ["-i", path])
    return sum(1 for x in inputs if x == "-i") - 1
for i, e in enumerate(items):
    L = e["len"]
    if e["kind"] == "music":
        pos = e["from"] + e["o"]
        if pos + L > DUR[e["path"]] + 0.05: sys.exit(f"music would loop (no splice): {e['name']} needs {pos + L:.2f}s of a {DUR[e['path']]:.2f}s file")
        src = f"[{add_input(e['path'], ss=pos)}:a]"
        chain = f"atrim=0:{f6(L)},asetpts=PTS-STARTPTS,aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,volume='{music_gain(e)}':eval=frame"
    else:
        if e["kind"] == "voice":
            chain = f"atrim=start={e['from'] + e['o']:.4f}:duration={L:.4f},asetpts=PTS-STARTPTS"
        else:            # aa/stems.py fx(): trim -> volume -> rate -> fades (identical to v2); a slice cuts the finished chain
            dd = e["dur"]; f = [f"atrim=0:{dd:.4f}", "asetpts=PTS-STARTPTS", f"volume={e['vol']}"]
            if e.get("rate", 1) != 1: f += [f"asetrate={SR[e['path']]}*{e['rate']},aresample={SR[e['path']]}"]
            if e.get("fade"): fd = e["fade"]; f += [f"afade=t=in:d={fd:.3f}", f"afade=t=out:st={max(0, dd - fd):.3f}:d={fd:.3f}"]
            if e["o"] > 0: f += [f"atrim=start={e['o']:.4f}", "asetpts=PTS-STARTPTS"]
            chain = ",".join(f)
        if e["loop"]: src = f"[{add_input(e['path'], loop=True)}:a]"
        else: src = f"[{add_input(e['path'])}:a]"   # one input per sound (asplit of a shared decode can stall ffmpeg)
        chain += ",aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo"
    b = int(e["at"] // BUCKET)                 # pad only inside its 60 s block (padding every sound from 0:00 costs sounds x length)
    chains.append(f"{src}{chain},adelay={int(round((e['at'] - b * BUCKET) * 1000))}:all=1[a{i}]"); labels.append((b, f"a{i}"))
mix = lambda ls: "".join(f"[{l}]" for l in ls) + (f"amix=inputs={len(ls)}:normalize=0:dropout_transition=0" if len(ls) > 1 else "anull")
blocks = sorted({k for k, _ in labels})       # each 60 s block: amix of its sounds, delayed to the block start; then one amix of the blocks
mixes = [mix([l for k, l in labels if k == b]) + f",adelay={int(round(b * BUCKET * 1000))}:all=1[b{b}]" for b in blocks]
graph = ";\n".join(chains + mixes + [mix([f"b{b}" for b in blocks]) + f",apad,atrim=0:{f6(B - A)}[out]"])
gp = os.path.join(tempfile.gettempdir(), f"build_audio_graph_{os.getpid()}.txt"); open(gp, "w").write(graph)
os.makedirs(os.path.dirname(a.out) or ".", exist_ok=True)
tail = ["-map", "[out]", "-c:a", a.codec, "-ar", "48000", a.out]
print(f"build_audio: {len(items)} entries, {sum(1 for x in inputs if x == '-i')} inputs, {A:.2f}-{B:.2f}s -> {a.out}", flush=True)
def run(opt):
    return subprocess.run(["ffmpeg", "-y", "-nostdin", "-v", "error", *inputs, opt, gp, *tail], capture_output=True, text=True, timeout=LIMIT)
LIMIT = max(60, 0.3 * (B - A))                # a normal full build takes ~2.5 min; a stalled ffmpeg is killed and retried once
for attempt in (1, 2):
    try:
        r = run("-filter_complex_script")
        if r.returncode != 0 and "filter_complex_script" in r.stderr: r = run("-/filter_complex")   # ffmpeg >= 7.1 renamed it
        break
    except subprocess.TimeoutExpired:
        print(f"attempt {attempt}: ffmpeg made no finish within {LIMIT:.0f} s, killed", flush=True)
        if attempt == 2: sys.exit("ffmpeg stalled twice")
if r.returncode != 0: sys.exit(f"ffmpeg failed: {r.stderr[-1500:]}")
print(f"{a.out}: {probe(a.out, 'format=duration')} s")
