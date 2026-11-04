/**
 * Landing.jsx — "The Heist That Fails"
 * A single pinned stage; scroll is the film's timeline (p = 0..1).
 *
 *   npm i lenis        (smooth scroll — the only new dependency)
 *
 * Scenes
 *   1  hacker starts cracking a password        p .00–.17
 *   2  one key, one algorithm: breached         p .17–.34
 *   3  MOSAIC solves this with ease             p .34–.50
 *   4  same hacker tries again                  p .50–.62
 *   5  four fragments, re-rolled, woven         p .62–.82
 *   6  he fails                                 p .82–1.0
 *
 * Props unchanged: <Landing onEnter={...} /> — the demo button still calls onEnter.
 */
import { useEffect, useRef, useState } from "react";
import Lenis from "lenis";

/* ───────── tokens ───────── */
const C = { cream: "#F0EBE1", ink: "#1C1A14", deep: "#1F3524", sage: "#3D5A3E" };
const SERIF = "'Playfair Display', serif";
const SANS = "'Space Grotesk', sans-serif";
const MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace";
const EASE = "cubic-bezier(.19,1,.22,1)";
const GREEN = "#4be38a", RED = "#ff4545";
const FRAG = ["#7FB285", "#E7B93A", "#5BC0BE", "#E07A5F"]; // the four fragment colours

const GRAIN = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")`;

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;1,400&family=Space+Grotesk:wght@300;400;500&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
body{background:#05070a;overflow-x:hidden}
html.lenis,html.lenis body{height:auto}
.lenis.lenis-smooth{scroll-behavior:auto!important}
::selection{background:rgba(127,178,133,.3)}
@keyframes ms-key{50%{opacity:.2}}
@keyframes ms-hand{from{transform:translateY(0)}to{transform:translateY(-4px)}}
@keyframes ms-float{0%{transform:translate(0,0);opacity:0}25%{opacity:.55}100%{transform:translate(34px,-150px);opacity:0}}
@keyframes ms-grain{0%{transform:translate(0,0)}25%{transform:translate(-3%,2%)}50%{transform:translate(2%,-3%)}75%{transform:translate(-2%,-1%)}100%{transform:translate(3%,3%)}}
@keyframes ms-hint{0%,100%{transform:scaleY(.3);transform-origin:top}50%{transform:scaleY(1);transform-origin:top}}
.ms-key{animation:ms-key .42s steps(2) infinite}
.ms-hand{animation:ms-hand .2s ease-in-out infinite alternate}
.ms-dust{animation:ms-float 12s linear infinite}
.ms-cap{left:6vw;bottom:11vh;max-width:min(560px,40vw)}
@media (max-width:800px){.ms-cap{right:6vw;max-width:none;bottom:9vh}}
@media (prefers-reduced-motion:reduce){.ms-key,.ms-hand,.ms-dust{animation:none}}
`;

/* ───────── math ───────── */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (p, a, b) => clamp((p - a) / (b - a));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const CH = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*";
const ch = (n) => CH[Math.floor(rnd(n) * CH.length)];
const hx = (n) => "0123456789abcdef"[Math.floor(rnd(n) * 16)];
const REAL = "kT9#mQ2vLx!7";
/** piecewise-eased keyframes over scroll progress */
const kf = (p, pts) => {
  if (p <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (p <= pts[i][0]) { const [a, va] = pts[i - 1], [b, vb] = pts[i]; return va + (vb - va) * ease(seg(p, a, b)); }
  }
  return pts[pts.length - 1][1];
};
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(",")})`; };

/* ───────── hooks ───────── */
function useStage() {
  const ref = useRef(null);
  const [p, setP] = useState(0);
  useEffect(() => {
    let raf = 0;
    const run = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        setP(clamp(-r.top / Math.max(1, r.height - innerHeight)));
      });
    };
    addEventListener("scroll", run, { passive: true });
    addEventListener("resize", run);
    run();
    return () => { cancelAnimationFrame(raf); removeEventListener("scroll", run); removeEventListener("resize", run); };
  }, []);
  return [ref, p];
}
function useTick(ms) {
  const [t, setT] = useState(0);
  useEffect(() => { const id = setInterval(() => setT((v) => v + 1), ms); return () => clearInterval(id); }, [ms]);
  return t;
}

