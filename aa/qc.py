"""QC the adult-actresses render. Usage: python aa/qc.py VIDEO OUT_DIR [startFrame] [endFrame]
freezedetect (n=-60dB:d=0.7) list, mpdecimate duplicate-frame %, ffprobe fps/codec/duration match, EBU R128 loudness,
one frame per scene start next to the scene's first line -> OUT_DIR/qc_report.txt, render_qc.html. Exit 1 on any unintended freeze."""
import json, os, re, subprocess, sys, html
V, OUT = sys.argv[1], sys.argv[2]; A = int(sys.argv[3]) if len(sys.argv) > 3 else 0; B = int(sys.argv[4]) if len(sys.argv) > 4 else 10**9
os.makedirs(OUT, exist_ok=True); FPS = 30
def run(a): return subprocess.run(a, capture_output=True, text=True)
props = json.load(open("renders/adult-actresses.json", encoding="utf-8"))
r = run(["ffmpeg", "-i", V, "-vf", "freezedetect=n=-60dB:d=0.7", "-an", "-f", "null", "-"]).stderr
st = [float(x) for x in re.findall(r"freeze_start: ([\d.]+)", r)]; en = [float(x) for x in re.findall(r"freeze_end: ([\d.]+)", r)]
freezes = [(a, en[i] if i < len(en) else None) for i, a in enumerate(st)]
# intended stillness: 1s blacks (before 03/08/11/15/16 and the channel line), black slots
blacks = [((s["startF"] - A) / FPS, (s["startF"] + s["durF"] - A) / FPS) for s in props["slots"] if s["kind"] == "black"]
SM = {x["id"]: x for x in json.load(open("out/adult-actresses-then-vs-now/slot_map.json", encoding="utf-8"))} if os.path.exists("out/adult-actresses-then-vs-now/slot_map.json") else {}
SL = {}
for x in props["slots"]: SL.setdefault(x["scene"], x["anchor"] if "anchor" in x else "")
def intended(a, b): return any(a >= x0 - 0.1 and (b if b is not None else a + 0.7) <= x1 + 0.15 for x0, x1 in blacks)
unintended = [f for f in freezes if not intended(*f)]
r = run(["ffmpeg", "-i", V, "-vf", "mpdecimate=hi=768:lo=320:frac=0.33,showinfo", "-an", "-f", "null", "-"]).stderr
kept = len(re.findall(r"pts_time:", r))
j = json.loads(run(["ffprobe", "-v", "error", "-count_frames", "-show_entries", "stream=codec_type,codec_name,pix_fmt,avg_frame_rate,width,height,nb_read_frames,duration,sample_rate", "-of", "json", V]).stdout)["streams"]
vs = next(x for x in j if x["codec_type"] == "video"); au = next((x for x in j if x["codec_type"] == "audio"), None)
nb = int(vs.get("nb_read_frames") or 0); vd = float(vs["duration"]); ad = float(au["duration"]) if au else None
dup_pct = round(100 * max(0, nb - kept) / max(1, nb), 2)
lo = run(["ffmpeg", "-i", V, "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr if au else ""
I = re.findall(r"I:\s+(-?[\d.]+) LUFS", lo); TP = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", lo)
ok = (not unintended) and vs["avg_frame_rate"] == "30/1" and vs["codec_name"] == "h264" and vs["pix_fmt"] == "yuv420p" and (ad is None or abs(vd - ad) <= 0.1)
lines = [f"QC {os.path.basename(V)} (frames {A}-{min(B, A + nb - 1)}): {'PASS' if ok else 'FAIL'}",
         f"video: {vs['codec_name']} {vs['pix_fmt']} {vs['width']}x{vs['height']} avg_frame_rate {vs['avg_frame_rate']} frames {nb} duration {vd:.3f}s",
         f"audio: {au and au['codec_name']} {au and au.get('sample_rate')}Hz duration {ad}s | video-audio diff {round(abs(vd - ad), 3) if ad else 'n/a'}s (limit 0.1)",
         f"loudness: integrated {I[-1] if I else '?'} LUFS, true peak {TP[-1] if TP else '?'} dBFS (VO target -16)",
         f"freezedetect (n=-60dB:d=0.7): {len(freezes)} segment(s), unintended {len(unintended)}"] + \
        [f"  freeze {a:.2f}-{b if b is None else round(b, 2)}s {'(intended 1s black)' if intended(a, b) else 'UNINTENDED'}" for a, b in freezes] + \
        [f"mpdecimate near-identical frames: {nb - kept}/{nb} = {dup_pct}% (slow Ken Burns and graphic holds count here)"]
open(f"{OUT}/qc_report.txt", "w").write("\n".join(lines) + "\n"); print("\n".join(lines))
rows = []; seen = set()
for s in props["slots"]:
    if s["scene"] in seen or s["kind"] == "black" or not (A <= s["startF"] < B): continue
    seen.add(s["scene"]); t = (s["startF"] - A + 6) / FPS
    if t > vd: continue
    fn = f"scene_{s['scene']:02d}.jpg"; run(["ffmpeg", "-y", "-v", "error", "-ss", f"{t:.3f}", "-i", V, "-frames:v", "1", "-vf", "scale=640:-1", f"{OUT}/{fn}"])
    rows.append(f"<tr><td>{s['scene']:02d}<br><small>{s['id']}</small></td><td>{html.escape(s.get('anchor') or '')}</td><td><img src='{fn}'></td></tr>")
css = "body{background:#111;color:#ddd;font:14px system-ui;margin:16px}td{border-bottom:1px solid #333;padding:6px;vertical-align:top}img{width:560px}small{color:#999}pre{color:#fc3}"
open(f"{OUT}/render_qc.html", "w", encoding="utf-8").write(f"<!doctype html><meta charset=utf-8><style>{css}</style><pre>{html.escape(chr(10).join(lines))}</pre><table>{''.join(rows)}</table>")
sys.exit(0 if ok else 1)
