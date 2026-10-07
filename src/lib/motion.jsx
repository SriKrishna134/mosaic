/**
 * motion.jsx — the shared "feel" for every MOSAIC page.
 *
 *   npm i lenis
 *
 * What lives here (all lifted from the SERENITY landing, re-themed):
 *   - tokens + the four fragment colours/patterns (a fragment keeps its colour on every page)
 *   - <Shell>   : smooth scroll (Lenis), soft cursor, base styles, and the page curtain
 *   - leave(fn) : plays the curtain over the page, THEN calls fn (use it for navigation)
 *   - useScrub  : 0..1 progress of a tall section while its sticky child is pinned
 *   - <Lines>   : masked line-by-line reveal
 *   - <Scramble>: text that resolves out of noise
 *   - <Mark>    : the 2x2 mosaic logo mark (its seams are the whole idea)
 */
import { useEffect, useRef, useState } from "react";
import Lenis from "lenis";

/* ───────────── tokens ───────────── */
export const C = { paper: "#ECE8DD", bone: "#F6F3EA", ink: "#14171F", line: "rgba(20,23,31,.14)" };
export const FRAG = ["#C99A2E", "#2E6F73", "#A8405A", "#3A4A8F"]; // ochre, teal, madder, indigo
export const ON = [C.ink, C.bone, C.bone, C.bone]; // readable text colour on each fragment
export const DEEP = [FRAG[3], FRAG[1], FRAG[2], FRAG[3]]; // button hover fills that keep bone text readable
export const SERIF = "'Fraunces', serif";
export const SANS = "'Hanken Grotesk', sans-serif";
export const MONO = "'IBM Plex Mono', monospace";
export const EASE = "cubic-bezier(.19,1,.22,1)"; // long, soft, no overshoot

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);
export const fine = () => typeof matchMedia !== "undefined" && !matchMedia("(pointer:coarse)").matches;
export const reduced = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/* each fragment is "its own algorithm" → each gets its own surface pattern */
const W = "rgba(255,255,255,";
const PATTERNS = [
  `radial-gradient(${W}.3) 1.5px, transparent 1.7px) 0 0 / 14px 14px`,
  `repeating-linear-gradient(45deg, ${W}.2) 0 1px, transparent 1px 10px)`,
  `repeating-radial-gradient(circle at 30% 70%, ${W}.22) 0 1px, transparent 1px 12px)`,
  `linear-gradient(${W}.18) 1px, transparent 1px) 0 0 / 16px 16px, linear-gradient(90deg, ${W}.18) 1px, transparent 1px) 0 0 / 16px 16px`,
];
export const tileBg = (i) => ({ background: `${PATTERNS[i]}, ${FRAG[i]}` });

/* ───────────── scroll bus (Lenis drives native scroll, we just listen) ───────────── */
let lenis = null;
const subs = new Set();
export const getLenis = () => lenis;
export const onScroll = (fn) => (subs.add(fn), () => subs.delete(fn));

let leaveFn = null;
/** Cover the page with the curtain, then run cb. Falls back to cb() when no Shell is mounted. */
export const leave = (cb) => (leaveFn ? leaveFn(cb) : cb());

export function useScrub(cb) {
  const ref = useRef(null);
  const cbRef = useRef(cb);
  cbRef.current = cb;
  useEffect(() => {
    const run = () => {
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      cbRef.current(clamp(-r.top / Math.max(1, r.height - innerHeight)));
    };
    const off = onScroll(run);
    addEventListener("resize", run);
    run();
    return () => (off(), removeEventListener("resize", run));
  }, []);
  return ref;
}

/* ───────────── masked line reveal ───────────── */
export function Lines({ lines, style, delay = 0, as: Tag = "div" }) {
  const ref = useRef(null);
  const [vis, setVis] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setVis(true), io.disconnect()), { threshold: 0.2 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref} style={style}>
      {lines.map((l, i) => (
        <span key={i} style={{ display: "block", overflow: "hidden", paddingBottom: ".14em", marginBottom: "-.14em" }}>
          <span style={{ display: "block", transform: vis ? "none" : "translateY(108%)", transition: `transform 1.5s ${EASE} ${delay + i * 0.12}s` }}>{l}</span>
        </span>
      ))}
    </Tag>
  );
}