/* ───────── text ───────── */
function Reveal({ lines, amt, style }) {
  return (
    <div style={style}>
      {lines.map((l, i) => {
        const r = easeOut(clamp(amt * 1.5 - i * 0.3));
        return (
          <div key={i} style={{ overflow: "hidden", paddingBottom: ".14em", marginBottom: "-.14em" }}>
            <div style={{ transform: `translateY(${(1 - r) * 108}%)`, transition: `transform 1s ${EASE}` }}>{l}</div>
          </div>
        );
      })}
    </div>
  );
}

function Cap({ p, a, b, tag, lines, sub }) {
  const amt = seg(p, a, a + 0.05), out = 1 - seg(p, b - 0.03, b);
  if (p < a - 0.002 || out <= 0) return null;
  return (
    <div className="ms-cap" style={{ position: "absolute", opacity: out, zIndex: 5, pointerEvents: "none" }}>
      <div style={{ fontFamily: SANS, fontSize: 13, color: "rgba(240,235,225,.55)", marginBottom: 16, opacity: amt }}>{tag}</div>
      <Reveal amt={amt} lines={lines} style={{ fontFamily: SERIF, fontSize: "clamp(1.8rem,3.6vw,3.4rem)", lineHeight: 1.06, letterSpacing: "-0.03em", color: C.cream }} />
      <p style={{ fontFamily: SANS, fontWeight: 300, fontSize: ".95rem", lineHeight: 1.7, color: "rgba(240,235,225,.62)", marginTop: 22, opacity: clamp(amt * 2 - 1) }}>{sub}</p>
    </div>
  );
}

/* ───────── the hacker (SVG, seen from behind, lit by his own monitor) ───────── */
function Hacker({ amb, typing, slump }) {
  const run = typing ? "running" : "paused";
  return (
    <g>
      {/* desk */}
      <rect x="-200" y="770" width="2000" height="200" fill="#090c11" />
      <rect x="-200" y="770" width="2000" height="2" fill={amb} opacity=".22" />
      {/* monitor stand */}
      <path d="M1050 570 L1110 570 L1130 770 L1030 770Z" fill="#0a0d12" />
      <ellipse cx="1080" cy="772" rx="130" ry="11" fill="#0c1016" />
      {/* keyboard */}
      <path d="M585 756 L835 756 L850 774 L572 774Z" fill="#0b0f15" stroke="#18222d" />
      {Array.from({ length: 16 }, (_, i) => (
        <rect key={i} className="ms-key" x={600 + (i % 8) * 29 + (i > 7 ? 7 : 0)} y={i > 7 ? 765 : 758} width="22" height="4" rx="1" fill={amb}
          opacity=".7" style={{ animationDelay: `${(i * 0.083) % 0.42}s`, animationPlayState: run }} />
      ))}
      {/* body */}
      <g transform={`translate(0 ${slump * 12})`}>
        <path d="M205 900 C205 735 285 625 420 595 C555 625 635 735 635 900Z" fill="#080b10" />
        <path d="M635 900 C635 735 555 625 420 595" fill="none" stroke="url(#rim)" strokeWidth="3" />
        <path d="M290 705 C335 770 460 800 600 752" fill="none" stroke="#0a0e14" strokeWidth="46" strokeLinecap="round" />
        <path d="M545 690 C610 720 680 770 730 758" fill="none" stroke="#0a0e14" strokeWidth="40" strokeLinecap="round" />
        {/* head + hood */}
        <g transform={`rotate(${slump * 12} 420 590)`}>
          <path d="M330 645 C340 585 380 566 420 564 C462 566 502 585 512 645 C470 628 372 628 330 645Z" fill="#0a0d12" />
          <path d="M345 500 C345 410 385 372 422 372 C462 372 498 410 498 500 C498 545 470 585 420 592 C372 585 345 545 345 500Z" fill="#06080c" />
          <path d="M498 500 C498 410 462 372 422 372" fill="none" stroke="url(#rim)" strokeWidth="3.5" />
          <path d="M374 424 C398 398 450 398 474 424" fill="none" stroke="#10161d" strokeWidth="3" />
        </g>
      </g>
      {/* hands */}
      <ellipse className="ms-hand" cx="650" cy="753" rx="17" ry="7" fill="#0c1117" style={{ animationPlayState: run }} />
      <ellipse className="ms-hand" cx="735" cy="753" rx="17" ry="7" fill="#0c1117" style={{ animationPlayState: run, animationDelay: ".1s" }} />
    </g>
  );
}

