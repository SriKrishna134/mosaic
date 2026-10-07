import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import FragmentWizard from "../components/FragmentWizard";
import { Shell, Lines, Scramble, Brand, leave, C, FRAG, ON, DEEP, SERIF, MONO, EASE, tileBg } from "../lib/motion";

/**
 * Walks the user through generating all 4 fragments, one at a time.
 *
 * THE ARROW TRANSITION (<Beat/>), replayed before *every* fragment:
 *
 *   keys fan out of a stack ─▶ the arrow draws from the active key ─▶ a packet rides it
 *   ─▶ the arrowhead lands ─▶ the matching vault slot floods with that fragment's colour
 *   ─▶ a ripple ─▶ "Make fragment n" appears
 *
 * Earlier rows stay behind as finished arrows, so the vault visibly fills up.
 * The four hex strings are decorative (Math.random) — they are NOT real key material.
 */

const hex = (n) => Array.from({ length: n }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");

const FX = `
.fx-head{display:flex;justify-content:space-between;align-items:center;gap:24px;padding:22px 4vw;font-size:13px}
.fx-bar{display:flex;gap:4px;width:min(260px,38vw)}
.fx-bar i{flex:1;height:4px;background:${C.line};overflow:hidden}
.fx-bar b{display:block;height:100%;transition:width 1.2s ${EASE}}

.fx-beat{width:min(920px,100%);transition:opacity .6s ${EASE},transform .8s ${EASE}}
.fx-beat.leaving{opacity:0;transform:translateY(-24px)}
.fx-grid{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(36px,1fr) minmax(0,1fr);row-gap:14px;align-items:stretch}

.fx-fan{animation:fx-fan 1.1s ${EASE} both}
@keyframes fx-fan{from{opacity:0;transform:translate(-8%,calc(var(--k)*112%)) rotate(var(--r))}to{opacity:1;transform:none}}

.fx-chip{display:flex;align-items:center;gap:14px;height:76px;padding:12px 16px 12px 12px;background:${C.bone};border:1px solid ${C.line};transition:border-color .6s,opacity .6s,box-shadow .6s}
.fx-chip.waiting{opacity:.5}
.fx-chip.active{border-color:var(--c);box-shadow:0 0 0 1px var(--c)}
.fx-swatch{flex:none;width:50px;height:50px;display:grid;place-items:center}
.fx-chipText{display:flex;flex-direction:column;gap:3px;min-width:0;font-size:13px}
.fx-chipText span:last-child{font-family:${MONO};font-size:11px;opacity:.6;white-space:nowrap;overflow:hidden;text-overflow:clip}
.fx-seal{margin-left:auto;font-size:11px;opacity:.55}

.fx-line{position:relative;display:flex;align-items:center;min-width:0}
.fx-draw,.fx-static,.fx-dots{position:absolute;left:0;right:10px;display:block}
.fx-draw{height:2px;transform-origin:left;animation:fx-draw .7s ${EASE} both}
.fx-static{height:1px;background:rgba(20,23,31,.28)}
.fx-dots{border-top:1px dotted rgba(20,23,31,.25)}
@keyframes fx-draw{from{transform:scaleX(0)}to{transform:none}}
.fx-arrow{position:absolute;right:0;top:50%;margin-top:-7px;animation:fx-pop .5s ${EASE} both}
.fx-arrow.still{animation:none;color:rgba(20,23,31,.4)}
@keyframes fx-pop{from{opacity:0;transform:scale(0)}to{opacity:1;transform:none}}
.fx-packet{position:absolute;top:50%;left:0;width:8px;height:8px;margin-top:-4px;border-radius:50%;animation:fx-packet .8s ease-in-out both}
@keyframes fx-packet{from{left:0;opacity:0}15%{opacity:1}85%{opacity:1}to{left:calc(100% - 18px);opacity:0}}

.fx-slotWrap{position:relative}
.fx-slot{position:relative;overflow:hidden;height:100%;min-height:76px;display:flex;align-items:center;padding:0 18px;border:1.5px dashed var(--c);transition:opacity .6s}
.fx-slot.waiting{opacity:.5}
.fx-slot.active,.fx-slot.sealed{border-style:solid}
.fx-lab{display:flex;flex-direction:column;gap:2px;font-size:13px}
.fx-lab small{font-size:11px;opacity:.65}
.fx-fill{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;gap:2px;padding:0 18px;font-size:13px;clip-path:inset(0)}
.fx-fill small{font-size:11px;opacity:.75}
.fx-fill.active{animation:fx-reveal .9s ${EASE} both}
@keyframes fx-reveal{from{clip-path:inset(100% 0 0 0)}to{clip-path:inset(0)}}
.fx-ripple{position:absolute;inset:0;border:1.5px solid;opacity:0;pointer-events:none;animation:fx-ripple 1s ${EASE} forwards}
@keyframes fx-ripple{from{opacity:.7;transform:scale(1)}to{opacity:0;transform:scale(1.18)}}

.fx-cta{margin-top:7vh;display:flex;align-items:center;gap:22px;flex-wrap:wrap}
.fx-wizhead{display:flex;align-items:center;gap:16px;margin-bottom:32px}
`;

const KeyIcon = ({ color }) => (
  <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
    <circle cx="7" cy="11" r="3.6" /><path d="M10.6 11H20M16.5 11v3.2M19.5 11v2.2" />
  </svg>
);
const Head = ({ color, ...p }) => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M3 1.5 10 7l-7 5.5" />
  </svg>
);

