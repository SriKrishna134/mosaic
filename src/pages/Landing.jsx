/**
 * Landing.jsx — "woven" landing.
 *
 *   1. Hero      four slabs fly in from off-screen as you scroll and lock into one
 *                mosaic (the seams never close — nothing is ever whole)
 *   2. Statement words light up as you scroll; the mark's seams tighten with them
 *   3. Gallery   vertical scroll becomes horizontal travel through the four fragments (drag works too)
 *   4. Close
 *
 * Usage unchanged: <Landing onEnter={() => setView("fragmentation")} />
 */
import { useEffect, useRef, useState } from "react";
import { Shell, Lines, Mark, useScrub, getLenis, leave, C, FRAG, ON, SERIF, SANS, EASE, clamp, easeOut, tileBg } from "../lib/motion";

const H = { fontFamily: SERIF, fontWeight: 350, lineHeight: 1.02, letterSpacing: "-0.035em" };
const INTRO = 0.85; // wait for the page curtain to lift before the first reveal

const CSS = `
.ln-box{--w:min(46vh,38vw);position:absolute;right:8vw;top:calc(50% - var(--w)/2);width:var(--w);height:var(--w);will-change:transform}
.ln-slab{position:absolute;width:calc(50% - 3px);height:calc(50% - 3px);will-change:transform}
.ln-copy{position:absolute;left:7vw;top:50%;transform:translateY(-50%);width:min(52vw,720px)}
@media (max-width:800px){
  .ln-copy{top:13vh;transform:none;width:86vw}
  .ln-box{--w:min(34vh,62vw);right:auto;left:50%;margin-left:calc(var(--w)/-2);top:auto;bottom:7vh}
  .ln-tag{display:none}
}
`;

/* nav: nearly invisible, blends against whatever is behind it */
function Nav({ go }) {
  return (
    <nav style={{ position: "fixed", inset: "0 0 auto 0", zIndex: 80, display: "flex", justifyContent: "space-between", alignItems: "center",
      padding: "22px 4vw", fontSize: 12, color: "#fff", mixBlendMode: "difference", pointerEvents: "none" }}>
      <span style={{ fontWeight: 500, letterSpacing: ".14em" }}>MOSAIC</span>
      <span className="ln-tag">The password that exists nowhere whole</span>
      <button className="mo-link" onClick={go} style={{ pointerEvents: "auto", fontSize: 12 }}>Begin</button>
    </nav>
  );
}

/* ───────────── 1. hero ───────────── */
const START = [[-190, -140, -16], [170, -160, 13], [-150, 170, 10], [185, 150, -12]]; // x%, y% of own size, deg
function Hero({ go }) {
  const slabs = useRef([]), box = useRef(), copy = useRef(), cap = useRef();
  const ref = useScrub((p) => {
    // 0 → .55: slabs converge
    const e = easeOut(clamp(p / 0.55));
    slabs.current.forEach((el, i) => {
      const [x, y, r] = START[i];
      el.style.transform = `translate3d(${x * (1 - e)}%,${y * (1 - e)}%,0) rotate(${r * (1 - e)}deg)`;
    });
    // .5 → .9: the finished mosaic drifts to centre and grows
    const m = easeOut(clamp((p - 0.5) / 0.4));
    const b = box.current, w = b.offsetWidth;
    const dx = innerWidth / 2 - (b.offsetLeft + w / 2), dy = innerHeight / 2 - (b.offsetTop + w / 2);
    b.style.transform = `translate3d(${dx * m}px,${dy * m}px,0) scale(${1 + m * 0.45})`;
    // copy leaves, caption + CTA arrive
    copy.current.style.opacity = clamp(1 - (p - 0.35) / 0.2);
    copy.current.style.pointerEvents = p < 0.4 ? "auto" : "none";
    const c = clamp((p - 0.8) / 0.15);
    cap.current.style.opacity = c;
    cap.current.style.transform = `translateY(${(1 - c) * 24}px)`;
    cap.current.style.pointerEvents = c > 0.6 ? "auto" : "none";
  });
  return (
    <section ref={ref} style={{ height: "300vh", position: "relative" }}>
      <div style={{ position: "sticky", top: 0, height: "100vh", overflow: "hidden", background: C.paper }}>
        <div ref={box} className="ln-box">
          {START.map((_, i) => (
            <div key={i} ref={(el) => (slabs.current[i] = el)} className="ln-slab"
              style={{ ...tileBg(i), left: i % 2 ? "calc(50% + 3px)" : 0, top: i > 1 ? "calc(50% + 3px)" : 0 }} />
          ))}
        </div>

        <div ref={copy} className="ln-copy">
          <Lines as="h1" delay={INTRO} lines={["Your password", "isn't stored.", "It's woven."]} style={{ ...H, fontSize: "clamp(2.8rem,6.4vw,7rem)" }} />
          <Lines delay={INTRO + 0.5} lines={["Four fragments. Four independent keys. Nothing is ever whole until the moment you — and only you — bring them together."]}
            style={{ fontSize: "1rem", lineHeight: 1.7, opacity: 0.72, maxWidth: 420, marginTop: 32 }} />
          <div style={{ marginTop: 36 }}>
            <button className="mo-btn" onClick={go}>Begin fragmentation</button>
          </div>
          <Lines delay={INTRO + 0.9} lines={["Scroll slowly"]} style={{ fontSize: 12, opacity: 0.5, marginTop: 28 }} />
        </div>

        <div ref={cap} style={{ position: "absolute", left: 0, right: 0, bottom: "9vh", textAlign: "center", opacity: 0 }}>
          <p style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: "clamp(1.2rem,2vw,1.8rem)", letterSpacing: "-0.01em" }}>Whole nowhere. Whole only for you.</p>
          <button className="mo-btn" onClick={go} style={{ marginTop: 22 }}>Begin fragmentation</button>
        </div>
      </div>
    </section>
  );
}

