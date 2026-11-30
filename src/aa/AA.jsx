import React from 'react';
import { AbsoluteFill, Audio, Easing, Img, OffthreadVideo, Sequence, interpolate, random, staticFile, useCurrentFrame } from 'remotion';
import { sans, serif, mono, prog, p3, expo, sine, clamp, backOut } from '../jl/kit.jsx';

// 50 Most Loved Adult Actresses Then vs Now (SENPAI). Strictly SFW: no zoom punches (S8), Ken Burns never toward a body (gentle 1.00-1.05),
// all grades/blurs/scanlines are baked into the media (R9); grain + vignette are added in the final ffmpeg pass on Actions.
const ERA = {
  0: { bg: '#14110e', ink: '#f2ede4', acc: '#E8A840', mute: '#a59c8f', num: serif },
  1: { bg: '#efe4cf', ink: '#2a2118', acc: '#b8892e', mute: '#7d6d58', num: serif },
  2: { bg: '#faf4ec', ink: '#231a17', acc: '#f0644f', mute: '#86766c', num: sans },
  3: { bg: '#f1f2ee', ink: '#18201f', acc: '#1f9e9a', mute: '#6f7a78', num: sans },
  4: { bg: '#faf7fb', ink: '#1f1724', acc: '#b04fd6', mute: '#7f7187', num: sans },
};
const eraOf = (sc) => (sc >= 2 && sc <= 10 ? 1 : sc <= 24 && sc >= 11 ? 2 : sc >= 25 && sc <= 37 ? 3 : sc >= 38 && sc <= 51 ? 4 : 0);
const elastic = Easing.elastic(1);   // ~ elastic.out(1, 0.3): ONLY "PASSED" (18) and "10th of 135" (26)
const fill = { width: '100%', height: '100%', objectFit: 'cover' };
const env = (f, d, i = 12, o = 10) => Math.min(prog(f, 0, i, p3), 1 - prog(f, d - o, d, Easing.in(Easing.quad)));
const KB = { in: (p) => [1 + 0.05 * p, 0], out: (p) => [1.05 - 0.05 * p, 0], panL: (p) => [1.05, 1.5 - 3 * p], panR: (p) => [1.05, -1.5 + 3 * p] };
const Mask = ({ y, children, style }) => <div style={{ overflow: 'hidden', paddingBottom: 6, ...style }}><div style={{ transform: `translateY(${y}%)` }}>{children}</div></div>;
const Chip = ({ text, e, light }) => (
  <div style={{ position: 'absolute', left: 80, top: 70, fontFamily: mono, fontWeight: 600, fontSize: 30, letterSpacing: 6, color: light ? '#111' : '#fff',
    background: light ? 'rgba(255,255,255,0.88)' : 'rgba(10,10,10,0.55)', padding: '8px 20px', borderLeft: `6px solid ${ERA[e].acc}` }}>{text}</div>
);

// ---------- photo / video ----------
const Photo = ({ s }) => {
  const f = useCurrentFrame(); const p = prog(f, 0, s.durF, sine); const [sc, x] = (KB[s.move] || KB.in)(p); const e = eraOf(s.scene);
  const bg = s.file.replace('images/aa/', 'images/aa/bg/');
  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      <AbsoluteFill><Img src={staticFile(bg)} style={fill} /></AbsoluteFill>
      <AbsoluteFill style={{ transform: `scale(${sc}) translateX(${x}%)` }}><Img src={staticFile(s.file)} style={{ ...fill, objectFit: 'contain' }} /></AbsoluteFill>
      {s.chip && <Chip text={s.chip} e={e} />}
    </AbsoluteFill>
  );
};
const Video = ({ s }) => {
  const e = eraOf(s.scene);
  return (<AbsoluteFill style={{ backgroundColor: '#000' }}>
    <OffthreadVideo src={staticFile(s.file)} startFrom={s.handleF || 0} muted style={fill} />
    {s.chip && <Chip text={s.chip} e={e} />}
  </AbsoluteFill>);
};