/* ───────────── text that resolves out of noise (decorative; real text kept for screen readers) ───────────── */
const GLYPHS = "0123456789abcdefABCDEF#%&*+=";
export function Scramble({ text, delay = 0, dur = 1200, play = true, style }) {
  const [out, setOut] = useState(() => (!play || reduced() ? text : text.replace(/\S/g, "·")));
  useEffect(() => {
    if (!play || reduced()) return setOut(text);
    let iv, t0;
    const to = setTimeout(() => {
      t0 = performance.now();
      iv = setInterval(() => {
        const p = (performance.now() - t0) / dur;
        if (p >= 1) return setOut(text), clearInterval(iv);
        setOut([...text].map((ch, i) => (ch === " " || i / text.length < p ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])).join(""));
      }, 45);
    }, delay * 1000);
    return () => (clearTimeout(to), clearInterval(iv));
  }, [text, delay, dur, play]);
  return (
    <span style={style}>
      <span className="sr">{text}</span>
      <span aria-hidden="true">{out}</span>
    </span>
  );
}

/* ───────────── the mark: four tiles, seams that open and close ───────────── */
export function Mark({ size = 120, gap = 6, spin = 0, innerRef, style }) {
  return (
    <div ref={innerRef} aria-hidden="true" style={{ width: size, height: size, display: "grid", gridTemplateColumns: "1fr 1fr", gap,
      transform: `rotate(${spin}deg)`, transition: `gap 1s ${EASE}, transform 1.4s ${EASE}`, ...style }}>
      {FRAG.map((_, i) => <div key={i} style={tileBg(i)} />)}
    </div>
  );
}

export const Brand = () => (
  <span style={{ display: "inline-flex", alignItems: "center", gap: 10, fontWeight: 500, fontSize: 13, letterSpacing: ".14em" }}>
    <Mark size={16} gap={1.5} />MOSAIC
  </span>
);

/* ───────────── cursor: dot + ring that swells over anything clickable ───────────── */
function Cursor() {
  const dot = useRef(), ring = useRef();
  useEffect(() => {
    if (!fine()) return;
    let x = -99, y = -99, rx = -99, ry = -99, s = 1, ts = 1, hide = true, raf;
    const mv = (e) => {
      x = e.clientX; y = e.clientY;
      const t = e.target;
      hide = !!t.closest?.("input,textarea");
      ts = t.closest?.("a,button,[data-cursor]") ? 2.4 : 1;
    };
    const tick = () => {
      rx += (x - rx) * 0.16; ry += (y - ry) * 0.16; s += (ts - s) * 0.14;
      dot.current.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
      ring.current.style.transform = `translate(${rx}px,${ry}px) translate(-50%,-50%) scale(${s})`;
      dot.current.style.opacity = ring.current.style.opacity = hide ? 0 : 1;
      raf = requestAnimationFrame(tick);
    };
    addEventListener("mousemove", mv);
    raf = requestAnimationFrame(tick);
    return () => (cancelAnimationFrame(raf), removeEventListener("mousemove", mv));
  }, []);
  const base = { position: "fixed", top: 0, left: 0, pointerEvents: "none", zIndex: 9999, mixBlendMode: "difference", opacity: 0, transition: "opacity .4s", transform: "translate(-99px,-99px)" };
  return (
    <>
      <div ref={ring} aria-hidden="true" style={{ ...base, width: 34, height: 34, borderRadius: "50%", border: "1px solid #fff" }} />
      <div ref={dot} aria-hidden="true" style={{ ...base, width: 6, height: 6, borderRadius: "50%", background: "#fff" }} />
    </>
  );
}

/* ───────────── global css (scoped under .mo; :where() keeps base element styles at zero specificity) ───────────── */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300..500;1,9..144,300..500&family=Hanken+Grotesk:wght@300;400;500&family=IBM+Plex+Mono:wght@400&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
body{background:${C.paper}}
html.lenis,html.lenis body{height:auto}
.lenis.lenis-smooth{scroll-behavior:auto!important}
.mo{min-height:100vh;position:relative;color:${C.ink};font-family:${SANS};font-weight:400;line-height:1.5;-webkit-font-smoothing:antialiased;overflow-x:clip}
@media (pointer:fine){.mo,.mo *{cursor:none!important}.mo input,.mo textarea{cursor:text!important}}
.mo ::selection{background:rgba(46,111,115,.25)}
.mo :focus-visible{outline:2px solid ${FRAG[1]};outline-offset:3px}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}

/* zero-specificity defaults so the un-styled FragmentWizard / LedgerFeed still look at home */
:where(.mo) button{font:inherit;color:inherit;background:transparent;border:1px solid currentColor;padding:11px 22px}
:where(.mo) input{font:inherit;color:inherit;width:100%;padding:11px 0;background:transparent;border:0;border-bottom:1px solid ${C.line};border-radius:0}
:where(.mo) label{display:block;font-size:13px}
:where(.mo) code{font-family:${MONO};font-size:.85em}
:where(.mo) progress{width:100%;height:4px;accent-color:${FRAG[1]}}
:where(.mo) a{color:inherit}