function Beat({ active, ciphers, leaving, onContinue }) {
  const first = active === 0;
  const T = (s) => (first ? s : s * 0.72); // later beats play a little quicker
  const o = first ? 0.7 : 0; // first beat waits for the page curtain
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setReady(true), (o + T(1.9)) * 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line
  }, []);

  return (
    <div className={`fx-beat${leaving ? " leaving" : ""}`}>
      <Lines as="h2" delay={first ? 0.9 : 0.1} lines={[`Fragment ${active + 1} gets`, "its own key."]}
        style={{ fontFamily: SERIF, fontWeight: 350, fontSize: "clamp(2rem,4.4vw,4rem)", lineHeight: 1.05, letterSpacing: "-0.03em", marginBottom: "6vh" }} />

      <div className="fx-grid" role="img" aria-label={`Key ${active + 1} is sealed to fragment ${active + 1}.`}>
        {FRAG.map((_, i) => {
          const st = i < active ? "sealed" : i === active ? "active" : "waiting";
          const c = FRAG[i];
          return (
            <Fragment key={i}>
              {/* key */}
              <div className="fx-fan" style={{ "--k": 1.5 - i, "--r": `${(i - 1.5) * 6}deg`, animationDelay: `${o + T(i * 0.1)}s`, animationDuration: `${T(1.1)}s` }}>
                <div className={`fx-chip ${st}`} style={{ "--c": c }}>
                  <div className="fx-swatch" style={tileBg(i)}><KeyIcon color={ON[i]} /></div>
                  <div className="fx-chipText">
                    <span>Key {i + 1}</span>
                    <Scramble text={ciphers[i]} delay={o + T(i * 0.1 + 0.3)} dur={T(900)} />
                  </div>
                  {st === "sealed" && <span className="fx-seal">Sealed</span>}
                </div>
              </div>

              {/* the arrow */}
              <div className="fx-line">
                {st === "active" && (
                  <>
                    <i className="fx-draw" style={{ background: c, animationDelay: `${o + T(0.7)}s`, animationDuration: `${T(0.7)}s` }} />
                    <b className="fx-packet" style={{ background: c, animationDelay: `${o + T(1.15)}s`, animationDuration: `${T(0.8)}s` }} />
                    <Head className="fx-arrow" color={c} style={{ animationDelay: `${o + T(1.4)}s` }} />
                  </>
                )}
                {st === "sealed" && (<><i className="fx-static" /><Head className="fx-arrow still" color="currentColor" /></>)}
                {st === "waiting" && <i className="fx-dots" />}
              </div>

              {/* the slot it lands in */}
              <div className="fx-slotWrap">
                {st === "active" && <span className="fx-ripple" style={{ borderColor: c, animationDelay: `${o + T(1.7)}s` }} />}
                <div className={`fx-slot ${st}`} style={{ "--c": c }}>
                  <div className="fx-lab">
                    <span>Fragment {i + 1}</span>
                    <small>{st === "sealed" ? "Done" : st === "active" ? "Next up" : "Waiting"}</small>
                  </div>
                  {st !== "waiting" && (
                    <div className={`fx-fill ${st}`} aria-hidden="true"
                      style={{ ...tileBg(i), color: ON[i], animationDelay: `${o + T(1.5)}s`, animationDuration: `${T(0.9)}s` }}>
                      <span>Fragment {i + 1}</span>
                      <small>{st === "sealed" ? "Done" : "Ready to make"}</small>
                    </div>
                  )}
                </div>
              </div>
            </Fragment>
          );
        })}
      </div>

      <div className="fx-cta mo-rise" style={{ animationDelay: `${o + T(1.9)}s`, animationDuration: `${T(1)}s` }}>
        <button className="mo-btn" onClick={onContinue} disabled={!ready || leaving} style={{ "--fill": DEEP[active] }}>
          Make fragment {active + 1}
        </button>
        <span style={{ fontSize: 13, opacity: 0.6 }}>Key {active + 1} seals this fragment and no other.</span>
      </div>
    </div>
  );
}