/* ───────── what's on his screen (640 × 380 local space) ───────── */
const Cells = ({ y, locked, amb, t, w = 40, h = 52, fs = 26, str = REAL }) =>
  Array.from({ length: 12 }, (_, i) => {
    const on = i < locked, x = 44 + i * 46;
    return (
      <g key={i}>
        <rect x={x} y={y} width={w} height={h} rx="5" fill={on ? "rgba(255,255,255,.06)" : "rgba(255,255,255,.02)"} stroke={on ? amb : "#223040"} strokeWidth="1.5" />
        <text x={x + w / 2} y={y + h / 2 + fs * 0.35} textAnchor="middle" fontFamily={MONO} fontSize={fs} fill={on ? amb : "#4b5d70"}>{on ? str[i] : ch(i * 97 + t * 3)}</text>
      </g>
    );
  });

const Log = ({ lines, y }) =>
  lines.filter((l) => l.show).map((l, i) => (
    <text key={i} x="44" y={y + i * 24} fontFamily={MONO} fontSize="13" fill="#7f93a8">{l.txt}</text>
  ));

function Screen({ p, t, amb, breach }) {
  const single = p < 0.45;
  /* conventional target */
  const L = p < 0.17 ? 0.38 * easeOut(seg(p, 0.02, 0.17)) : 0.38 + 0.62 * seg(p, 0.17, 0.3);
  const locked = Math.floor(L * 12 + 0.001);
  /* MOSAIC target */
  const sa = 1 - seg(p, 0.6, 0.64), fa = seg(p, 0.62, 0.66), den = seg(p, 0.86, 0.9), scan = seg(p, 0.5, 0.6);
  const CYC = 0.021, OFF = [0, 0.0052, 0.0105, 0.0157];
  const idx = OFF.map((o) => Math.floor((p + o) / CYC));
  const frac = OFF.map((o) => ((p + o) / CYC) % 1);
  const frag = (i) => Array.from({ length: 8 }, (_, j) => (frac[i] < 0.28 ? hx(t * 7 + j * 5 + i * 11) : hx(idx[i] * 13 + i * 7 + j * 3))).join("");
  const sig = idx.reduce((a, v, i) => a + v * (i + 3), 0);
  const woven = Array.from({ length: 12 }, (_, j) => ch(sig * 31 + j * 17)).join("");
  const guessN = Math.floor(p * 90);
  const guess = Array.from({ length: 12 }, (_, j) => ch(guessN * 41 + j * 19 + 5)).join("");
  const attempts = Math.floor(Math.pow(seg(p, 0.5, 0.9), 1.4) * 48213).toLocaleString("en-US");

  return (
    <g>
      <rect width="640" height="380" fill="#04070a" />
      <g fontFamily={MONO} fontSize="14" fill={amb} opacity=".11">
        {Array.from({ length: 63 }, (_, k) => {
          const c = k % 7, r = Math.floor(k / 7);
          return <text key={k} x={26 + c * 92} y={72 + r * 34}>{ch(c * 131 + r * 17 + t * (1 + (c % 3)))}</text>;
        })}
      </g>
      <rect width="640" height="34" fill="#0e151d" />
      {["#ff5f57", "#febc2e", "#28c840"].map((c, i) => <circle key={i} cx={18 + i * 16} cy="17" r="4.5" fill={c} opacity=".8" />)}
      <text x="82" y="22" fontFamily={MONO} fontSize="12" fill="#6f8397">{single ? "vault.secure/login" : "vault.secure/login   protected by MOSAIC"}</text>

      {single ? (
        <g>
          <text x="44" y="68" fontFamily={MONO} fontSize="12" fill="#6f8397">password</text>
          {Cells({ y: 80, locked, amb, t })}
          <rect x="44" y="152" width="548" height="6" rx="3" fill="#121b25" />
          <rect x="44" y="152" width={548 * L} height="6" rx="3" fill={amb} />
          <text x="592" y="182" textAnchor="end" fontFamily={MONO} fontSize="13" fill={amb}>{Math.round(L * 100)}%</text>
          <Log y={206} lines={[
            { show: true, txt: "› reading the password generator’s output…" },
            { show: L > 0.1, txt: `› ${(1.1 + rnd(t) * 0.4).toFixed(2)}M guesses / sec` },
            { show: L > 0.4, txt: "› pattern found: one seed, one algorithm" },
            { show: L > 0.75, txt: "› algorithm reconstructed. replaying…" },
          ]} />
          <g opacity={breach}>
            <rect y="34" width="640" height="346" fill="#1a0505" opacity=".94" />
            <g transform={`translate(${300 + (breach > 0.1 ? rnd(t) * 5 - 2.5 : 0)} 150)`} fill="none" stroke={RED} strokeWidth="6" strokeLinecap="round">
              <circle cx="-34" cy="0" r="30" />
              <path d="M-4 0 H70 M50 0 V16 M66 0 V12" />
              <path d="M-30 -36 L-18 -8 L-34 8 L-20 38" stroke="#fff" strokeWidth="3" strokeDasharray="120" strokeDashoffset={(1 - seg(p, 0.295, 0.318)) * 120} />
            </g>
            <text x="320" y="238" textAnchor="middle" fontFamily={MONO} fontSize="40" fontWeight="700" fill={RED}>BREACHED</text>
            <text x="320" y="270" textAnchor="middle" fontFamily={MONO} fontSize="14" fill="#c98a8a">1 key · 1 algorithm · 1 password</text>
          </g>
        </g>
      ) : (
        <g>
          {/* scene 4: same attack, same target, nothing to learn */}
          <g opacity={sa}>
            <text x="44" y="68" fontFamily={MONO} fontSize="12" fill="#6f8397">password</text>
            {Cells({ y: 80, locked: 0, amb, t })}
            <rect x="44" y="152" width="548" height="6" rx="3" fill="#121b25" />
            <rect x="44" y="152" width={548 * (0.04 + 0.05 * rnd(Math.floor(t / 2)))} height="6" rx="3" fill={amb} />
            <Log y={206} lines={[
              { show: true, txt: "› target is protected by MOSAIC" },
              { show: scan > 0.2, txt: "› searching for the generator pattern…" },
              { show: scan > 0.55, txt: "› no single pattern found" },
              { show: scan > 0.85, txt: "› changing approach…" },
            ]} />
          </g>

          {/* scene 5: four fragments, woven */}
          <g opacity={fa}>
            {FRAG.map((c, i) => {
              const y = 58 + i * 44;
              return (
                <g key={i}>
                  <rect x="24" y={y} width="30" height="30" rx="5" fill={c} opacity=".9" />
                  <text x="39" y={y + 20} textAnchor="middle" fontFamily={MONO} fontSize="13" fontWeight="700" fill="#06080c">K{i + 1}</text>
                  <text x="68" y={y + 22} fontFamily={MONO} fontSize="21" fill={c}>{frag(i)}</text>
                  <text x="258" y={y + 21} fontFamily={MONO} fontSize="11" fill="#566a7e">algo {i + 1}</text>
                  <path d={`M300 ${y + 15} C330 ${y + 15}, 318 232, 312 252`} fill="none" stroke={c} strokeOpacity=".6" strokeWidth="1.5" strokeDasharray="4 6" strokeDashoffset={-t * 3} />
                </g>
              );
            })}
            <rect x="344" y="56" width="272" height="168" rx="8" fill="rgba(255,69,69,.05)" stroke="rgba(255,69,69,.35)" />
            <text x="360" y="80" fontFamily={MONO} fontSize="12" fill="#c98a8a">hacker’s guess</text>
            <text x="360" y="112" fontFamily={MONO} fontSize="19" fill={RED}>{guess}</text>
            <text x="360" y="146" fontFamily={MONO} fontSize="12" fill="#7f93a8">attempts  {attempts}</text>
            <text x="360" y="170" fontFamily={MONO} fontSize="12" fill="#7f93a8">fragments found  0 / 4</text>
            <text x="360" y="194" fontFamily={MONO} fontSize="12" fill={RED}>match  ✗</text>
            <text x="44" y="258" fontFamily={MONO} fontSize="12" fill="#6f8397">four fragments woven into one password</text>
            {Cells({ y: 268, locked: 12, amb: "#d8e4d6", t, h: 44, fs: 22, str: woven })}
          </g>

          <g opacity={den}>
            <rect y="34" width="640" height="346" fill="#1a0505" opacity=".9" />
            <text x="320" y="190" textAnchor="middle" fontFamily={MONO} fontSize="42" fontWeight="700" fill={RED}>ACCESS DENIED</text>
            <text x="320" y="224" textAnchor="middle" fontFamily={MONO} fontSize="14" fill="#c98a8a">0 / 4 fragments recovered · {attempts} attempts</text>
          </g>
        </g>
      )}
      <rect width="640" height="380" fill="url(#scan)" opacity=".5" />
    </g>
  );
}