// ---------- entry template (R3) ----------
const Number_ = ({ s }) => {
  const f = useCurrentFrame(); const E = ERA[s.era]; const p = prog(f, 0, 15, expo); const drift = prog(f, 0, s.durF, sine);
  return (
    <AbsoluteFill style={{ background: E.bg, justifyContent: 'center', alignItems: 'center' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 540 - 2, height: 4, background: E.acc, opacity: 0.25, transform: `scaleX(${prog(f, 0, 20, expo)})` }} />
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 30, transform: `translateX(${(1 - p) * 260 - drift * 30}px)`, opacity: p }}>
        <div style={{ fontFamily: mono, fontSize: 40, letterSpacing: 10, color: E.mute }}>NO.</div>
        <div style={{ fontFamily: E.num, fontWeight: 700, fontSize: 380, lineHeight: 1, color: E.ink }}>{s.n}</div>
        <div style={{ fontFamily: mono, fontSize: 40, letterSpacing: 6, color: E.acc }}>/ 50</div>
      </div>
    </AbsoluteFill>
  );
};
const Panel = ({ src, label, w, h, d, e, priv, delay, children }) => {
  const f = useCurrentFrame(); const p = prog(f, delay, delay + 16, expo); const k = prog(f, 0, d, sine);
  return (
    <div style={{ width: w, height: h, position: 'relative', overflow: 'hidden', background: '#222', opacity: p, transform: `translateY(${(1 - p) * 40}px)` }}>
      {src && <Img src={staticFile(src)} style={{ ...fill, objectPosition: '50% 25%', transform: `scale(${1 + 0.05 * k})` }} />}
      {children}
      <div style={{ position: 'absolute', left: 18, top: 16, fontFamily: mono, fontWeight: 600, fontSize: 26, letterSpacing: 6, color: '#fff', background: 'rgba(0,0,0,0.55)', padding: '4px 14px', borderLeft: `5px solid ${ERA[e].acc}` }}>{label}</div>
      {priv && <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '22px 24px', background: 'rgba(12,12,12,0.78)', fontFamily: sans, fontWeight: 600, fontSize: 34, color: '#fff' }}>NOW: living privately</div>}
    </div>
  );
};
const IdCard = ({ s }) => {
  const f = useCurrentFrame(); const E = ERA[s.era]; const d = s.durF;
  const tn = prog(f, 10, 28, p3); const tb = prog(f, 16, 34, p3);
  const a0 = Math.max(8, s.ageF - 24); const ap = prog(f, a0, s.ageF, sine);
  const nums = (s.age.match(/\d+/g) || []).map(Number); const target = nums[0] || s.age_n;
  const ageTxt = ap >= 1 ? s.age : String(Math.round(target * ap));
  const div = prog(f, 4, 22, expo);
  return (
    <AbsoluteFill style={{ background: E.bg }}>
      <div style={{ position: 'absolute', left: 150, top: 80, display: 'flex', gap: 40 }}>
        <Panel src={s.then} label="THEN" w={790} h={520} d={d} e={s.era} delay={0}>
          {!s.then && <AbsoluteFill style={{ background: '#2a2a2a', justifyContent: 'center', alignItems: 'center', fontFamily: sans, fontWeight: 700, fontSize: 44, color: '#fff' }}>{s.name}</AbsoluteFill>}
        </Panel>
        <div style={{ width: 4, height: 520 * div, background: E.acc }} />
        <Panel src={s.now} label="NOW" w={790} h={520} d={d} e={s.era} delay={6} priv={s.priv}>
          {!s.now && !s.priv && <AbsoluteFill style={{ background: E.ink, justifyContent: 'center', alignItems: 'center', fontFamily: sans, fontSize: 40, color: E.bg }}>Now: author & actress</AbsoluteFill>}
        </Panel>
      </div>
      <div style={{ position: 'absolute', left: 150, top: 640 }}>
        <Mask y={(1 - tn) * 100}><div style={{ fontFamily: E.num, fontWeight: 700, fontSize: 96, lineHeight: 1.05, color: E.ink }}>{s.name}</div></Mask>
        <div style={{ height: 4, width: 520 * tn, background: E.acc, margin: '10px 0 18px' }} />
        <div style={{ display: 'flex', gap: 70, opacity: tb, transform: `translateY(${(1 - tb) * 20}px)` }}>
          <div><div style={{ fontFamily: mono, fontSize: 26, letterSpacing: 6, color: E.mute }}>BORN</div>
            <div style={{ fontFamily: sans, fontWeight: 600, fontSize: 50, color: E.ink }}>{s.born}</div></div>
          <div><div style={{ fontFamily: mono, fontSize: 26, letterSpacing: 6, color: E.mute }}>AGE NOW</div>
            <div style={{ fontFamily: sans, fontWeight: 700, fontSize: 64, lineHeight: 1, color: E.acc, fontVariantNumeric: 'tabular-nums' }}>{ageTxt}</div></div>
        </div>
      </div>
      {s.loc && <div style={{ position: 'absolute', right: 150, top: 664, display: 'flex', alignItems: 'center', gap: 12, opacity: prog(f, 22, 36, p3), fontFamily: sans, fontSize: 32, color: E.ink }}>
        <svg width="26" height="34" viewBox="0 0 26 34"><path d="M13 1C6.4 1 1 6.2 1 12.8 1 22 13 33 13 33s12-11 12-20.2C25 6.2 19.6 1 13 1z" fill={E.acc} /><circle cx="13" cy="12.5" r="4.5" fill={E.bg} /></svg>{s.loc}</div>}
      {s.chip && <div style={{ position: 'absolute', right: 150, top: 730, opacity: prog(f, 30, 44, p3), fontFamily: mono, fontWeight: 600, fontSize: 26, letterSpacing: 3, color: '#fff', background: E.acc, padding: '8px 18px', borderRadius: 30 }}>
        <svg width="22" height="22" viewBox="0 0 22 22" style={{ marginRight: 10, verticalAlign: -3 }}><rect x="3" y="10" width="16" height="10" rx="2" fill="#fff" /><rect x="10" y="4" width="2" height="6" fill="#fff" /><circle cx="11" cy="3" r="2" fill="#fff" /></svg>{s.chip.toUpperCase()}</div>}
    </AbsoluteFill>
  );
};
const Priv = ({ s }) => {
  const f = useCurrentFrame(); const p = prog(f, 0, 16, p3); const k = prog(f, 0, s.durF, sine);
  return (<AbsoluteFill style={{ background: '#111' }}>
    {s.photo && <AbsoluteFill style={{ opacity: 0.55, transform: `scale(${1 + 0.04 * k})` }}><Img src={staticFile(s.photo)} style={{ ...fill, objectFit: 'contain' }} /></AbsoluteFill>}
    <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
      <Mask y={(1 - p) * 100}><div style={{ fontFamily: sans, fontWeight: 700, fontSize: 92, color: '#fff' }}>NOW: living privately</div></Mask>
      <div style={{ fontFamily: mono, fontSize: 28, letterSpacing: 6, color: '#ddd', opacity: p, marginTop: 16 }}>{s.name.toUpperCase()}{s.photo ? ' · WORKING-YEARS PHOTO' : ''}</div>
    </AbsoluteFill>
  </AbsoluteFill>);
};