.mo-btn{--fill:${FRAG[1]};position:relative;isolation:isolate;overflow:hidden;background:${C.ink};color:${C.bone};border:0;padding:17px 44px;font:500 13px/1 ${SANS};letter-spacing:.02em;transition:opacity .4s}
.mo-btn::before{content:"";position:absolute;inset:0;z-index:-1;background:var(--fill);transform:translateY(101%);transition:transform .8s ${EASE}}
.mo-btn:hover:not(:disabled)::before{transform:none}
.mo-btn:disabled{opacity:.4;pointer-events:none}
.mo-btn.busy::after{content:"";position:absolute;left:0;bottom:0;height:2px;width:40%;background:${C.bone};animation:mo-sweep 1.1s ${EASE} infinite}
.mo-link{padding:4px 0;border:0;background:linear-gradient(currentColor,currentColor) left bottom/100% 1px no-repeat;font:400 13px ${SANS};color:inherit;transition:background-size .7s ${EASE},opacity .4s}
.mo-link:hover:not(:disabled){background-size:0 1px;background-position:right bottom}
.mo-link:disabled{opacity:.4;pointer-events:none}
.mo-lab{display:block;font-size:12px;opacity:.62;margin-bottom:4px}
.mo-field{font:400 1.05rem ${SANS};color:inherit;border:0;border-bottom:1px solid color-mix(in srgb,currentColor 35%,transparent);padding:12px 0;width:100%;background:linear-gradient(${FRAG[1]},${FRAG[1]}) left bottom/0 2px no-repeat;transition:background-size .8s ${EASE}}
.mo-field:focus{outline:none;background-size:100% 2px}
.mo-err{color:${FRAG[2]};font-size:13px;margin-top:14px;animation:mo-rise .6s ${EASE} both}
.mo-rise{animation:mo-rise 1s ${EASE} both}

.mo-strips{position:fixed;inset:0;z-index:9000;pointer-events:none}
.mo-strip{position:absolute;top:0;bottom:0;width:25.3%}
.mo-strip.in{animation:mo-lift 1.1s ${EASE} both}
.mo-strip.out{animation:mo-cover .9s ${EASE} both}
.mo-strips.out{pointer-events:all}

@keyframes mo-lift{from{transform:none}to{transform:translateY(-101%)}}
@keyframes mo-cover{from{transform:translateY(101%)}to{transform:none}}
@keyframes mo-rise{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
@keyframes mo-flash{from{background-color:rgba(201,154,46,.45)}to{background-color:transparent}}
@keyframes mo-sweep{from{transform:translateX(-100%)}to{transform:translateX(260%)}}

@media (prefers-reduced-motion:reduce){
  .mo *,.mo *::before,.mo *::after{animation-duration:.001ms!important;animation-delay:0ms!important;transition-duration:.001ms!important;transition-delay:0ms!important}
  .mo-strips{display:none}
}
`;

/* ───────────── shell: wrap every page in this ───────────── */
export function Shell({ children, bg = C.paper }) {
  const [phase, setPhase] = useState(reduced() ? "idle" : "in"); // in = lifting off, out = covering, idle = gone

  useEffect(() => {
    let raf;
    if (!reduced()) {
      lenis = new Lenis({ lerp: 0.075, wheelMultiplier: 0.9 }); // lower lerp = heavier, calmer
      const tick = (t) => (lenis.raf(t), (raf = requestAnimationFrame(tick)));
      raf = requestAnimationFrame(tick);
    }
    const emit = () => subs.forEach((f) => f());
    addEventListener("scroll", emit, { passive: true });
    scrollTo(0, 0);
    return () => { cancelAnimationFrame(raf); removeEventListener("scroll", emit); lenis?.destroy(); lenis = null; };
  }, []);

  useEffect(() => {
    leaveFn = (cb) => {
      if (reduced()) return cb();
      setPhase("out");
      setTimeout(cb, 1100); // 3 stagger steps + 0.9s cover
    };
    return () => { leaveFn = null; };
  }, []);

  return (
    <div className="mo" style={{ background: bg }}>
      <style>{CSS}</style>
      <Cursor />
      {children}
      {phase !== "idle" && (
        <div className={`mo-strips ${phase}`} aria-hidden="true">
          {FRAG.map((_, i) => (
            <div key={i} className={`mo-strip ${phase}`}
              style={{ left: `${i * 25}%`, ...tileBg(i), animationDelay: `${(phase === "in" ? 0.1 : 0) + i * 0.09}s` }}
              onAnimationEnd={i === 3 && phase === "in" ? () => setPhase("idle") : undefined} />
          ))}
        </div>
      )}
    </div>
  );
}