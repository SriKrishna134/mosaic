/**
 * MediSim LandingPage.jsx  v5  "SERENITY"
 * npm i lenis        (only dependency besides react)
 * Put your exported background at  /public/bg-main.jpg
 *
 * Usage unchanged:  <LandingPage onEnter={() => setView("auth")} />
 */
import { useEffect, useRef, useState, useCallback } from "react";
import Lenis from "lenis";

/* ───────────── tokens ───────────── */
const C = { cream: "#F0EBE1", paper: "#F8F5EE", ink: "#1C1A14", deep: "#1F3524", sage: "#3D5A3E" };
const SERIF = "'Playfair Display', serif";
const SANS = "'Space Grotesk', sans-serif";
const BG = "/bg-main.jpg";
const BGS = "/word.jpg";
const HERO_TXT = C.ink; // switch to C.cream if your image is dark at the bottom-left
const EASE = "cubic-bezier(.19,1,.22,1)"; // long, soft, no overshoot
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const fine = () => !matchMedia("(pointer:coarse)").matches;

const H = { fontFamily: SERIF, fontWeight: 400, lineHeight: 1.02, letterSpacing: "-0.035em", color: C.deep };
const BODY = { fontFamily: SANS, fontWeight: 300, fontSize: ".95rem", lineHeight: 1.75, color: "rgba(28,26,20,.62)", maxWidth: 440, marginTop: 36 };

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;1,400&family=Space+Grotesk:wght@300;400;500&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
body{background:${C.cream};overflow-x:hidden}
html.lenis,html.lenis body{height:auto}
.lenis.lenis-smooth{scroll-behavior:auto!important}
@media (pointer:fine){*{cursor:none!important}}
::selection{background:rgba(61,90,62,.22)}
@keyframes ms-flap{0%,100%{transform:scaleY(1)}50%{transform:scaleY(.25)}}
@keyframes ms-in{from{transform:translateY(105%)}to{transform:none}}
@keyframes ms-pop{from{transform:translate(-50%,-50%) scale(0)}to{transform:translate(-50%,-50%) scale(1)}}
.ms-wing{transform-box:fill-box;transform-origin:50% 100%;animation:ms-flap .09s linear infinite}
.ms-pill span{display:block;transform:scale(0);transition:transform .5s ${EASE}}
.ms-pill[data-on="1"] span{transform:scale(1)}
.ms-intro{display:grid;grid-template-columns:1.3fr 1fr}
@media (max-width:800px){.ms-intro{grid-template-columns:1fr}.ms-meta{grid-template-columns:1fr 1fr!important;row-gap:8px}}
@media (prefers-reduced-motion:reduce){.ms-wing{animation:none}}
`;

/* ───────────── scroll bus (Lenis drives native scroll, we just listen) ───────────── */
let lenis = null;
const subs = new Set();
const onScroll = (fn) => (subs.add(fn), () => subs.delete(fn));

/** Progress 0..1 of a tall section while its sticky child is pinned. */
function useScrub(cb) {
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

/* ───────────── masked line reveal (use for every text block) ───────────── */
function Lines({ lines, style, delay = 0 }) {
  const ref = useRef(null);
  const [vis, setVis] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setVis(true), { threshold: 0.25 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} style={style}>
      {lines.map((l, i) => (
        <div key={i} style={{ overflow: "hidden", paddingBottom: ".14em", marginBottom: "-.14em" }}>
          <div style={{ transform: vis ? "none" : "translateY(108%)", transition: `transform 1.5s ${EASE} ${delay + i * 0.12}s` }}>{l}</div>
        </div>
      ))}
    </div>
  );
}

/* ───────────── cursor: one pointer, three personalities ───────────── */
const cur = { x: -999, y: -999, mode: "default" };

function Cursor() {
  const glow = useRef(), dot = useRef(), pill = useRef();
  useEffect(() => {
    if (!fine()) return;
    let gx = -999, gy = -999, px = -999, py = -999, raf;
    const mv = (e) => {
      cur.x = e.clientX; cur.y = e.clientY;
      cur.mode = e.target.closest?.("[data-cursor]")?.dataset.cursor || "default";
    };
    const tick = () => {
      gx += (cur.x - gx) * 0.07; gy += (cur.y - gy) * 0.07;
      px += (cur.x - px) * 0.2; py += (cur.y - py) * 0.2;
      glow.current.style.transform = `translate(${gx - 280}px,${gy - 280}px)`;
      glow.current.style.opacity = cur.mode === "light" ? 1 : 0;
      dot.current.style.transform = `translate(${cur.x}px,${cur.y}px) translate(-50%,-50%)`;
      dot.current.style.opacity = cur.mode === "default" || cur.mode === "light" ? 1 : 0;
      pill.current.style.transform = `translate(${px}px,${py}px) translate(-50%,-50%)`;
      pill.current.dataset.on = cur.mode === "drag" ? "1" : "0";
      raf = requestAnimationFrame(tick);
    };
    addEventListener("mousemove", mv);
    raf = requestAnimationFrame(tick);
    return () => (cancelAnimationFrame(raf), removeEventListener("mousemove", mv));
  }, []);
  const fixed = { position: "fixed", top: 0, left: 0, pointerEvents: "none" };
  return (
    <>
      {/* lamp: soft white wash over the hero scene */}
      <div ref={glow} style={{ ...fixed, zIndex: 40, width: 560, height: 560, mixBlendMode: "screen", opacity: 0, transition: "opacity .9s ease",
        background: "radial-gradient(circle, rgba(255,248,235,.62) 0%, rgba(255,248,235,.18) 38%, transparent 66%)" }} />
      <div ref={dot} style={{ ...fixed, zIndex: 9999, width: 7, height: 7, borderRadius: "50%", background: "#fff", mixBlendMode: "difference", transition: "opacity .4s" }} />
      <div ref={pill} className="ms-pill" style={{ ...fixed, zIndex: 9999 }}>
        <span style={{ background: C.sage, color: C.cream, fontFamily: SANS, fontSize: 11, fontWeight: 500, letterSpacing: ".12em", padding: "9px 18px", borderRadius: 40 }}>DRAG</span>
      </div>
    </>
  );
}

/* ───────────── bee: chases the cursor, eats berries you drop ───────────── */
function Bee() {
  const el = useRef();
  const list = useRef([]);
  const [bs, setBs] = useState([]);
  useEffect(() => {
    if (!fine()) return;
    let x = -99, y = -99, raf;
    const click = (e) => {
      if (cur.mode !== "bee" || e.target.closest("button")) return;
      list.current.push({ id: Math.random(), x: cur.x, y: cur.y });
      setBs([...list.current]);
    };
    const tick = (t) => {
      const b = list.current[0];
      const on = cur.mode === "bee" || !!b;
      const tx = b ? b.x : cur.x + Math.cos(t / 650) * 55;
      const ty = b ? b.y - 8 : cur.y - 34 + Math.sin(t / 430) * 22;
      const k = b ? 0.07 : 0.045, dx = tx - x;
      x += dx * k; y += (ty - y) * k;
      if (b && Math.hypot(tx - x, ty - y) < 16) { list.current.shift(); setBs([...list.current]); }
      el.current.style.opacity = on ? 1 : 0;
      el.current.style.transform = `translate(${x}px,${y}px) rotate(${clamp(dx * 0.4, -25, 25)}deg)`;
      raf = requestAnimationFrame(tick);
    };
    addEventListener("click", click);
    raf = requestAnimationFrame(tick);
    return () => (cancelAnimationFrame(raf), removeEventListener("click", click));
  }, []);
  return (
    <>
      <div ref={el} style={{ position: "fixed", top: 0, left: 0, zIndex: 60, pointerEvents: "none", opacity: 0, transition: "opacity .6s" }}>
        <svg width="34" height="28" viewBox="0 0 34 28" style={{ margin: "-14px 0 0 -17px", display: "block" }}>
          <ellipse className="ms-wing" cx="14" cy="9" rx="7" ry="5" fill="#fff" fillOpacity=".8" />
          <ellipse className="ms-wing" cx="22" cy="9" rx="7" ry="5" fill="#fff" fillOpacity=".8" />
          <ellipse cx="17" cy="17" rx="10" ry="7" fill="#E7B93A" />
          <path d="M12 11v12M17 10v14M22 11v12" stroke={C.ink} strokeWidth="2.4" />
          <circle cx="26.5" cy="16" r="1.3" fill={C.ink} />
        </svg>
      </div>
      {bs.map((b) => (
        <div key={b.id} style={{ position: "fixed", left: b.x, top: b.y, zIndex: 45, width: 14, height: 14, borderRadius: "50%", pointerEvents: "none",
          background: "radial-gradient(circle at 35% 30%, #8E6BC4, #4B2F82)", animation: `ms-pop .5s ${EASE} both` }} />
      ))}
    </>
  );
}

/* ───────────── loader ───────────── */
function Loader({ onDone }) {
  const [out, setOut] = useState(false);
  useEffect(() => {
    let a = false, b = false;
    const fin = () => a && b && (setOut(true), setTimeout(onDone, 900));
    const img = new Image();
    img.onload = img.onerror = () => ((a = true), fin());
    img.src = BG;
    setTimeout(() => ((b = true), fin()), 1600);
    // eslint-disable-next-line
  }, []);
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 99999, background: C.cream, display: "grid", placeItems: "center",
      opacity: out ? 0 : 1, transition: "opacity .9s ease", pointerEvents: out ? "none" : "all" }}>
      <Lines lines={["MediSim"]} style={{ ...H, fontStyle: "italic", fontSize: "clamp(2rem,5vw,3.5rem)" }} />
    </div>
  );
}

/* ───────────── nav (almost invisible: blends against whatever is behind) ───────────── */
function Nav({ onEnter }) {
  return (
    <nav style={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 80, display: "flex", justifyContent: "space-between",
      padding: "22px 4vw", fontFamily: SANS, fontSize: 12, color: "#fff", mixBlendMode: "difference", pointerEvents: "none" }}>
      <span>MediSim</span>
      <span>Clinical simulation for MBBS and MD students</span>
      <button onClick={onEnter} style={{ all: "unset", pointerEvents: "auto", fontSize: 12 }}>Begin</button>
    </nav>
  );
}

/* ───────────── 1. hero: camera pushes into bg-main.jpg, a cream curtain rises ─────────────
   TO UPGRADE TO IMAGE SEQUENCE LATER: replace the transform line inside useScrub
   with "draw frame floor(p * (N-1)) on a <canvas>". Everything else stays. */
function Hero({ onEnter }) {
  const bg = useRef(), copy = useRef(), curtain = useRef();
  const ref = useScrub((p) => {
    bg.current.style.transform = `scale(${1 + p * 0.6}) translate3d(${-p * 4}%,${p * 3}%,0)`;
    copy.current.style.opacity = clamp(1 - p * 3.4);
    curtain.current.style.transform = `translateY(${(1 - easeOut(clamp((p - 0.38) / 0.62))) * 100}%)`;
  });
  return (
    <section ref={ref} style={{ height: "280vh", position: "relative" }}>
      <div data-cursor="light" style={{ position: "sticky", top: 0, height: "100vh", overflow: "hidden", background: "#d9d2c3" }}>
        <div ref={bg} style={{ position: "absolute", inset: "-3%", backgroundImage: `url(${BG})`, backgroundSize: "cover", backgroundPosition: "60% 50%", willChange: "transform" }} />
        <div ref={copy} style={{ position: "absolute", left: "7vw", bottom: "12vh", color: HERO_TXT }}>
          <Lines delay={0.3} lines={["A quiet place to learn", "how bodies speak."]} style={{ fontFamily: SERIF, fontSize: "clamp(1.4rem,2.4vw,2.2rem)", lineHeight: 1.2, letterSpacing: "-0.02em" }} />
          <Lines delay={0.9} lines={["Scroll slowly"]} style={{ fontFamily: SANS, fontWeight: 300, fontSize: 12, marginTop: 22, opacity: 0.6 }} />
        </div>

        <div ref={curtain} data-cursor="bee" style={{ position: "absolute", inset: 0, background: C.cream, willChange: "transform",
          display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", textAlign: "center", padding: "0 7vw" }}>
          <Lines lines={["The body speaks.", "Learn to listen."]} style={{ ...H, fontSize: "clamp(3rem,9.5vw,10rem)" }} />
          <p style={{ fontFamily: SANS, fontWeight: 300, fontSize: 12, color: "rgba(28,26,20,.45)", marginTop: 40 }}>Click to feed the bee</p>
          <button onClick={onEnter} style={{ marginTop: 28, fontFamily: SANS, fontWeight: 500, fontSize: 13, color: C.cream, background: C.deep, border: "none", padding: "15px 40px", transition: `background .6s ${EASE}` }}
            onMouseEnter={(e) => (e.currentTarget.style.background = C.sage)} onMouseLeave={(e) => (e.currentTarget.style.background = C.deep)}>
            Begin simulation
          </button>
        </div>
      </div>
    </section>
  );
}

/* ───────────── 2. intro with rotating label ───────────── */
const WORDS = ["Diagnose", "Debrief", "Listen", "Examine"];
function RotatingLabel() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % WORDS.length), 2600);
    return () => clearInterval(t);
  }, []);
  const dash = <i style={{ width: 16, height: 1, background: C.deep, display: "block" }} />;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14, justifySelf: "center" }}>
      {dash}
      <div style={{ overflow: "hidden", background: C.paper, padding: "28px 38px", minWidth: 230, textAlign: "center" }}>
        <div key={i} style={{ fontFamily: SERIF, fontSize: "1.6rem", letterSpacing: "-0.01em", color: C.deep, animation: `ms-in 1.2s ${EASE}` }}>{WORDS[i]}</div>
      </div>
      {dash}
    </div>
  );
}

function Intro() {
  return (
    <section className="ms-intro" style={{ minHeight: "100vh", alignItems: "center", gap: "6vw", padding: "16vh 7vw", background: C.cream }}>
      <div>
        <Lines lines={["Medicine begins", "with listening."]} style={{ ...H, fontSize: "clamp(2.6rem,6.2vw,6.4rem)" }} />
        <Lines delay={0.4} style={BODY} lines={["You meet a patient. You ask, you wait,", "you order, you decide. The simulator", "answers only in symptoms, never in hints."]} />
      </div>
      <RotatingLabel />
    </section>
  );
}

/* ───────────── 3. statement: words light up as you scroll ───────────── */
const STATEMENT = "Every patient is a question waiting to be asked. The answer begins when you learn to listen.".split(" ");
function Statement() {
  const words = useRef();
  const ref = useScrub((p) => {
    const n = STATEMENT.length;
    const t = clamp((p - 0.08) / 0.8) * (n + 3);
    [...words.current.children].forEach((w, i) => (w.style.opacity = 0.16 + 0.84 * clamp((t - i) / 3)));
  });
  return (
    <section ref={ref} style={{ height: "320vh", position: "relative" }}>
      <div style={{ position: "sticky", top: 0, height: "100vh", overflow: "hidden", display: "flex", alignItems: "center", padding: "0 7vw" }}>
        <div style={{ position: "absolute", inset: 0, backgroundImage: `url(${BGS})`, backgroundSize: "cover", backgroundPosition: "15% 75%", transform: "scale(1.25)" }} />
        <div style={{ position: "absolute", inset: 0, background: "rgba(20,30,22,.62)" }} />
        <p ref={words} style={{ position: "relative", maxWidth: "16em", fontFamily: SERIF, fontSize: "clamp(2.2rem,5.4vw,5.6rem)", lineHeight: 1.08, letterSpacing: "-0.03em", color: C.cream }}>
          {STATEMENT.map((w, i) => <span key={i} style={{ opacity: 0.16 }}>{w}{" "}</span>)}
        </p>
      </div>
    </section>
  );
}

/* ───────────── 4. gallery: vertical scroll becomes horizontal travel (+ real drag) ───────────── */
const CASES = [
  { n: "1", t: "Acute chest pain", s: "Cardiology", d: "35 min", r: "Triage, ECG, diagnose", pos: "62% 40%" },
  { n: "2", t: "Breathless at night", s: "Pulmonology", d: "30 min", r: "History, interpret, treat", pos: "20% 60%" },
  { n: "3", t: "The silent child", s: "Paediatrics", d: "40 min", r: "Examine, escalate", pos: "85% 30%" },
  { n: "4", t: "Third trimester bleed", s: "OB/GYN", d: "25 min", r: "Stabilise, decide", pos: "45% 80%" },
  { n: "5", t: "Sudden weakness", s: "Neurology", d: "35 min", r: "Localise, order, debrief", pos: "10% 20%" },
];
function Gallery() {
  const track = useRef(), bar = useRef(), drag = useRef(null);
  const [h, setH] = useState("420vh");
  useEffect(() => {
    const m = () => setH(track.current.scrollWidth - innerWidth + innerHeight);
    m(); addEventListener("resize", m);
    return () => removeEventListener("resize", m);
  }, []);
  const ref = useScrub((p) => {
    if (!track.current) return;
    track.current.style.transform = `translate3d(${-p * (track.current.scrollWidth - innerWidth)}px,0,0)`;
    bar.current.style.transform = `scaleX(${p})`;
  });
  const move = (e) => {
    if (drag.current == null) return;
    const dx = e.clientX - drag.current; drag.current = e.clientX;
    lenis ? lenis.scrollTo(lenis.scroll - dx * 1.4, { immediate: true }) : scrollBy(0, -dx * 1.4);
  };
  return (
    <section ref={ref} style={{ height: h, position: "relative", background: C.cream }}>
      <div data-cursor="drag" style={{ position: "sticky", top: 0, height: "100vh", overflow: "hidden", touchAction: "pan-y", userSelect: "none" }}
        onPointerDown={(e) => (drag.current = e.clientX)} onPointerMove={move} onPointerUp={() => (drag.current = null)} onPointerLeave={() => (drag.current = null)}>
        <Lines lines={["Selected cases"]} style={{ ...H, fontSize: "clamp(1.4rem,2.2vw,2rem)", position: "absolute", top: "13vh", left: "7vw", zIndex: 2 }} />
        <div ref={track} style={{ display: "flex", alignItems: "center", height: "100%", padding: "0 7vw", width: "max-content", willChange: "transform" }}>
          {CASES.map((c) => (
            <article key={c.n} style={{ width: "min(62vw,900px)", marginRight: "4vw", flexShrink: 0 }}>
              <div style={{ aspectRatio: "16/10", overflow: "hidden", background: "#d9d2c3" }}>
                <div style={{ width: "100%", height: "100%", backgroundImage: `url(${BG})`, backgroundSize: "260%", backgroundPosition: c.pos, transition: `transform 2s ${EASE}` }}
                  onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.04)")} onMouseLeave={(e) => (e.currentTarget.style.transform = "none")} />
              </div>
              <div className="ms-meta" style={{ display: "grid", gridTemplateColumns: "2rem 1.6fr 1fr .7fr 1.4fr", gap: 16, marginTop: 18, fontFamily: SANS, fontSize: 11, fontWeight: 300, color: "rgba(28,26,20,.7)" }}>
                <span>{c.n}</span><span style={{ color: C.ink, fontWeight: 400 }}>{c.t}</span><span>{c.s}</span><span>{c.d}</span><span>{c.r}</span>
              </div>
            </article>
          ))}
        </div>
        <div style={{ position: "absolute", left: "7vw", right: "7vw", bottom: "7vh", height: 1, background: "rgba(28,26,20,.12)" }}>
          <div ref={bar} style={{ height: "100%", background: C.sage, transformOrigin: "left" }} />
        </div>
      </div>
    </section>
  );
}

/* ───────────── 5. close ───────────── */
function Close({ onEnter }) {
  return (
    <section style={{ minHeight: "100vh", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", textAlign: "center", padding: "12vh 7vw", background: C.cream, position: "relative" }}>
      <Lines lines={["Ready when", "you are."]} style={{ ...H, fontSize: "clamp(3.2rem,9vw,9.5rem)" }} />
      <button onClick={onEnter} style={{ marginTop: 56, fontFamily: SANS, fontWeight: 500, fontSize: 13, color: C.cream, background: C.deep, border: "none", padding: "17px 56px", transition: `background .6s ${EASE}` }}
        onMouseEnter={(e) => (e.currentTarget.style.background = C.sage)} onMouseLeave={(e) => (e.currentTarget.style.background = C.deep)}>
        Begin simulation
      </button>
      <p style={{ marginTop: 18, fontFamily: SANS, fontWeight: 300, fontSize: 12, color: "rgba(28,26,20,.4)" }}>Free to explore. No account needed.</p>
      <div style={{ position: "absolute", bottom: 24, left: "4vw", right: "4vw", display: "flex", justifyContent: "space-between", fontFamily: SANS, fontSize: 11, fontWeight: 300, color: "rgba(28,26,20,.35)" }}>
        <span>MediSim 2026</span><span>Made for Indian medical students</span>
      </div>
    </section>
  );
}

/* ───────────── root ───────────── */
export default function LandingPage({ onEnter }) {
  const [ready, setReady] = useState(false);
  const go = useCallback(() => onEnter && onEnter(), [onEnter]);

  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf;
    if (!reduce) {
      lenis = new Lenis({ lerp: 0.075, wheelMultiplier: 0.9 }); // lower lerp = heavier, calmer
      const tick = (t) => (lenis.raf(t), (raf = requestAnimationFrame(tick)));
      raf = requestAnimationFrame(tick);
    }
    const emit = () => subs.forEach((f) => f());
    addEventListener("scroll", emit, { passive: true });
    return () => { cancelAnimationFrame(raf); removeEventListener("scroll", emit); lenis?.destroy(); lenis = null; };
  }, []);

  return (
    <div style={{ background: C.cream, color: C.ink }}>
      <style>{CSS}</style>
      {!ready && <Loader onDone={() => setReady(true)} />}
      {ready && (
        <>
          <Cursor />
          <Bee />
          <Nav onEnter={go} />
          <Hero onEnter={go} />
          <Intro />
          <Statement />
          <Gallery />
          <Close onEnter={go} />
        </>
      )}
    </div>
  );
} 