import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont as loadSerif } from '@remotion/google-fonts/PlayfairDisplay';
import { loadFont as loadSans } from '@remotion/google-fonts/Inter';
import { loadFont as loadMono } from '@remotion/google-fonts/IBMPlexMono';
import { useGsap } from '../lib/useGsap.js';

// Type system: Inter (clean sans: titles, labels), Playfair Display (quotes), IBM Plex Mono (case-file labels).
export const { fontFamily: serif } = loadSerif('normal', { weights: ['400', '600', '700'], subsets: ['latin'] });
export const { fontFamily: sans } = loadSans('normal', { weights: ['400', '500', '600', '700'], subsets: ['latin'] });
export const { fontFamily: mono } = loadMono('normal', { weights: ['400', '500', '600'], subsets: ['latin'] });
export const C = {
  bg: '#0d0c0b', cold: '#0a0f15', ink: '#f2ede4', paper: '#ECE6D8', paperInk: '#1e1c19', manila: '#D2B47A', manilaDark: '#B8975C',
  amber: '#E8A840', gold: '#C9A052', char: '#3A3835', mute: '#8f897f', line: 'rgba(242,237,228,0.18)', blue: '#8FB4D6',
};
export const sine = Easing.inOut(Easing.sin);
export const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
export const useT = () => { const f = useCurrentFrame(); const { fps } = useVideoConfig(); return { f, t: f / fps, fps }; };
export const prog = (f, a, b, ease = sine) => interpolate(f, [a, Math.max(a + 1, b)], [0, 1], { ...clamp, easing: ease });
export const p3 = Easing.out(Easing.cubic);
export const expo = Easing.out(Easing.exp);
export const backOut = Easing.out(Easing.back(1.7));
// current state of a stateful graphic: states = [[relFrame, kind], ...]
export const useState2 = (s) => {
  const f = useCurrentFrame();
  const st = (s.states && s.states.length ? s.states : [[0, s.kind]]);
  let i = 0; st.forEach((x, k) => { if (f >= x[0]) i = k; });
  const arg = (k) => (k.includes('=') ? k.split('=').slice(1).join('=') : '');
  return { i, f, local: f - st[i][0], arg: arg(st[i][1]), args: st.map((x) => arg(x[1])), at: st.map((x) => x[0]) };
};
// word-by-word masked reveal (yPercent 100 -> 0, power3.out, stagger), exits power2.in
export const Words = ({ text, size = 84, family = sans, color = C.ink, accent = C.amber, durF, timesF, stagger = 0.07, enter = 0.12, weight = 600, maxWidth = 1500, align = 'center', exit = true, lineGap = 1.14 }) => {
  const { fps } = useVideoConfig(); const frame = useCurrentFrame(); const total = durF / fps;
  const lines = text.split('|');
  const toks = []; lines.forEach((ln, li) => ln.split(/\s+/).filter(Boolean).forEach((w) => toks.push({ w, li })));
  // *word* = amber accent (may span several words)
  let on = false; toks.forEach((x) => { const st = x.w.startsWith('*'); const en = x.w.endsWith('*'); if (st) on = true; x.acc = on; x.w = x.w.replace(/\*/g, ''); if (en) on = false; });
  const st = useGsap((tl, s) => {
    toks.forEach((x, i) => {
      s['w' + i] = { y: 110 };
      const t0 = timesF && timesF[i] != null ? Math.max(0, timesF[i]) / fps : enter + i * stagger;
      tl.fromTo(s['w' + i], { y: 110 }, { y: 0, duration: 0.65, ease: 'power3.out' }, t0);
    });
    if (exit) toks.forEach((x, i) => tl.to(s['w' + i], { y: -110, duration: 0.34, ease: 'power2.in' }, Math.max(0.9, total - 0.4) + i * 0.01));
  }, frame / fps, [text, total, (timesF || []).join(',')]);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: align === 'center' ? 'center' : 'flex-start', maxWidth }}>
      {lines.map((ln, li) => (
        <div key={li} style={{ display: 'flex', flexWrap: 'wrap', justifyContent: align === 'center' ? 'center' : 'flex-start', columnGap: size * 0.26, fontFamily: family, fontSize: size, fontWeight: weight, lineHeight: lineGap, color }}>
          {toks.map((x, i) => (x.li !== li ? null : (
            <span key={i} style={{ display: 'inline-block', overflow: 'hidden', paddingBottom: size * 0.18, marginBottom: -size * 0.18 }}>
              <span style={{ display: 'inline-block', transform: `translateY(${st['w' + i].y}%)`, color: x.acc ? accent : color }}>{x.w}</span>
            </span>
          )))}
        </div>
      ))}
    </div>
  );
};
// match words of a phrase to spoken words (in order) -> entry frames (2f early)
const nrm = (w) => w.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
export const syncTimes = (text, spoken) => {
  const toks = text.replace(/\|/g, ' ').split(/\s+/).filter(Boolean); const out = []; let j = 0;
  toks.forEach((w) => {
    const k = (spoken || []).findIndex((x, i) => i >= j && nrm(x.w) === nrm(w));
    if (k >= 0) { out.push(spoken[k].f - 2); j = k + 1; } else out.push(out.length ? out[out.length - 1] + 3 : 4);
  });
  return out;
};
// enter/exit envelope for a block (power3.out in, power2.in out)
export const useEnv = (durF, inF = 14, outF = 10) => {
  const f = useCurrentFrame();
  const a = interpolate(f, [0, inF], [0, 1], { ...clamp, easing: p3 });
  const b = interpolate(f, [durF - outF, durF], [1, 0], { ...clamp, easing: Easing.in(Easing.quad) });
  return Math.min(a, b);
};
export const Photo = ({ src, style = {}, cover = true }) => <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: cover ? 'cover' : 'contain', objectPosition: '50% 22%', display: 'block', ...style }} />;
// paper texture background (soft fibre + vignette)
export const Paper = ({ children, style = {} }) => (
  <div style={{ position: 'relative', background: `linear-gradient(180deg, #F1ECDF 0%, ${C.paper} 60%, #E2DBCB 100%)`, boxShadow: '0 30px 80px rgba(0,0,0,0.55), 0 2px 0 rgba(255,255,255,0.4) inset', color: C.paperInk, ...style }}>
    <div style={{ position: 'absolute', inset: 0, background: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.018) 0 1px, rgba(0,0,0,0) 1px 3px)', pointerEvents: 'none' }} />
    {children}
  </div>
);
// neutral ink stamp (charcoal / muted gold; never red), back.out land
export const STAMP_INK = { CONFIRMED: C.gold, REVERSED: C.gold, DENIED: C.char, 'NO COMMENT': C.char, 'NOT PROVEN': C.char };
export const Stamp = ({ text, size = 70, rot = -8, delayF = 0, light = false }) => {
  const f = useCurrentFrame(); const p = interpolate(f - delayF, [0, 9], [0, 1], { ...clamp, easing: backOut });
  const ink = STAMP_INK[text] || C.char; const col = light && ink === C.char ? '#d9d2c4' : ink;
  return (
    <div style={{ transform: `rotate(${rot}deg) scale(${2.2 - 1.2 * p})`, opacity: Math.min(1, p * 1.4), border: `${size * 0.09}px solid ${col}`, borderRadius: 10, padding: `${size * 0.12}px ${size * 0.35}px`,
      fontFamily: mono, fontWeight: 600, fontSize: size, letterSpacing: size * 0.08, color: col, mixBlendMode: light ? 'normal' : 'multiply', whiteSpace: 'nowrap' }}>{text}</div>
  );
};
// a star's file page: photo clipped top-left, name, year, EVIDENCE line
export const STARS = {
  grey: ['Jennifer Grey', '1987 → 2022', 'her own words'], montag: ['Heidi Montag', '2009', 'her own words'], hadid: ['Bella Hadid', '2022', 'her own words'],
  khloe: ['Khloé Kardashian', '2021', 'her own words'], fox: ['Megan Fox', '2024', 'her own words'], teigen: ['Chrissy Teigen', '2021', 'her own words'],
  cox: ['Courteney Cox', '2017', 'her own words'], griffith: ['Melanie Griffith', '2017', 'her own words'], davis: ['Kristin Davis', '2023', 'her own words'],
  ariana: ['Ariana Grande', '2023', 'her own words'], cowell: ['Simon Cowell', '2022', 'his own words'], kylie: ['Kylie Jenner', '2015 → 2018', 'her own words'],
  linda: ['Linda Evangelista', '2015 → 2022', 'lawsuit'], zell: ['Renée Zellweger', '2014', 'photos only'], moriarty: ['Erin Moriarty', '2024', 'photos only'],
  efron: ['Zac Efron', '2021', 'photos only'], madonna: ['Madonna', '2023', 'photos only'], kidman: ['Nicole Kidman', '2007 → 2011', 'her own words'],
  ryan: ['Meg Ryan', '1989 → 2025', 'photos only'], jl: ['Jennifer Lawrence', '2013 → 2026', 'her own words + photos'],
};
export const FilePage = ({ star, photo, claim, w = 1100, h = 700, extra, compact = false }) => {
  const [name, year, ev] = STARS[star] || [star, '', ''];
  const fs = compact ? 0.55 : 1;
  return (
    <Paper style={{ width: w, height: h, borderRadius: 6 }}>
      <div style={{ position: 'absolute', left: 50 * fs, top: 50 * fs, width: 300 * fs, height: 380 * fs, background: '#fff', padding: 10 * fs, boxShadow: '0 8px 20px rgba(0,0,0,0.25)', transform: 'rotate(-2deg)' }}>
        {photo && <Photo src={photo} />}
        <div style={{ position: 'absolute', top: -18 * fs, left: 120 * fs, width: 70 * fs, height: 34 * fs, background: 'linear-gradient(#c9c4b8,#a9a397)', borderRadius: 4, opacity: 0.9 }} />
      </div>
      <div style={{ position: 'absolute', left: 400 * fs, top: 64 * fs, right: 50 * fs, fontFamily: mono }}>
        <div style={{ fontSize: 22 * fs, letterSpacing: 4, color: '#6b655b' }}>SUBJECT</div>
        <div style={{ fontFamily: sans, fontWeight: 700, fontSize: 64 * fs, lineHeight: 1.05, marginTop: 6 }}>{name}</div>
        <div style={{ fontSize: 30 * fs, marginTop: 14 * fs, color: '#4a463f' }}>{year}</div>
        <div style={{ height: 2, background: '#bdb5a5', margin: `${26 * fs}px 0` }} />
        <div style={{ fontSize: 22 * fs, letterSpacing: 4, color: '#6b655b' }}>{claim ? 'CLAIM' : 'EVIDENCE'}</div>
        <div style={{ fontSize: 36 * fs, marginTop: 8, fontWeight: 500 }}>{claim || ev}</div>
        {claim && <div style={{ fontSize: 22 * fs, letterSpacing: 4, color: '#6b655b', marginTop: 22 * fs }}>EVIDENCE</div>}
        {claim && <div style={{ fontSize: 30 * fs, marginTop: 6, fontWeight: 500 }}>{ev}</div>}
        {extra}
      </div>
    </Paper>
  );
};
// manila folder (front view), optional tab label, optional lock
export const Folder = ({ n, label, w = 330, h = 240, lock = false, open = 0, children, dim = false }) => (
  <div style={{ position: 'relative', width: w, height: h, opacity: dim ? 0.45 : 1 }}>
    <div style={{ position: 'absolute', left: 18, top: -30, width: w * 0.42, height: 40, background: C.manilaDark, borderRadius: '8px 8px 0 0' }}>
      {n != null && <div style={{ fontFamily: mono, fontSize: 20, fontWeight: 600, color: C.paperInk, padding: '8px 14px' }}>FILE {n}</div>}
    </div>
    <div style={{ position: 'absolute', inset: 0, background: C.manilaDark, borderRadius: 8 }} />
    {children && <div style={{ position: 'absolute', left: 24, right: 24, top: 12 - 120 * open, height: h * 0.9, overflow: 'hidden' }}>{children}</div>}
    <div style={{ position: 'absolute', inset: 0, top: 26, background: `linear-gradient(180deg, ${C.manila}, #C6A86E)`, borderRadius: 8, transformOrigin: '50% 100%', transform: `perspective(900px) rotateX(${-60 * open}deg)`, boxShadow: '0 14px 40px rgba(0,0,0,0.5)' }}>
      {label && <div style={{ position: 'absolute', left: 22, right: 22, bottom: 24, fontFamily: mono, fontSize: 21, fontWeight: 600, letterSpacing: 2, color: C.paperInk, textTransform: 'uppercase', lineHeight: 1.25 }}>{label}</div>}
      {lock && <svg width="44" height="54" viewBox="0 0 44 54" style={{ position: 'absolute', right: 22, top: 18 }}><rect x="4" y="22" width="36" height="28" rx="5" fill="#5b4a2c" /><path d="M12 22v-8a10 10 0 0 1 20 0v8" stroke="#5b4a2c" strokeWidth="6" fill="none" /></svg>}
    </div>
  </div>
);
export const Center = ({ children, style = {} }) => <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', ...style }}>{children}</AbsoluteFill>;
export const Ground = ({ grade, children }) => (
  <AbsoluteFill style={{ background: grade === 'cold' ? `radial-gradient(ellipse at 50% 40%, #16202b 0%, ${C.cold} 70%)` : grade === 'dark' ? '#070707' : grade === 'minimal' ? 'radial-gradient(ellipse at 50% 40%, #1c1b19 0%, #121110 70%)' : grade === 'golden' ? 'radial-gradient(ellipse at 50% 40%, #2a1f12 0%, #120d08 75%)' : `radial-gradient(ellipse at 50% 40%, #1f1a14 0%, ${C.bg} 72%)` }}>{children}</AbsoluteFill>
);
export const Label = ({ children, size = 26, color = C.mute, style = {} }) => <div style={{ fontFamily: mono, fontSize: size, letterSpacing: size * 0.14, color, textTransform: 'uppercase', ...style }}>{children}</div>;
export const fmt = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