/* ───────── the logo that assembles in scene 3 ───────── */
function MosaicMark({ p }) {
  const op = seg(p, 0.355, 0.37) * (1 - seg(p, 0.485, 0.52));
  if (op <= 0) return null;
  const pos = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  const far = [[-900, -600], [900, -600], [-900, 600], [900, 600]];
  return (
    <g opacity={op} transform={`translate(800 330) scale(${1 - 0.4 * seg(p, 0.49, 0.52)})`}>
      <circle r="260" fill="url(#bloom)" />
      {pos.map(([x, y], i) => {
        const a = easeOut(seg(p, 0.36 + i * 0.01, 0.43 + i * 0.01));
        const fx = far[i][0] * (1 - a), fy = far[i][1] * (1 - a), cx = x * 53 + fx, cy = y * 53 + fy;
        return <rect key={i} x={cx - 48} y={cy - 48} width="96" height="96" rx="12" fill={FRAG[i]} opacity={0.2 + 0.8 * a} transform={`rotate(${(1 - a) * (i % 2 ? 90 : -90)} ${cx} ${cy})`} />;
      })}
      <circle r={70 + 280 * seg(p, 0.43, 0.5)} fill="none" stroke={FRAG[0]} strokeOpacity={0.5 * (1 - seg(p, 0.43, 0.5))} strokeWidth="2" />
    </g>
  );
}

