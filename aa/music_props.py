"""music.json -> the props 'music' list (shared by build.py and music_swap.py). fromF = start offset inside the track,
xfIn/xfOut = equal-power fade (used only on loop splices); gain = per-track level match (see music.py GAIN)."""
FPS = 30
def F(t): return int(round(t * FPS))
def music_props(MUS):
    out = []
    for t in MUS["tracks"]:
        g = t.get("gain", 1.0)
        m = dict(file=t["file"], name=t["name"], startF=F(t["start"]), durF=F(t["end"]) - F(t["start"]), fadeInF=F(t["fadeIn"]), fadeOutF=F(t["fadeOut"]),
                 keys=[[k[0], round(k[1] / 100 * 2.0 * g, 5)] for k in t["keys"]])
        if t.get("frm"): m["fromF"] = F(t["frm"])
        if t.get("xfIn"): m["xfIn"] = True
        if t.get("xfOut"): m["xfOut"] = True
        out.append(m)
    return out
