/**
 * MediSim Landing Page — medisim-landing.jsx
 * 
 * HOW TO USE IN App.jsx:
 * 1. Import at the top:
 *    import LandingPage from './medisim-landing.jsx';
 * 
 * 2. Add a new "landing" view state in App():
 *    const [view, setView] = useState("loading");
 * 
 * 3. In the useEffect that checks auth, if NO session:
 *    setView("landing");    <-- instead of or before "auth"
 * 
 * 4. In the render block, add:
 *    {view === "landing" && (
 *      <LandingPage onEnter={() => setView("auth")} />
 *    )}
 *
 * 5. Place pro1.png … pro5.png in your /public folder.
 *    The component will show them in the scroll sequence.
 */

import { useEffect, useRef, useState, useCallback } from "react";

/* ── Void particle background ─────────────────────────────────── */
function VoidParticles() {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let W = window.innerWidth;
    let H = window.innerHeight;
    canvas.width = W;
    canvas.height = H;

    const PARTICLES = Array.from({ length: 120 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: Math.random() * 0.8 + 0.2,
      speed: Math.random() * 0.18 + 0.04,
      angle: Math.random() * Math.PI * 2,
      opacity: Math.random() * 0.4 + 0.05,
    }));

    let raf;
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      PARTICLES.forEach(p => {
        p.x += Math.cos(p.angle) * p.speed;
        p.y += Math.sin(p.angle) * p.speed;
        if (p.x < 0) p.x = W;
        if (p.x > W) p.x = 0;
        if (p.y < 0) p.y = H;
        if (p.y > H) p.y = 0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(232,226,212,${p.opacity})`;
        ctx.fill();
      });
      raf = requestAnimationFrame(draw);
    };
    draw();

    const onResize = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = W;
      canvas.height = H;
    };
    window.addEventListener("resize", onResize);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", onResize); };
  }, []);
  return (
    <canvas ref={canvasRef} style={{
      position: "fixed", inset: 0, zIndex: 0,
      pointerEvents: "none", opacity: 0.7,
    }}/>
  );
}

/* ── Animated letter reveal ───────────────────────────────────── */
function SplitText({ text, className, style, delay = 0, tag = "div" }) {
  const Tag = tag;
  return (
    <Tag className={className} style={{ ...style, overflow: "hidden", display: "block" }}>
      {text.split("").map((char, i) => (
        <span key={i} style={{
          display: "inline-block",
          animation: `letterReveal 0.85s cubic-bezier(.22,.68,0,1.15) ${delay + i * 0.032}s both`,
          whiteSpace: char === " " ? "pre" : "normal",
        }}>
          {char}
        </span>
      ))}
    </Tag>
  );
}

/* ── Scroll-triggered section ─────────────────────────────────── */
function useScrollReveal(threshold = 0.2) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setVisible(true); } },
      { threshold }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return { ref, visible };
}

/* ── Spec accordion item ──────────────────────────────────────── */
function SpecItem({ num, title, body, delay = 0 }) {
  const [open, setOpen] = useState(false);
  const { ref, visible } = useScrollReveal(0.1);

  return (
    <div
      ref={ref}
      className={`landing-spec-item${open ? " open" : ""}`}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0)" : "translateY(20px)",
        transition: `opacity 0.6s ${delay}s ease, transform 0.6s ${delay}s ease`,
      }}
    >
      <button
        className="landing-spec-trigger"
        onClick={() => setOpen(o => !o)}
      >
        <span className="spec-num">{num}</span>
        <span className="spec-title">{title}</span>
        <span className="spec-arrow">+</span>
      </button>
      <div className="landing-spec-content">
        <p>{body}</p>
      </div>
    </div>
  );
}

/* ── Image section with parallax tint ────────────────────────── */
function ImageSection({ src, label, text, imgLeft = false }) {
  const { ref, visible } = useScrollReveal(0.15);
  return (
    <section className="landing-section" ref={ref} style={{ flexDirection: "row", gap: 0, padding: 0 }}>
      {/* Image half */}
      <div style={{
        flex: 1, height: "100%", overflow: "hidden", position: "relative",
        order: imgLeft ? 0 : 1,
      }}>
        <img
          src={src}
          alt={label}
          style={{
            width: "100%", height: "100%",
            objectFit: "cover", objectPosition: "center",
            filter: "brightness(0.38) contrast(1.12) saturate(0.6) grayscale(0.3)",
            transform: visible ? "scale(1)" : "scale(1.1)",
            transition: "transform 1.4s cubic-bezier(.22,.68,0,1.05)",
            display: "block",
          }}
        />
        {/* Blood-red scalpel overlay */}
        <div style={{
          position: "absolute", bottom: 0, left: 0, right: 0,
          height: 2, background: "var(--blood)",
          transform: visible ? "scaleX(1)" : "scaleX(0)",
          transformOrigin: imgLeft ? "left" : "right",
          transition: "transform 0.8s 0.6s ease",
        }}/>
        {/* Corner label */}
        <div style={{
          position: "absolute", top: 24, left: imgLeft ? 24 : undefined, right: imgLeft ? undefined : 24,
          fontFamily: "var(--mono)", fontSize: 9,
          color: "rgba(232,226,212,0.4)", letterSpacing: "0.18em",
          textTransform: "uppercase",
        }}>
          {label}
        </div>
      </div>

      {/* Text half */}
      <div style={{
        flex: 1, height: "100%",
        display: "flex", flexDirection: "column",
        justifyContent: "center", padding: "60px 56px",
        background: "var(--ground)",
        order: imgLeft ? 1 : 0,
        borderLeft: imgLeft ? "none" : "1px solid var(--bone-5)",
        borderRight: imgLeft ? "1px solid var(--bone-5)" : "none",
      }}>
        <div style={{
          opacity: visible ? 1 : 0,
          transform: visible ? "translateX(0)" : `translateX(${imgLeft ? "20px" : "-20px"})`,
          transition: "opacity 0.8s 0.35s ease, transform 0.8s 0.35s ease",
        }}>
          {text}
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   LANDING PAGE — MAIN COMPONENT
═══════════════════════════════════════════════════════════════════════ */
export default function LandingPage({ onEnter }) {
  const scrollRef = useRef(null);
  const [entered, setEntered] = useState(false);     // initial void animation done
  const [activeSection, setActiveSection] = useState(0);

  /* Void entry animation — 1.2s delay then reveal */
  useEffect(() => {
    const t = setTimeout(() => setEntered(true), 1200);
    return () => clearTimeout(t);
  }, []);

  /* Infinite scroll — when user scrolls past last section, loop back to top */
  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const { scrollTop, scrollHeight, clientHeight } = el;
    const totalSections = 8; // count your sections
    const sectionH = clientHeight;
    const currentSec = Math.round(scrollTop / sectionH);
    setActiveSection(currentSec);

    // Loop: if within 10px of bottom, snap back to top smoothly
    if (scrollTop + clientHeight >= scrollHeight - 10) {
      // brief pause then loop
      setTimeout(() => {
        if (el) el.scrollTo({ top: 0, behavior: "instant" });
      }, 300);
    }
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener("scroll", handleScroll, { passive: true });
    return () => el.removeEventListener("scroll", handleScroll);
  }, [handleScroll]);

  const specs = [
    {
      num: "01",
      title: "AI Patient Roleplay",
      body: "Every patient is a living, breathing simulation. The AI holds the full clinical history in context — and will only reveal what a real patient would know. No shortcuts. No easy outs.",
    },
    {
      num: "02",
      title: "Structured Examination Flow",
      body: "History → GPE → Head-to-Toe → Systemic Examination → Investigations → Diagnosis. Each stage gates the next. You cannot skip the percussion.",
    },
    {
      num: "03",
      title: "Evidence-Based Evaluation",
      body: "After you submit your final diagnosis, a senior clinical educator AI scores you on 4 axes: history quality, examination completeness, investigation selection, and diagnostic accuracy. SOCRATES compliance. EVERY criterion.",
    },
    {
      num: "04",
      title: "Long Case Sheet Generation",
      body: "After evaluation, a complete Medicine Long Case Sheet — formatted for Indian medical colleges — is generated and downloadable as a print-ready PDF. For your portfolio.",
    },
    {
      num: "05",
      title: "Clinical Image Library",
      body: "Zoomable, pannable clinical photographs. Auscultation sounds generated in real-time via the Web Audio API. ECG strips. Histopathology. Radiology. All available when you choose to examine.",
    },
    {
      num: "06",
      title: "9 Sections. 60+ Diagnoses.",
      body: "Abdomen. Respiratory. Cardiology. Nephrology. Hematology. Endocrine. Rheumatology. Nervous System. Miscellaneous. Built from the Davidson's Medicine Long Case framework.",
    },
  ];

  const imageSections = [
    {
      src: "/pro1.png",
      label: "interface / 001",
      text: (
        <>
          <div style={{ fontFamily: "var(--mono)", fontSize: 9, letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--bone-3)", marginBottom: 16 }}>
            Simulation Interface
          </div>
          <div style={{ fontFamily: "var(--condensed)", fontWeight: 900, fontSize: "clamp(32px, 5vw, 56px)", letterSpacing: "-0.03em", textTransform: "uppercase", color: "var(--bone)", lineHeight: 0.9, marginBottom: 20 }}>
            THE PATIENT<br />IS WAITING
          </div>
          <p style={{ fontFamily: "var(--serif)", fontStyle: "italic", fontSize: 15, color: "var(--bone-2)", lineHeight: 1.75 }}>
            A simulation so close to the real ward that you feel the discomfort of not knowing the answer.
          </p>
        </>
      ),
      imgLeft: false,
    },
    {
      src: "/pro2.png",
      label: "examination / 002",
      text: (
        <>
          <div style={{ fontFamily: "var(--mono)", fontSize: 9, letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--blood)", marginBottom: 16 }}>
            Physical Examination
          </div>
          <div style={{ fontFamily: "var(--condensed)", fontWeight: 900, fontSize: "clamp(32px, 5vw, 56px)", letterSpacing: "-0.03em", textTransform: "uppercase", color: "var(--bone)", lineHeight: 0.9, marginBottom: 20 }}>
            INSPECT.<br />PALPATE.<br />PERCUSS.
          </div>
          <p style={{ fontFamily: "var(--serif)", fontStyle: "italic", fontSize: 15, color: "var(--bone-2)", lineHeight: 1.75 }}>
            Clickable body diagram. Zoomable clinical photographs. Real auscultation sounds.
            Systematic. Unforgiving. Clinical.
          </p>
        </>
      ),
      imgLeft: true,
    },
    {
      src: "/pro3.png",
      label: "evaluation / 003",
      text: (
        <>
          <div style={{ fontFamily: "var(--mono)", fontSize: 9, letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--vital)", marginBottom: 16 }}>
            AI Evaluation
          </div>
          <div style={{ fontFamily: "var(--condensed)", fontWeight: 900, fontSize: "clamp(32px, 5vw, 56px)", letterSpacing: "-0.03em", textTransform: "uppercase", color: "var(--bone)", lineHeight: 0.9, marginBottom: 20 }}>
            YOUR GRADE.<br />YOUR TRUTH.
          </div>
          <p style={{ fontFamily: "var(--serif)", fontStyle: "italic", fontSize: 15, color: "var(--bone-2)", lineHeight: 1.75 }}>
            Scored across four axes. Strengths surfaced. Missed clues exposed.
            Learning points that stay with you at 3am in the ward.
          </p>
        </>
      ),
      imgLeft: false,
    },
    {
      src: "/pro4.png",
      label: "documentation / 004",
      text: (
        <>
          <div style={{ fontFamily: "var(--mono)", fontSize: 9, letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--bone-3)", marginBottom: 16 }}>
            Long Case Sheet
          </div>
          <div style={{ fontFamily: "var(--condensed)", fontWeight: 900, fontSize: "clamp(32px, 5vw, 56px)", letterSpacing: "-0.03em", textTransform: "uppercase", color: "var(--bone)", lineHeight: 0.9, marginBottom: 20 }}>
            PRINT.<br />PRESENT.<br />PASS.
          </div>
          <p style={{ fontFamily: "var(--serif)", fontStyle: "italic", fontSize: 15, color: "var(--bone-2)", lineHeight: 1.75 }}>
            AI writes the full Medicine Long Case Sheet after you complete the simulation.
            Download as print-ready PDF. Formatted for Indian medical colleges.
          </p>
        </>
      ),
      imgLeft: true,
    },
  ];

  return (
    <div className="landing-root" style={{ position: "fixed", inset: 0, zIndex: 999 }}>

      {/* Void background — always present */}
      <div style={{
        position: "fixed", inset: 0, zIndex: 0,
        background: "radial-gradient(ellipse at 50% 40%, #1a1610 0%, #0d0c0b 55%, #000 100%)",
      }}>
        {/* Radial blood pulse */}
        <div style={{
          position: "absolute", top: "50%", left: "50%",
          transform: "translate(-50%,-50%)",
          width: "60vw", height: "60vw",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(204,34,0,0.04) 0%, transparent 65%)",
          animation: "breathe 7s ease-in-out infinite",
          pointerEvents: "none",
        }}/>
      </div>

      <VoidParticles />

      {/* ── INITIAL ENTRY OVERLAY — sucks user in ── */}
      {!entered && (
        <div style={{
          position: "fixed", inset: 0, zIndex: 10,
          background: "#000",
          display: "flex", alignItems: "center", justifyContent: "center",
          animation: "fadeOut 0.6s 0.9s ease forwards",
        }}>
          <style>{`@keyframes fadeOut { to { opacity: 0; pointer-events: none; } }`}</style>
          {/* Pulsing wordmark in void */}
          <div style={{
            textAlign: "center",
            animation: "suckIn 0.7s cubic-bezier(.22,.68,0,1.15) both",
          }}>
            <div style={{
              fontFamily: "var(--condensed)",
              fontWeight: 900,
              fontSize: "clamp(60px, 14vw, 140px)",
              letterSpacing: "-0.06em",
              lineHeight: 0.88,
              textTransform: "uppercase",
              color: "var(--bone)",
              opacity: 0.9,
            }}>
              Medi<span style={{ color: "var(--blood)" }}>Sim</span>
            </div>
            <div style={{
              fontFamily: "var(--mono)",
              fontSize: 10, letterSpacing: "0.3em",
              textTransform: "uppercase", color: "var(--bone-4)",
              marginTop: 12,
            }}>
              Clinical Simulation Platform
            </div>
          </div>
        </div>
      )}

      {/* ── MAIN SCROLL CONTAINER ── */}
      <div
        ref={scrollRef}
        className="landing-scroll"
        style={{ position: "relative", zIndex: 1 }}
      >

        {/* ══ SECTION 0 — HERO ══ */}
        <section className="landing-section" style={{ justifyContent: "space-between", padding: "0 0 0 0" }}>
          {/* Thin top rule */}
          <div style={{
            position: "absolute", top: 0, left: 0, right: 0,
            height: 1, background: "var(--bone-5)",
          }}/>

          {/* Top bar */}
          <div style={{
            position: "absolute", top: 0, left: 0, right: 0,
            height: 52, display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "0 40px",
            borderBottom: "1px solid var(--bone-5)",
            background: "rgba(13,12,11,0.8)",
            backdropFilter: "blur(12px)",
            zIndex: 10,
          }}>
            <div style={{
              fontFamily: "var(--condensed)", fontWeight: 900,
              fontSize: 20, letterSpacing: "-0.04em", textTransform: "uppercase",
              color: "var(--bone)",
            }}>
              Medi<span style={{ color: "var(--blood)" }}>Sim</span>
            </div>
            <div style={{ fontFamily: "var(--mono)", fontSize: 9, color: "var(--bone-4)", letterSpacing: "0.18em", textTransform: "uppercase" }}>
              Clinical Simulation Platform
            </div>
            <button
              onClick={onEnter}
              style={{
                fontFamily: "var(--condensed)", fontWeight: 700,
                fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase",
                padding: "8px 20px", background: "var(--bone)",
                color: "var(--ground)", border: "none", cursor: "pointer",
                transition: "all 0.14s",
              }}
              onMouseEnter={e => { e.target.style.background = "var(--blood)"; e.target.style.color = "var(--bone)"; }}
              onMouseLeave={e => { e.target.style.background = "var(--bone)"; e.target.style.color = "var(--ground)"; }}
            >
              Enter →
            </button>
          </div>

          {/* BIG HERO TYPE */}
          <div style={{
            flex: 1, display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center",
            position: "relative",
          }}>
            {/* Horizontal cut marks */}
            <div style={{ position: "absolute", top: "28%", left: 0, right: 0, height: 1, background: "var(--bone-5)", opacity: 0.4 }}/>
            <div style={{ position: "absolute", bottom: "28%", left: 0, right: 0, height: 1, background: "var(--bone-5)", opacity: 0.4 }}/>

            {entered && (
              <div style={{ textAlign: "center", position: "relative", zIndex: 2, padding: "0 20px" }}>
                <SplitText
                  text="MEDISIM"
                  style={{
                    fontFamily: "var(--condensed)",
                    fontWeight: 900,
                    fontSize: "clamp(72px, 16vw, 200px)",
                    letterSpacing: "-0.06em",
                    lineHeight: 0.88,
                    textTransform: "uppercase",
                    color: "var(--bone)",
                  }}
                  delay={0.05}
                />
                {/* Blood underline — scalpel cut */}
                <div style={{
                  height: 3, background: "var(--blood)",
                  margin: "16px auto",
                  width: 0,
                  animation: "horizontalSlice 0.8s 1.2s ease forwards",
                }}/>
                <div style={{
                  fontFamily: "var(--serif)", fontStyle: "italic",
                  fontSize: "clamp(16px, 2.5vw, 24px)",
                  color: "var(--bone-2)", lineHeight: 1.4,
                  opacity: 0,
                  animation: "fadeUp 0.7s 1.6s ease forwards",
                }}>
                  Clinical Simulation. Indian Medical Standard.
                </div>

                {/* Scroll indicator */}
                <div style={{
                  marginTop: 56,
                  display: "flex", flexDirection: "column", alignItems: "center", gap: 10,
                  opacity: 0,
                  animation: "fadeUp 0.7s 2s ease forwards",
                }}>
                  <div style={{ fontFamily: "var(--mono)", fontSize: 8, letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--bone-4)" }}>
                    Scroll or click
                  </div>
                  {/* Pulsing scroll arrow */}
                  <div style={{
                    width: 24, height: 24,
                    borderRight: "1px solid var(--bone-4)",
                    borderBottom: "1px solid var(--bone-4)",
                    transform: "rotate(45deg)",
                    animation: "pulse 2s ease-in-out infinite",
                  }}/>
                </div>
              </div>
            )}
          </div>

          {/* Bottom strip — vital readout */}
          <div style={{
            position: "absolute", bottom: 0, left: 0, right: 0,
            height: 40,
            borderTop: "1px solid var(--bone-5)",
            display: "flex", alignItems: "center", padding: "0 40px",
            gap: 32,
            background: "rgba(13,12,11,0.7)",
          }}>
            {[
              { label: "Version", value: "2.0" },
              { label: "Cases", value: "60+" },
              { label: "Specialties", value: "9" },
              { label: "Standard", value: "MBBS/MD India" },
            ].map(item => (
              <div key={item.label} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <span style={{ fontFamily: "var(--mono)", fontSize: 9, color: "var(--bone-4)", letterSpacing: "0.12em", textTransform: "uppercase" }}>
                  {item.label}
                </span>
                <span style={{ fontFamily: "var(--mono)", fontSize: 9, color: "var(--bone-2)", letterSpacing: "0.08em" }}>
                  {item.value}
                </span>
              </div>
            ))}
            <div style={{ marginLeft: "auto", fontFamily: "var(--mono)", fontSize: 9, color: "var(--blood)", letterSpacing: "0.1em", animation: "pulse 3s ease-in-out infinite" }}>
              ● ACTIVE
            </div>
          </div>
        </section>

        {/* ══ SECTIONS 1-4 — IMAGE PANELS ══ */}
        {imageSections.map((sec, i) => (
          <ImageSection key={i} {...sec} />
        ))}

        {/* ══ SECTION 5 — SPEC DROPDOWN LIST ══ */}
        <section className="landing-section" style={{ justifyContent: "center", padding: "80px 0" }}>
          {/* Big heading */}
          <div style={{
            position: "absolute", top: "10%", left: 0, right: 0,
            textAlign: "center", zIndex: 2,
          }}>
            <div style={{
              fontFamily: "var(--mono)", fontSize: 9,
              letterSpacing: "0.22em", textTransform: "uppercase",
              color: "var(--bone-4)", marginBottom: 12,
            }}>
              What's inside
            </div>
            <div style={{
              fontFamily: "var(--condensed)", fontWeight: 900,
              fontSize: "clamp(36px, 7vw, 80px)",
              letterSpacing: "-0.04em", textTransform: "uppercase",
              color: "var(--bone)", lineHeight: 0.9,
            }}>
              THE SYSTEM
            </div>
          </div>

          {/* Spec list */}
          <div className="landing-spec-list" style={{ marginTop: 100 }}>
            {specs.map((s, i) => (
              <SpecItem key={s.num} {...s} delay={i * 0.07} />
            ))}
          </div>
        </section>

        {/* ══ SECTION 6 — CTA / LOOP BACK ══ */}
        <section className="landing-section" style={{ position: "relative" }}>
          {/* Void vignette */}
          <div style={{
            position: "absolute", inset: 0,
            background: "radial-gradient(ellipse at center, transparent 30%, rgba(0,0,0,0.9) 100%)",
            zIndex: 1, pointerEvents: "none",
          }}/>

          {/* Large quote */}
          <div style={{ position: "relative", zIndex: 2, textAlign: "center", padding: "0 48px", maxWidth: 900 }}>
            <div style={{
              fontFamily: "var(--serif)", fontStyle: "italic",
              fontSize: "clamp(22px, 4vw, 44px)",
              color: "var(--bone-2)", lineHeight: 1.35,
              letterSpacing: "-0.01em", marginBottom: 40,
            }}>
              "The best way to learn medicine is to see as many patients as possible.
              <br />MediSim is the next best thing."
            </div>
            <div style={{ fontFamily: "var(--mono)", fontSize: 9, color: "var(--bone-4)", letterSpacing: "0.2em", textTransform: "uppercase", marginBottom: 64 }}>
              — Built for MBBS/MD students, India
            </div>

            {/* CTA */}
            <div style={{ display: "flex", gap: 16, justifyContent: "center", flexWrap: "wrap" }}>
              <button
                onClick={onEnter}
                style={{
                  fontFamily: "var(--condensed)", fontWeight: 900,
                  fontSize: "clamp(14px, 2vw, 18px)",
                  letterSpacing: "0.08em", textTransform: "uppercase",
                  padding: "16px 48px",
                  background: "var(--bone)",
                  color: "var(--ground)",
                  border: "none", cursor: "pointer",
                  transition: "all 0.18s",
                  position: "relative", overflow: "hidden",
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.background = "var(--blood)";
                  e.currentTarget.style.color = "var(--bone)";
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.background = "var(--bone)";
                  e.currentTarget.style.color = "var(--ground)";
                }}
              >
                Begin Simulation
              </button>
              <button
                onClick={() => {
                  if (scrollRef.current) {
                    scrollRef.current.scrollTo({ top: 0, behavior: "smooth" });
                  }
                }}
                style={{
                  fontFamily: "var(--mono)", fontWeight: 400,
                  fontSize: 10, letterSpacing: "0.16em", textTransform: "uppercase",
                  padding: "16px 28px",
                  background: "transparent",
                  color: "var(--bone-3)",
                  border: "1px solid var(--bone-4)",
                  cursor: "pointer", transition: "all 0.14s",
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = "var(--bone-2)"; e.currentTarget.style.color = "var(--bone)"; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--bone-4)"; e.currentTarget.style.color = "var(--bone-3)"; }}
              >
                ↑ Back to top
              </button>
            </div>

            {/* Loop back hint */}
            <div style={{
              marginTop: 64, fontFamily: "var(--mono)", fontSize: 9,
              color: "var(--bone-5)", letterSpacing: "0.16em", textTransform: "uppercase",
            }}>
              Scroll to loop ∞
            </div>
          </div>

          {/* Blood line — bottom edge */}
          <div style={{
            position: "absolute", bottom: 0, left: 0, right: 0,
            height: 1, background: "var(--blood)", opacity: 0.4,
          }}/>
        </section>

      </div>

      {/* ── SIDE SECTION INDICATOR — right edge dots ── */}
      <div style={{
        position: "fixed", right: 20, top: "50%",
        transform: "translateY(-50%)",
        display: "flex", flexDirection: "column", gap: 10,
        zIndex: 50,
      }}>
        {Array.from({ length: 7 }).map((_, i) => (
          <div
            key={i}
            onClick={() => {
              if (scrollRef.current) {
                scrollRef.current.scrollTo({ top: i * window.innerHeight, behavior: "smooth" });
              }
            }}
            style={{
              width: i === activeSection ? 16 : 4,
              height: 4,
              background: i === activeSection ? "var(--blood)" : "var(--bone-4)",
              cursor: "pointer",
              transition: "all 0.3s cubic-bezier(.22,.68,0,1.15)",
            }}
          />
        ))}
      </div>

    </div>
  );
}