export default function FragmentationFlow({ sessionId, fragments, setFragment, onAllFragmentsReady }) {
  const [active, setActive] = useState(0);
  const [showIntro, setShowIntro] = useState(true);
  const [leaving, setLeaving] = useState(false);
  const ciphers = useMemo(() => [0, 1, 2, 3].map(() => hex(16)), []);
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);

  const handleComplete = (fragment) => {
    setFragment(active, fragment);
    if (active < 3) {
      setActive(active + 1);
      setShowIntro(true);
    } else {
      leave(onAllFragmentsReady);
    }
  };

  const proceed = () => {
    setLeaving(true);
    timer.current = setTimeout(() => { setShowIntro(false); setLeaving(false); }, 650);
  };

  return (
    <Shell>
      <style>{FX}</style>
      <section id="fragmentation-flow" style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
        <header className="fx-head">
          <Brand />
          <span>Fragment {active + 1} / 4</span>
          <div className="fx-bar" role="progressbar" aria-label="Fragments completed" aria-valuemin={0} aria-valuemax={4} aria-valuenow={active}>
            {FRAG.map((c, i) => (
              <i key={i}><b style={{ background: c, width: i < active ? "100%" : i === active ? "40%" : "0%" }} /></i>
            ))}
          </div>
        </header>

        <div style={{ flex: 1, display: "grid", placeItems: "center", padding: "2vh 5vw 10vh" }}>
          {showIntro ? (
            <Beat key={active} active={active} ciphers={ciphers} leaving={leaving} onContinue={proceed} />
          ) : (
            <div className="mo-rise" style={{ width: "min(720px,100%)" }}>
              <div className="fx-wizhead">
                <div style={{ ...tileBg(active), width: 40, height: 40 }} />
                <h2 style={{ fontFamily: SERIF, fontWeight: 350, fontSize: "clamp(1.6rem,3vw,2.4rem)", letterSpacing: "-0.03em" }}>Fragment {active + 1}</h2>
              </div>
              <FragmentWizard
                key={active} // forces a clean remount per fragment
                index={active}
                sessionId={sessionId}
                onComplete={handleComplete}
              />
            </div>
          )}
        </div>
      </section>
    </Shell>
  );
}