/* ───────── final call to action ───────── */
function Finale({ onEnter }) {
  const ref = useRef(null);
  const [v, setV] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setV(true), { threshold: 0.3 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  const btn = { marginTop: 48, fontFamily: SANS, fontWeight: 500, fontSize: 13, color: C.cream, background: C.deep, border: "none", padding: "17px 56px", cursor: "pointer", transition: `background .6s ${EASE}` };
  return (
    <section ref={ref} style={{ minHeight: "100vh", background: C.cream, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", textAlign: "center", padding: "12vh 7vw", position: "relative" }}>
      <Reveal amt={v ? 1 : 0} lines={["Now weave", "your own."]} style={{ fontFamily: SERIF, fontWeight: 400, lineHeight: 1.02, letterSpacing: "-0.035em", color: C.deep, fontSize: "clamp(3.2rem,9vw,9rem)" }} />
      <p style={{ fontFamily: SANS, fontWeight: 300, lineHeight: 1.75, color: "rgba(28,26,20,.62)", maxWidth: 440, marginTop: 32, opacity: v ? 1 : 0, transition: "opacity 1.4s ease .5s" }}>
        Four fragments, four keys, one password that never exists whole. Build it yourself in under two minutes.
      </p>
      <button onClick={onEnter} style={btn} onMouseEnter={(e) => (e.currentTarget.style.background = C.sage)} onMouseLeave={(e) => (e.currentTarget.style.background = C.deep)}>
        Begin fragmentation
      </button>
      <p style={{ marginTop: 18, fontFamily: SANS, fontWeight: 300, fontSize: 12, color: "rgba(28,26,20,.4)" }}>No account needed to try the demo.</p>
    </section>
  );
}

/* ───────── root ───────── */
export default function Landing({ onEnter }) {
  const [ref, p] = useStage();
  const t = useTick(100);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    scrollTo(0, 0);
    const id = setTimeout(() => setReady(true), 120);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return () => clearTimeout(id);
    const lenis = new Lenis({ lerp: 0.06, wheelMultiplier: 0.85 });
    let raf;
    const tick = (time) => { lenis.raf(time); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => { clearTimeout(id); cancelAnimationFrame(raf); lenis.destroy(); };
  }, []);

  /* story state, all derived from scroll */
  const breach = seg(p, 0.285, 0.315) * (1 - seg(p, 0.335, 0.37));
  const amb = mix(mix(GREEN, RED, breach), FRAG[2], seg(p, 0.62, 0.72));
  const roomOp = clamp(1 - 0.9 * (seg(p, 0.335, 0.385) - seg(p, 0.465, 0.515)));
  const slump = easeOut(seg(p, 0.87, 0.94));
  const z = kf(p, [[0, 1], [0.17, 1.1], [0.31, 1.34], [0.4, 0.9], [0.5, 1], [0.62, 1.12], [0.72, 1.36], [0.86, 1.36], [0.94, 1], [1, 1]]);
  const px = kf(p, [[0, 950], [0.31, 1080], [0.5, 950], [0.72, 1080], [0.86, 1080], [0.94, 760], [1, 760]]);
  const py = kf(p, [[0, 430], [0.31, 370], [0.5, 430], [0.72, 370], [0.86, 370], [0.94, 520], [1, 520]]);
  const open = easeOut(seg(p, 0, 0.035));
  const wash = 0.5 * (seg(p, 0.35, 0.42) - seg(p, 0.47, 0.52));
  const scene = [0.17, 0.34, 0.5, 0.62, 0.82].filter((x) => p >= x).length;
  const bar = { position: "absolute", left: 0, right: 0, background: "#000", zIndex: 8, height: `calc(5.5vh + ${(1 - open) * 45}vh)` };

  return (
    <div style={{ background: "#05070a", color: C.cream }}>
      <style>{CSS}</style>

      {/* nav */}
      <nav style={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 80, display: "flex", justifyContent: "space-between", padding: "22px 4vw", fontFamily: SANS, fontSize: 12, color: "#fff", mixBlendMode: "difference", pointerEvents: "none" }}>
        <span>MOSAIC</span>
        <button onClick={onEnter} style={{ all: "unset", pointerEvents: "auto", cursor: "pointer", fontSize: 12 }}>Skip to demo</button>
      </nav>

      <section ref={ref} style={{ height: "1000vh", position: "relative" }}>
        <div style={{ position: "sticky", top: 0, height: "100vh", overflow: "hidden", background: "#05070a" }}>
          <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
            <defs>
              <radialGradient id="glow"><stop offset="0" stopColor={amb} stopOpacity=".55" /><stop offset="1" stopColor={amb} stopOpacity="0" /></radialGradient>
              <linearGradient id="rim" x1="0" x2="1"><stop offset="0" stopColor={amb} stopOpacity="0" /><stop offset="1" stopColor={amb} stopOpacity=".95" /></linearGradient>
              <linearGradient id="spill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={amb} stopOpacity=".18" /><stop offset="1" stopColor={amb} stopOpacity="0" /></linearGradient>
              <radialGradient id="bloom"><stop offset="0" stopColor="#F0EBE1" stopOpacity=".55" /><stop offset="1" stopColor="#F0EBE1" stopOpacity="0" /></radialGradient>
              <radialGradient id="wash" cx="50%" cy="37%" r="60%"><stop offset="0" stopColor="#F0EBE1" stopOpacity=".28" /><stop offset="1" stopColor="#F0EBE1" stopOpacity="0" /></radialGradient>
              <pattern id="scan" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1" fill="#000" opacity=".45" /></pattern>
              <clipPath id="scr"><rect width="640" height="380" rx="6" /></clipPath>
            </defs>

            <g opacity={roomOp}>
              <g transform={`translate(${px} ${py}) scale(${z}) translate(${-px} ${-py})`}>
                <ellipse cx="1080" cy="360" rx="620" ry="400" fill="url(#glow)" opacity={0.34 + 0.06 * rnd(t)} />
                {Array.from({ length: 30 }, (_, i) => (
                  <circle key={i} className="ms-dust" cx={rnd(i) * 1600} cy={300 + rnd(i + 50) * 600} r={0.8 + rnd(i + 90) * 1.8} fill={amb}
                    style={{ animationDuration: `${9 + rnd(i + 7) * 10}s`, animationDelay: `-${rnd(i + 3) * 12}s` }} />
                ))}
                <rect x="740" y="150" width="680" height="420" rx="16" fill="#0a0e13" stroke="#1b2633" strokeWidth="2" />
                <rect x="760" y="170" width="640" height="380" rx="6" fill="#05080b" />
                <g transform="translate(760 170)" clipPath="url(#scr)"><Screen p={p} t={t} amb={amb} breach={breach} /></g>
                <path d="M740 570 L1420 570 L1560 770 L600 770Z" fill="url(#spill)" />
                <Hacker amb={amb} typing={p < 0.87} slump={slump} />
              </g>
            </g>

            <rect width="1600" height="900" fill="url(#wash)" opacity={wash} />
            <MosaicMark p={p} />
          </svg>

          {/* atmosphere */}
          <div style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 3, background: `radial-gradient(ellipse at 62% 42%, transparent 38%, rgba(255,40,40,${0.4 * breach}) 100%), radial-gradient(ellipse at 50% 50%, transparent 55%, rgba(0,0,0,.55) 100%)` }} />
          <div style={{ position: "absolute", inset: "-10%", pointerEvents: "none", zIndex: 4, backgroundImage: GRAIN, opacity: 0.07, mixBlendMode: "overlay", animation: "ms-grain .6s steps(4) infinite" }} />
          <div style={{ ...bar, top: 0 }} /><div style={{ ...bar, bottom: 0 }} />

          {/* captions */}
          <Cap p={p} a={0.03} b={0.17} tag="Scene 1" lines={["A hacker. A login.", "One target."]} sub="He isn’t guessing. He’s studying how your password was generated." />
          <Cap p={p} a={0.19} b={0.33} tag="Scene 2" lines={["One key.", "One algorithm.", "Cracked."]} sub="A conventional generator leaves a single pattern behind. Learn it once and every password it ever made falls." />
          <Cap p={p} a={0.515} b={0.61} tag="Scene 4" lines={["Same hacker.", "Same tools.", "Same target."]} sub="This time the vault is protected by MOSAIC." />
          <Cap p={p} a={0.64} b={0.8} tag="Scene 5" lines={["Four keys. Four algorithms.", "A new password every time."]} sub="Each fragment is derived from you, re-rolled on its own schedule, then woven into one password. Nothing he steals ever matches." />
          <Cap p={p} a={0.84} b={0.965} tag="Scene 6" lines={["He can’t steal what", "never exists whole."]} sub="0 of 4 fragments recovered. Access denied." />

          {p > 0.35 && p < 0.52 && (
            <div style={{ position: "absolute", left: 0, right: 0, top: "57%", textAlign: "center", opacity: 1 - seg(p, 0.485, 0.52), zIndex: 6, pointerEvents: "none" }}>
              <div style={{ fontFamily: SANS, fontSize: 13, color: "rgba(240,235,225,.55)", marginBottom: 10, opacity: seg(p, 0.37, 0.4) }}>Scene 3</div>
              <Reveal amt={seg(p, 0.385, 0.43)} lines={["MOSAIC"]} style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: "clamp(3.5rem,11vw,10rem)", letterSpacing: "-0.04em", color: C.cream, lineHeight: 1 }} />
              <Reveal amt={seg(p, 0.42, 0.47)} lines={["solves this with ease."]} style={{ fontFamily: SERIF, fontSize: "clamp(1.2rem,2.6vw,2.4rem)", letterSpacing: "-0.02em", color: FRAG[0], marginTop: 14 }} />
            </div>
          )}

          {/* scene rail */}
          <div style={{ position: "absolute", right: "2.2vw", top: "50%", transform: "translateY(-50%)", zIndex: 9, display: "flex", flexDirection: "column", gap: 10 }}>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <i key={i} style={{ display: "block", width: 2, height: i === scene ? 26 : 8, background: i === scene ? C.cream : "rgba(240,235,225,.28)", transition: `height .8s ${EASE}, background .8s ease` }} />
            ))}
          </div>

          <div style={{ position: "absolute", left: "50%", bottom: "8vh", zIndex: 9, textAlign: "center", opacity: 1 - seg(p, 0, 0.03), fontFamily: SANS, fontWeight: 300, fontSize: 12, color: "rgba(240,235,225,.55)", transform: "translateX(-50%)", pointerEvents: "none" }}>
            Scroll slowly
            <div style={{ width: 1, height: 36, background: "rgba(240,235,225,.5)", margin: "10px auto 0", animation: "ms-hint 2.2s ease-in-out infinite" }} />
          </div>

          {/* hand-off to the cream finale + opening fade-in */}
          <div style={{ position: "absolute", inset: 0, background: C.cream, opacity: seg(p, 0.965, 1), zIndex: 20, pointerEvents: "none" }} />
          <div style={{ position: "absolute", inset: 0, background: "#000", opacity: ready ? 0 : 1, transition: "opacity 1.8s ease", zIndex: 30, pointerEvents: "none" }} />
        </div>
      </section>

      <Finale onEnter={onEnter} />
    </div>
  );
} 