// ---------- cards ----------
const EraCard = ({ s }) => {
  const f = useCurrentFrame(); const E = ERA[s.era]; const d = s.durF; const a = env(f, d, 16, 10);
  const dot = 0.08 + 0.84 * ((s.era - 1) / 3); const pos = interpolate(prog(f, 8, 40, sine), [0, 1], [Math.max(0.08, dot - 0.28), dot]);
  const leak = interpolate(f, [0, 10, 40], [0, 0.45, 0], clamp);
  return (<AbsoluteFill style={{ background: E.bg, justifyContent: 'center', alignItems: 'center' }}>
    <div style={{ opacity: a, textAlign: 'center', transform: `translateY(${(1 - prog(f, 0, 18, expo)) * 30}px)` }}>
      <div style={{ fontFamily: sans, fontWeight: 700, fontSize: 92, letterSpacing: 4, color: E.ink }}>{s.title}</div>
      <div style={{ fontFamily: mono, fontSize: 32, letterSpacing: 8, color: E.mute, marginTop: 12 }}>{s.sub.toUpperCase()}</div>
      <div style={{ position: 'relative', width: 1100, height: 60, margin: '60px auto 0' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 28, height: 3, background: E.ink, opacity: 0.3, transformOrigin: 'left', transform: `scaleX(${prog(f, 0, 24, sine)})` }} />
        <div style={{ position: 'absolute', left: `${pos * 100}%`, top: 18, width: 24, height: 24, marginLeft: -12, borderRadius: 12, background: E.acc }} />
        <div style={{ position: 'absolute', left: 0, top: 40, fontFamily: mono, fontSize: 24, color: E.mute }}>1952</div>
        <div style={{ position: 'absolute', right: 0, top: 40, fontFamily: mono, fontSize: 24, color: E.mute }}>1996</div>
      </div>
    </div>
    <AbsoluteFill style={{ opacity: leak, background: 'radial-gradient(ellipse at 18% 28%, rgba(255,186,110,0.95) 0%, rgba(255,140,60,0.35) 30%, rgba(0,0,0,0) 65%)' }} />
  </AbsoluteFill>);
};
const VideoTitle = ({ s }) => {
  const f = useCurrentFrame(); const a = env(f, s.durF, 14, 12);
  return (<AbsoluteFill style={{ background: '#14110e', justifyContent: 'center', alignItems: 'center' }}>
    <div style={{ opacity: a, textAlign: 'center', maxWidth: 1500, transform: `scale(${1 + 0.02 * prog(f, 0, s.durF, sine)})` }}>
      <div style={{ fontFamily: mono, fontSize: 28, letterSpacing: 10, color: '#E8A840' }}>SENPAI PRESENTS</div>
      <div style={{ fontFamily: serif, fontWeight: 700, fontSize: 76, lineHeight: 1.12, color: '#f2ede4', marginTop: 20 }}>50 Most Loved Adult Actresses<br />Then vs Now</div>
      <div style={{ fontFamily: sans, fontSize: 36, color: '#cfc6b8', marginTop: 16 }}>Birthdays and Ages You Didn't Know</div>
    </div>
  </AbsoluteFill>);
};
const BigText = ({ s, text, sub, color = '#fff', bg = '#0b0a09', push }) => {
  const f = useCurrentFrame(); const p = prog(f, 0, 14, p3); const k = prog(f, 0, s.durF, sine);
  return (<AbsoluteFill style={{ background: push ? `radial-gradient(ellipse at 50% 50%, ${push} 0%, ${bg} ${40 + 30 * k}%)` : bg, justifyContent: 'center', alignItems: 'center' }}>
    <Mask y={(1 - p) * 100}><div style={{ fontFamily: sans, fontWeight: 800, fontSize: 104, letterSpacing: 2, color, textAlign: 'center', maxWidth: 1600, transform: `translateX(${(k - 0.5) * 20}px)` }}>{text}</div></Mask>
    {sub && <div style={{ fontFamily: mono, fontSize: 30, letterSpacing: 6, color: '#cfc6b8', marginTop: 18, opacity: prog(f, 8, 22, p3) }}>{sub}</div>}
  </AbsoluteFill>);
};
const LOOPT = { loop1: 'PASSED THE BAR EXAM', loop2: 'RAN FOR GOVERNOR', loop3: 'THE YOUNGEST IS ONLY 30' };
const Passed = ({ s }) => {
  const f = useCurrentFrame(); const flip = prog(f, 6, 30, elastic); const flare = interpolate(f, [18, 28, 60], [0, 0.7, 0], clamp);
  return (<AbsoluteFill style={{ background: '#0b0a09', justifyContent: 'center', alignItems: 'center' }}>
    <div style={{ transform: `perspective(1600px) rotateX(${(1 - flip) * 90}deg)`, textAlign: 'center' }}>
      <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 130, color: '#E8A840' }}>PASSED ✓</div>
      <div style={{ fontFamily: mono, fontSize: 36, letterSpacing: 8, color: '#f2ede4', marginTop: 10 }}>TEXAS BAR · 2026</div>
    </div>
    <AbsoluteFill style={{ opacity: flare, background: `radial-gradient(circle at ${30 + 30 * prog(f, 18, 60)}% 40%, rgba(255,222,160,0.9) 0%, rgba(255,170,80,0.3) 7%, rgba(0,0,0,0) 24%)` }} />
  </AbsoluteFill>);
};
const AsiaCards = ({ s }) => {
  const f = useCurrentFrame(); const n = 4; const seg = s.durF / n; const i = Math.min(n - 1, Math.floor(f / seg)); const lf = f - i * seg;
  const p = prog(lf, 0, 10, p3); const out = 1 - prog(lf, seg - 6, seg, Easing.in(Easing.quad));
  const C = [
    { t: 'First try: missed by 2 points', sub: 'Texas bar exam' },
    { t: 'Passed on the second try', sub: 'February 2026 exam · results in April' },
    { t: '“Asia Esquire, y’all!”', sub: 'Source: Asia Carrera, Facebook', q: true },
    { t: "She's said she doesn't plan to practice.\nShe did it to prove she could.", sub: 'Source: TMZ / Above the Law', small: true },
  ][i];
  return (<AbsoluteFill style={{ background: '#0b0a09', justifyContent: 'center', alignItems: 'center' }}>
    <div style={{ opacity: Math.min(p, i === n - 1 ? 1 : out), textAlign: 'center', whiteSpace: 'pre-line' }}>
      <Mask y={(1 - p) * 100}><div style={{ fontFamily: C.q ? serif : sans, fontWeight: 700, fontSize: C.small ? 66 : 96, color: C.q ? '#E8A840' : '#f2ede4', maxWidth: 1600 }}>{C.t}</div></Mask>
      <div style={{ fontFamily: mono, fontSize: 28, letterSpacing: 4, color: '#a59c8f', marginTop: 18 }}>{C.sub}</div>
    </div>
  </AbsoluteFill>);
};
const Ballot = ({ s }) => {
  const f = useCurrentFrame(); const p = prog(f, 6, 46, elastic); const n = Math.round(135 * prog(f, 4, 40, sine));
  return (<AbsoluteFill style={{ background: '#f1f2ee', justifyContent: 'center', alignItems: 'center' }}>
    <div style={{ width: 1100, padding: 50, background: '#fff', border: '3px solid #18201f', boxShadow: '0 20px 50px rgba(0,0,0,0.15)' }}>
      <div style={{ fontFamily: mono, fontSize: 26, letterSpacing: 4, color: '#6f7a78' }}>STATEWIDE SPECIAL ELECTION · OCTOBER 7, 2003 (RECREATED)</div>
      <div style={{ fontFamily: sans, fontWeight: 700, fontSize: 44, color: '#18201f', marginTop: 10 }}>Candidates to succeed Gray Davis as Governor</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 20, marginTop: 40 }}>
        <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 150, color: '#1f9e9a', transform: `scale(${0.6 + 0.4 * p})`, transformOrigin: 'left bottom' }}>10th</div>
        <div style={{ fontFamily: sans, fontWeight: 600, fontSize: 56, color: '#18201f' }}>of {n} candidates</div>
      </div>
      <div style={{ fontFamily: sans, fontSize: 30, color: '#6f7a78', marginTop: 10 }}>Mary Carey · Independent</div>
    </div>
  </AbsoluteFill>);
};
const Phone = ({ s }) => {
  const f = useCurrentFrame(); const p = prog(f, 0, 18, expo); const k = prog(f, 0, s.durF, sine);
  return (<AbsoluteFill style={{ background: '#faf7fb', justifyContent: 'center', alignItems: 'center' }}>
    <div style={{ width: 400, height: 800, borderRadius: 60, background: '#1f1724', padding: 18, transform: `translateY(${(1 - p) * 200 - k * 20}px)` }}>
      <div style={{ width: '100%', height: '100%', borderRadius: 44, background: 'linear-gradient(160deg,#b04fd6,#5b2a86)', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
        <div style={{ width: 120, height: 120, borderRadius: 30, background: '#fff', opacity: 0.92 }} />
        <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 72, color: '#fff', marginTop: 30 }}>Clona</div>
        <div style={{ fontFamily: sans, fontSize: 28, color: '#f3e6fa', marginTop: 8 }}>AI companion app</div>
      </div>
    </div>
  </AbsoluteFill>);
};
const KText = ({ s }) => (s.title ? <BigText s={s} text={s.title} sub={s.sub} bg={ERA[eraOf(s.scene)].ink} /> : <AbsoluteFill style={{ background: ERA[eraOf(s.scene)].bg }} />);
const Stat50 = ({ s }) => {
  const f = useCurrentFrame(); const a = Math.round(50 * prog(f, 2, 26, sine)); const b = Math.round(50 * prog(f, 18, 44, sine));
  return (<AbsoluteFill style={{ background: '#0b0a09', justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 120 }}>
    {[[a, 'WOMEN'], [b, 'BIRTHDAYS']].map(([v, l], i) => (<div key={i} style={{ textAlign: 'center' }}>
      <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 220, color: i ? '#E8A840' : '#f2ede4', fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{v}</div>
      <div style={{ fontFamily: mono, fontSize: 36, letterSpacing: 10, color: '#a59c8f' }}>{l}</div></div>))}
  </AbsoluteFill>);
};
const STACK = ['a Bollywood star', 'a sports radio host', 'a winemaker', 'a published novelist', 'a PhD', 'and a painter'];
const Stack = ({ s }) => {
  const f = useCurrentFrame(); const step = Math.max(6, Math.floor(s.durF / (STACK.length + 0.5)));
  return (<AbsoluteFill style={{ background: '#0b0a09', justifyContent: 'center', paddingLeft: 260 }}>
    {STACK.map((w, i) => { const p = prog(f, i * step, i * step + 12, backOut); return (
      <div key={i} style={{ fontFamily: sans, fontWeight: 800, fontSize: 84, lineHeight: 1.12, color: i % 2 ? '#E8A840' : '#f2ede4', opacity: Math.min(1, p * 1.5), transform: `translateX(${(1 - p) * -120}px)` }}>{w}</div>); })}
  </AbsoluteFill>);
};
const Montage = ({ s }) => {
  const f = useCurrentFrame(); const clips = s.clips || []; if (!clips.length) return <AbsoluteFill style={{ background: '#000' }} />;
  const seg = Math.max(30, Math.floor(s.durF / clips.length)); const i = Math.min(clips.length - 1, Math.floor(f / seg));
  return (<AbsoluteFill style={{ background: '#000' }}>
    {clips.map((c, k) => (<Sequence key={k} from={k * seg} durationInFrames={k === clips.length - 1 ? s.durF - k * seg : seg} premountFor={15}>
      <OffthreadVideo src={staticFile(c.file)} startFrom={c.handleF} muted style={fill} /></Sequence>))}
  </AbsoluteFill>);
};
const Tiles = ({ s, files, labels, cols }) => {
  const f = useCurrentFrame(); const rows = Math.ceil(files.length / cols); const w = 1760 / cols, h = 960 / rows; const step = Math.max(2, Math.floor((s.durF * 0.75) / files.length));
  return (<AbsoluteFill style={{ background: '#14110e' }}>
    {files.map((src, i) => { const p = prog(f, i * step, i * step + 10, p3); return (
      <div key={i} style={{ position: 'absolute', left: 80 + (i % cols) * w, top: 60 + Math.floor(i / cols) * h, width: w - 10, height: h - 10, overflow: 'hidden', opacity: p, transform: `scale(${0.92 + 0.08 * p})`, background: '#222' }}>
        {src ? <Img src={staticFile(src)} style={{ ...fill, objectPosition: '50% 25%' }} /> : <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', fontFamily: sans, fontSize: 15, color: '#ccc', textAlign: 'center' }}>living privately</AbsoluteFill>}
        {labels && <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '8px 14px', background: 'rgba(0,0,0,0.6)', fontFamily: sans, fontWeight: 700, fontSize: 34, color: '#fff' }}>{labels[i]}</div>}
      </div>); })}
  </AbsoluteFill>);
};
const Center = ({ s, top, big, sub, bg = '#14110e', ink = '#f2ede4', acc = '#E8A840' }) => {
  const f = useCurrentFrame(); const p = prog(f, 0, 16, p3); const k = prog(f, 0, s.durF, sine);
  return (<AbsoluteFill style={{ background: bg, justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
    {top && <div style={{ fontFamily: mono, fontSize: 30, letterSpacing: 10, color: acc, opacity: p }}>{top}</div>}
    <Mask y={(1 - p) * 100}><div style={{ fontFamily: sans, fontWeight: 800, fontSize: 120, color: ink, maxWidth: 1600, transform: `scale(${1 + 0.02 * k})` }}>{big}</div></Mask>
    {sub && <div style={{ fontFamily: sans, fontSize: 40, color: '#cfc6b8', marginTop: 14, opacity: prog(f, 10, 26, p3) }}>{sub}</div>}
  </AbsoluteFill>);
};
const Gfx = ({ s }) => {
  switch (s.g) {
    case 'number': return <Number_ s={s} />;
    case 'idcard': return <IdCard s={s} />;
    case 'era': return <EraCard s={s} />;
    case 'video_title': return <VideoTitle s={s} />;
    case 'priv': return <Priv s={s} />;
    case 'loop1': case 'loop2': return <BigText s={s} text={LOOPT[s.g]} sub={s.scene === 1 ? null : 'REMEMBER?'} />;
    case 'loop3': return <BigText s={s} text={LOOPT.loop3} push={s.scene === 1 ? '#5b2a86' : null} sub={s.scene === 1 ? null : 'NUMBER 50'} />;
    case 'passed': return <Passed s={s} />;
    case 'asia': return <AsiaCards s={s} />;
    case 'ballot': return <Ballot s={s} />;
    case 'vicparl': return <BigText s={s} text={'Also in 2010: ran for the Victorian state parliament'} sub={'Source: IMDb / Beat'} bg={'#18201f'} />;
    case 'phone': return <Phone s={s} />;
    case 'ktext': return <KText s={s} />;
    case 'stat50': return <Stat50 s={s} />;
    case 'stack': return <Stack s={s} />;
    case 'montage1': case 'montage2': case 'montage3': case 'montage4': return <Montage s={s} />;
    case 'timeline': return <EraCard s={{ ...s, era: 1, title: 'OLDEST → YOUNGEST', sub: 'four eras · 1952 to 1996' }} />;
    case 'senpai': return <Center s={s} top="I'M AMUSE" big="SENPAI" />;
    case 'range': return <Center s={s} top="FIFTY WOMEN" big="74 → 30" sub="years old today" />;
    case 'grid': return <Tiles s={s} files={s.files} labels={s.labels} cols={3} />;
    case 'grid50': return <Tiles s={s} files={s.files} cols={10} />;
    case 'comment': return <Center s={s} top="TELL ME IN THE COMMENTS" big="Which second act surprised you the most?" />;
    case 'senpai_end': return <Center s={s} top="THANKS FOR WATCHING" big="SENPAI" sub="See you in the next one." />;
    default: return <AbsoluteFill style={{ background: '#000' }} />;
  }
};
const Body = ({ s }) => {
  if (s.kind === 'black') return <AbsoluteFill style={{ background: '#000' }} />;
  if (s.kind === 'photo') return <Photo s={s} />;
  if (s.kind === 'video') return <Video s={s} />;
  return <Gfx s={s} />;
};
// transitions into each NUMBER beat (alternate: soft push / masked wipe / cross-dissolve / match-cut on the numeral)
const Enter = ({ kind, children }) => {
  const f = useCurrentFrame();
  if (kind === 'push') { const p = prog(f, 0, 14, expo); return <AbsoluteFill style={{ transform: `translateX(${(1 - p) * 100}%)` }}>{children}</AbsoluteFill>; }
  if (kind === 'wipe') { const p = prog(f, 0, 14, p3); return <AbsoluteFill style={{ clipPath: `inset(0 ${(1 - p) * 100}% 0 0)` }}>{children}</AbsoluteFill>; }
  if (kind === 'dissolve') return <AbsoluteFill style={{ opacity: prog(f, 0, 12, sine) }}>{children}</AbsoluteFill>;
  return children;
};

// ---------- overlays ----------
const shadow = '0 2px 16px rgba(0,0,0,0.85)';
const useOv = (d) => { const f = useCurrentFrame(); return { y: interpolate(f, [0, 12], [110, 0], { ...clamp, easing: p3 }) + interpolate(f, [d - 9, d], [0, -110], { ...clamp, easing: Easing.in(Easing.quad) }), f }; };
const Badge = ({ o }) => { const f = useCurrentFrame(); const p = prog(f, 0, 14, backOut); const out = 1 - prog(f, o.durF - 8, o.durF, Easing.in(Easing.quad)); const e = eraOf(o.scene || 0);
  return <div style={{ position: 'absolute', right: 90, bottom: 110, opacity: out, transform: `scale(${p})`, transformOrigin: 'right bottom', fontFamily: sans, fontWeight: 800, fontSize: 46, color: '#fff', background: ERA[e || 0].acc, padding: '16px 30px', borderRadius: 50, boxShadow: '0 8px 24px rgba(0,0,0,0.35)' }}>{o.text}</div>; };
const FactChip = ({ o }) => { const st = useOv(o.durF); return <div style={{ position: 'absolute', left: 80, top: 150 }}><Mask y={st.y}><div style={{ fontFamily: sans, fontWeight: 700, fontSize: 40, color: '#fff', background: 'rgba(10,10,10,0.62)', padding: '10px 22px' }}>{o.text}</div></Mask></div>; };
const NameL = ({ o }) => { const st = useOv(o.durF); return (<div style={{ position: 'absolute', left: 90, bottom: 110 }}>
  <Mask y={st.y}><div style={{ fontFamily: sans, fontWeight: 700, fontSize: 54, color: '#fff', textShadow: shadow }}>{o.text}</div></Mask>
  <Mask y={st.y}><div style={{ fontFamily: sans, fontSize: 28, color: '#eee', textShadow: shadow }}>{o.role}</div></Mask></div>); };
const Src = ({ o }) => { const st = useOv(o.durF); return <div style={{ position: 'absolute', left: 90, bottom: 40 }}><Mask y={st.y}><div style={{ fontFamily: sans, fontSize: 22, color: '#fff', opacity: 0.9, textShadow: shadow, background: 'rgba(0,0,0,0.35)', padding: '2px 10px' }}>{o.text.startsWith('Born') ? o.text : `Source: ${o.text}`}</div></Mask></div>; };
const Hook = ({ o }) => { const st = useOv(o.durF); return <div style={{ position: 'absolute', left: 0, right: 0, bottom: 56, display: 'flex', justifyContent: 'center' }}><Mask y={st.y}><div style={{ fontFamily: sans, fontWeight: 600, fontSize: 36, color: '#fff', textShadow: shadow, background: 'rgba(0,0,0,0.35)', padding: '4px 16px' }}>{o.text}</div></Mask></div>; };
const Sub = ({ o }) => { const st = useOv(o.durF); return <div style={{ position: 'absolute', left: 0, right: 0, bottom: 170, display: 'flex', justifyContent: 'center' }}><Mask y={st.y}><div style={{ fontFamily: sans, fontWeight: 700, fontSize: 52, color: '#fff', background: 'rgba(0,0,0,0.6)', padding: '8px 26px', borderRadius: 8 }}>{o.text}</div></Mask></div>; };
const KTextOv = ({ o }) => { const st = useOv(o.durF); return <div style={{ position: 'absolute', left: 0, right: 0, bottom: 120, display: 'flex', justifyContent: 'center' }}><Mask y={st.y}><div style={{ fontFamily: sans, fontWeight: 600, fontSize: 44, color: '#fff', background: 'rgba(15,20,20,0.78)', padding: '12px 30px', borderLeft: '6px solid #1f9e9a' }}>{o.text}</div></Mask></div>; };
const Overlay = ({ o }) => { switch (o.kind) {
  case 'badge': return <Badge o={o} />; case 'chip': return <FactChip o={o} />; case 'name': return <NameL o={o} />; case 'src': return <Src o={o} />;
  case 'hook': return <Hook o={o} />; case 'sub': return <Sub o={o} />; case 'ktext': return <KTextOv o={o} />; default: return null; } };
const Progress = ({ progress, totalF }) => {
  const f = useCurrentFrame(); let n = 0; for (const p of progress) if (f >= p.startF) n = p.n;
  if (!n || f < progress[0].startF) return null;
  return (<div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 8, background: 'rgba(0,0,0,0.25)' }}>
    <div style={{ height: 8, width: `${(f / totalF) * 100}%`, background: '#E8A840' }} />
    <div style={{ position: 'absolute', right: 20, top: 14, fontFamily: mono, fontWeight: 600, fontSize: 22, color: '#fff', textShadow: shadow }}>{n} / 50</div>
  </div>);
};
const keyVol = (keys, t) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [t0, v0] = keys[i - 1]; const [t1, v1] = keys[i]; const u = Math.min(1, Math.max(0, (t - t0) / Math.max(1e-6, t1 - t0))); return v0 + (v1 - v0) * (u * u * (3 - 2 * u)); }
  return keys[keys.length - 1][1];
};

