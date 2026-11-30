"""QC for the music swap (warnings only). Usage:
python3 aa/qc_swap.py <old.mp4> <new.mp4> <new_music.wav> <new_audio.wav> [vo.wav]
- picture: identical video stream (packet MD5), same frame count / codec / bitrate
- durations: video vs audio within 0.1 s
- loudness: VO stem integrated; Era 2 / Era 4 bed (music-only render) vs the OLD bed levels (OLD_BEDS, measured locally from
  the v1 music before the claimed files were removed) must be within +-1 LU and below the VO
- silencedetect: old vs new, differences outside Era 2 / Era 4 are flagged
- snippets: 20 s around scene_11 start, 24->25, scene_38 start, 50->51 -> out/snippets/*.mp3"""
import json, os, re, subprocess, sys
OLD, NEW, NMUS, NAUD = sys.argv[1:5]; VO = sys.argv[5] if len(sys.argv) > 5 else "public/audio/stems_aa/vo.wav"
vo = json.load(open("public/data/vo_words.json", encoding="utf-8")); SC = {s["n"]: s for s in vo["scenes"]}
st = lambda n: SC[n]["offset"]; en = lambda n: SC[n]["offset"] + SC[n]["dur"]
# flat-12% bed windows (no swell, duck, fade or loop splice in v1 or v2), so the v1 reference is exact
WIN = {"era2_part1": (370.0, 480.0), "era2_part2": (615.0, 735.0), "era3_part2": (890.0, 1170.0), "era4": (1190.0, 1390.0)}
ERAS = {"era2": (st(11), en(24)), "era3": (st(25), en(37)), "era4": (st(38), en(50)), "end": (st(52), vo["total"])}
OLD_BEDS = json.load(open("aa/qc_swap_old_beds.json"))   # {"era2_part1": LUFS, ...}: level of the bed each new track replaces
def run(*a): return subprocess.run(a, capture_output=True, text=True)
def probe(f, sel, entries):
    return run("ffprobe", "-v", "error", "-select_streams", sel, "-show_entries", entries, "-of", "json", f).stdout
def lufs(f, a=None, b=None):
    cmd = ["ffmpeg", "-nostats", "-v", "info"] + (["-ss", f"{a:.3f}", "-t", f"{b - a:.3f}"] if a is not None else []) + ["-i", f, "-map", "0:a:0", "-af", "ebur128=framelog=quiet", "-f", "null", "-"]
    m = re.findall(r"I:\s+(-?[\d.]+) LUFS", run(*cmd).stderr); return float(m[-1]) if m else None
def silences(f):
    e = run("ffmpeg", "-nostats", "-i", f, "-map", "0:a:0", "-af", "silencedetect=n=-50dB:d=0.5", "-f", "null", "-").stderr
    s = [float(x) for x in re.findall(r"silence_start: (-?[\d.]+)", e)]; t = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", e)]
    return list(zip(s, t + [None] * (len(s) - len(t))))
L, warn = [], 0
def W(msg):
    global warn; warn += 1; L.append("WARN " + msg)
# picture
md5 = lambda f: run("ffmpeg", "-v", "error", "-i", f, "-map", "0:v:0", "-c", "copy", "-f", "md5", "-").stdout.strip()
po, pn = json.loads(probe(OLD, "v:0", "stream=codec_name,bit_rate,nb_frames,width,height,pix_fmt"))["streams"][0], json.loads(probe(NEW, "v:0", "stream=codec_name,bit_rate,nb_frames,width,height,pix_fmt"))["streams"][0]
mo, mn = md5(OLD), md5(NEW)
L.append(f"picture old: {po}"); L.append(f"picture new: {pn}"); L.append(f"video stream MD5 old {mo} / new {mn}: {'IDENTICAL' if mo == mn else 'DIFFERENT'}")
if mo != mn or po != pn: W("picture is not identical to v1")
# durations
d = lambda f, s: float(json.loads(probe(f, s, "stream=duration"))["streams"][0]["duration"])
vd, ad = d(NEW, "v:0"), d(NEW, "a:0"); L.append(f"new MP4: video {vd:.3f} s, audio {ad:.3f} s, diff {abs(vd - ad):.3f} s (limit 0.1)")
if abs(vd - ad) > 0.1: W("video/audio duration differ by more than 0.1 s")
# loudness
vo_l = lufs(VO); full_o, full_n = lufs(OLD), lufs(NEW)
L.append(f"VO stem integrated {vo_l} LUFS (target -16); full mix old {full_o} / new {full_n} LUFS")
for k, (a, b) in WIN.items():
    n = lufs(NMUS, a, b); o = OLD_BEDS.get(k); vk = lufs(VO, a, b)
    ok = o is not None and n is not None and abs(n - o) <= 1.0 and n < vk
    L.append(f"{k} {a:.1f}-{b:.1f}s: bed old {o} / new {n} LUFS (diff {None if o is None or n is None else round(n - o, 2)} LU), VO here {vk} LUFS: {'OK' if ok else 'CHECK'}")
    if not ok: W(f"{k} bed level outside +-1 LU of v1 or not below the VO")
# silences
so, sn = silences(OLD), silences(NEW)
inside = lambda t: any(a - 3 <= t <= b + 3 for a, b in ERAS.values())
fmt = lambda s: {(round(a, 1), round(b, 1) if b else None) for a, b in s if not inside(a)}
diff = fmt(so) ^ fmt(sn)
L.append(f"silencedetect (-50 dB, 0.5 s): old {len(so)} / new {len(sn)} silences; differences outside the swapped eras: {sorted(diff, key=lambda x: x[0]) or 'none'}")
if diff: W("silences differ outside the swapped eras")
# snippets
os.makedirs("out/snippets", exist_ok=True)
for name, t in (("scene11_start", st(11)), ("scene24_to_25", st(25)), ("scene38_start", st(38)), ("scene50_to_51", st(51)), ("end_screen", vo["total"] - 10)):
    a = max(0, t - 10); run("ffmpeg", "-y", "-v", "error", "-ss", f"{a:.3f}", "-t", "20", "-i", NAUD, "-c:a", "libmp3lame", "-b:a", "192k", f"out/snippets/{name}.mp3")
    L.append(f"snippet {name}.mp3: {a:.1f}-{a + 20:.1f}s")
L.insert(0, f"QC music swap: {'PASS' if warn == 0 else f'{warn} WARNING(S)'}")
print("\n".join(L))