/* ───────────── 2. statement ───────────── */
const STATEMENT = "Nothing here is ever whole. Four small pieces, each with its own key, and only you can bring them together.".split(" ");
function Statement() {
  const words = useRef(), mark = useRef();
  const ref = useScrub((p) => {
    const t = clamp((p - 0.08) / 0.8) * (STATEMENT.length + 3);
    [...words.current.children].forEach((w, i) => (w.style.opacity = 0.16 + 0.84 * clamp((t - i) / 3)));
    const k = 1 - clamp(p / 0.9);
    mark.current.style.gap = `${k * 22}px`;
    mark.current.style.transform = `rotate(${k * -60}deg)`;
  });
  return (
    <section ref={ref} style={{ height: "320vh", position: "relative", background: C.ink }}>
      <div style={{ position: "sticky", top: 0, height: "100vh", overflow: "hidden", display: "flex", alignItems: "center", padding: "0 7vw" }}>
        <p ref={words} style={{ maxWidth: "16em", fontFamily: SERIF, fontWeight: 350, fontSize: "clamp(2.2rem,5.4vw,5.6rem)", lineHeight: 1.1, letterSpacing: "-0.03em", color: C.bone }}>
          {STATEMENT.map((w, i) => <span key={i} style={{ opacity: 0.16 }}>{w}{" "}</span>)}
        </p>
        <Mark innerRef={mark} size={84} gap={22} style={{ position: "absolute", right: "7vw", bottom: "9vh", transition: "none" }} />
      </div>
    </section>
  );
}

/* ───────────── 3. gallery: vertical → horizontal, plus real drag ───────────── */
const PANELS = [
  ["Its own algorithm.", "Every fragment is generated a different way. There is no shared recipe to crack."],
  ["Its own key.", "Four independent keys. Learning one tells you nothing about the other three."],
  ["Its own schedule.", "Rotate any fragment whenever you like. The other three never change."],
  ["Woven only by you.", "The password exists the moment all four meet, and not a second before."],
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
    const l = getLenis();
    l ? l.scrollTo(l.scroll - dx * 1.4, { immediate: true }) : scrollBy(0, -dx * 1.4);
  };
  return (
    <section ref={ref} style={{ height: h, position: "relative" }}>
      <div data-cursor="drag" style={{ position: "sticky", top: 0, height: "100vh", overflow: "hidden", touchAction: "pan-y", userSelect: "none" }}
        onPointerDown={(e) => (drag.current = e.clientX)} onPointerMove={move} onPointerUp={() => (drag.current = null)} onPointerLeave={() => (drag.current = null)}>
        <Lines as="h2" lines={["Four fragments"]} style={{ ...H, fontSize: "clamp(1.6rem,2.6vw,2.4rem)", position: "absolute", top: "11vh", left: "7vw", zIndex: 2 }} />
        <div ref={track} style={{ display: "flex", alignItems: "center", height: "100%", padding: "6vh 7vw 0", width: "max-content", willChange: "transform" }}>
          {PANELS.map(([t, d], i) => (
            <article key={i} style={{ ...tileBg(i), color: ON[i], width: "min(62vw,640px)", height: "min(58vh,470px)", marginRight: "4vw", flexShrink: 0,
              padding: "clamp(20px,3vw,36px)", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <span style={{ fontSize: 13, fontWeight: 500 }}>Fragment {i + 1}</span>
              <div>
                <h3 style={{ fontFamily: SERIF, fontWeight: 350, fontSize: "clamp(1.8rem,3.4vw,3.2rem)", letterSpacing: "-0.03em", lineHeight: 1.05 }}>{t}</h3>
                <p style={{ fontSize: 14.5, lineHeight: 1.6, marginTop: 14, maxWidth: 340, opacity: 0.88 }}>{d}</p>
              </div>
            </article>
          ))}
        </div>
        <div style={{ position: "absolute", left: "7vw", right: "7vw", bottom: "7vh", height: 1, background: C.line }}>
          <div ref={bar} style={{ height: "100%", background: FRAG[1], transformOrigin: "left", transform: "scaleX(0)" }} />
        </div>
      </div>
    </section>
  );
}

/* ───────────── 4. close ───────────── */
function Close({ go }) {
  return (
    <section style={{ minHeight: "100vh", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", textAlign: "center", padding: "12vh 7vw", position: "relative" }}>
      <Mark size={72} gap={5} style={{ marginBottom: 44 }} />
      <Lines as="h2" lines={["Weave one", "yourself."]} style={{ ...H, fontSize: "clamp(3.2rem,9vw,9.5rem)" }} />
      <button className="mo-btn" onClick={go} style={{ marginTop: 52, padding: "18px 56px" }}>Begin fragmentation</button>
      <p style={{ marginTop: 18, fontSize: 12, opacity: 0.55 }}>No account needed to try the demo.</p>
    </section>
  );
}

export default function Landing({ onEnter }) {
  const go = () => leave(() => onEnter && onEnter());
  return (
    <Shell>
      <style>{CSS}</style>
      <div id="landing">
        <Nav go={go} />
        <Hero go={go} />
        <Statement />
        <Gallery />
        <Close go={go} />
      </div>
    </Shell>
  );
} 