// Flatten the composition's audio (voice, sfx, music) from the render props into one timeline in SECONDS:
//   node scripts/export_audio_timeline.mjs [props.json] [out/audio_timeline.json]
// Every entry is what src/aa/AA.jsx plays: file (under public/), start, dur, from (offset inside the file), loop,
// and the gain: sfx = constant vol (+ fade, rate); music = keyVol(keys) smoothstep curve x fade in/out (sine on loop splices).
// scripts/build_audio.py turns this file into ONE ffmpeg filter_complex (no Remotion, no picture).
import fs from 'node:fs';
const FPS = 30;
const [src = 'renders/adult-actresses-v3-audio-src.json', out = 'out/audio_timeline.json'] = process.argv.slice(2);
const p = JSON.parse(fs.readFileSync(src, 'utf8'));
const s = (f) => Math.round((f / FPS) * 1e6) / 1e6;
const tl = [];
for (const v of p.voice) tl.push({ kind: 'voice', file: v.file, start: s(v.startF), dur: s(v.durF), from: s(v.fromF || 0), loop: false, vol: 1 });
for (const x of p.sfx) tl.push({ kind: 'sfx', name: x.name, file: x.file, start: s(x.startF), dur: s(Math.max(1, x.durF)), from: 0, loop: !!x.loop, vol: x.vol, rate: x.rate || 1, fade: x.fadeF ? s(x.fadeF) : 0 });
for (const m of p.music) tl.push({ kind: 'music', name: m.name, file: m.file, start: s(m.startF), dur: s(m.durF), from: s(m.fromF || 0), loop: true,
  keys: m.keys, fadeIn: s(Math.max(1, m.fadeInF)), fadeOut: s(Math.max(1, m.fadeOutF)), xfIn: !!m.xfIn, xfOut: !!m.xfOut });
tl.sort((a, b) => a.start - b.start || a.kind.localeCompare(b.kind));
fs.mkdirSync(out.replace(/[\\/][^\\/]*$/, ''), { recursive: true });
fs.writeFileSync(out, JSON.stringify({ source: src, fps: FPS, total: s(p.totalF), entries: tl }, null, 1));
const n = (k) => tl.filter((e) => e.kind === k).length;
console.log(`${out}: ${tl.length} entries (voice ${n('voice')}, sfx ${n('sfx')}, music ${n('music')}), total ${s(p.totalF)} s`);