export const AdultActresses = ({ slots = [], overlays = [], voice = [], music = [], sfx = [], progress = [], totalF = 1 }) => (
  <AbsoluteFill style={{ backgroundColor: '#000' }}>
    {slots.map((s) => (
      <Sequence key={s.id} from={s.startF} durationInFrames={s.durF} premountFor={30} name={`${s.id} ${s.kind} ${s.g || ''} sc${s.scene}`}>
        <Enter kind={s.trans}><Body s={s} /></Enter>
      </Sequence>
    ))}
    {overlays.map((o, i) => (<Sequence key={'o' + i} from={o.startF} durationInFrames={o.durF} premountFor={15} name={`${o.kind}: ${o.text || ''}`}><Overlay o={o} /></Sequence>))}
    <Progress progress={progress} totalF={totalF} />
    {voice.map((v, i) => (<Sequence key={'v' + i} from={v.startF} durationInFrames={v.durF} name={`VO ${v.file}`}><Audio src={staticFile(v.file)} startFrom={v.fromF} volume={1} /></Sequence>))}
    {music.map((m, i) => (<Sequence key={'m' + i} from={m.startF} durationInFrames={m.durF} name={`music ${m.name}`}>
      <Audio src={staticFile(m.file)} loop startFrom={m.fromF || 0} volume={(f) => { let fin = Math.max(0, Math.min(1, f / Math.max(1, m.fadeInF))); let fout = Math.max(0, Math.min(1, (m.durF - f) / Math.max(1, m.fadeOutF)));
        if (m.xfIn) fin = Math.sin(fin * Math.PI / 2); if (m.xfOut) fout = Math.sin(fout * Math.PI / 2);   // equal-power loop splice
        return Math.min(1, keyVol(m.keys, (m.startF + f) / 30)) * Math.min(fin, fout); }} /></Sequence>))}
    {sfx.map((x, i) => (<Sequence key={'x' + i} from={x.startF} durationInFrames={Math.max(1, x.durF)} name={`sfx ${x.name}`}>
      <Audio src={staticFile(x.file)} loop={!!x.loop} playbackRate={x.rate || 1} volume={(f) => (x.fadeF ? x.vol * Math.max(0, Math.min(1, f / x.fadeF, (x.durF - f) / x.fadeF)) : x.vol)} /></Sequence>))}
  </AbsoluteFill>
);
