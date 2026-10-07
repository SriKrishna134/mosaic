/**
 * MediSim — LandingPage.jsx  v4.0  "CONVULSION"
 *
 * Font stack: Playfair Display (display) + Space Grotesk (body) — loaded via @import
 * Color: cream #F0EBE1 · ink #1C1A14 · sage #3D5A3E · rust #C4562A
 *
 * Sections:
 *   0  Loader      — percentage counter, morphing word
 *   1  Hero        — massive overflow type, cursor blob, birds canvas
 *   2  Wipe        — full-screen dark color-wipe reveal
 *   3  Prologue    — italic manifesto quote fills viewport
 *   4  Horizontal  — LOCKED wheel-hijack horizontal panel scroll (5 panels)
 *   5  Cloud       — SVG clouds drift in on scroll entry
 *   6  Signal      — ECG dark section with live-draw SVG line
 *   7  Marquee     — scrolling ticker + stat counters
 *   8  CTA         — full-screen final call
 *
 * images: /public/img1.png … img5.png (described inline when missing)
 * No framer-motion. No GSAP. Pure React + requestAnimationFrame.
 *
 * App.jsx usage:
 *   import LandingPage from './LandingPage';
 *   {view === "landing" && <LandingPage onEnter={() => setView("auth")} />}
 */

import { useEffect, useRef, useState, useCallback } from "react";

/* ═══════════════════════════════════════════════════════
   FONT INJECTION
═══════════════════════════════════════════════════════ */
const FONTS = `
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;0,900;1,400;1,700&family=Space+Grotesk:wght@300;400;500;700&display=swap');
`;

/* ═══════════════════════════════════════════════════════
   GLOBAL CSS
═══════════════════════════════════════════════════════ */
const GLOBAL_CSS = `
  ${FONTS}
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  html { scroll-behavior: auto; }
  body { background: #F0EBE1; overflow-x: hidden; }
  ::selection { background: rgba(61,90,62,0.25); }

  @keyframes ms-blink { 0%,100%{opacity:1} 50%{opacity:0} }
  @keyframes ms-fadeUp { from{opacity:0;transform:translateY(40px)} to{opacity:1;transform:translateY(0)} }
  @keyframes ms-slideRight { from{transform:translateX(-100%)} to{transform:translateX(0)} }
  @keyframes ms-ticker { 0%{transform:translateX(0)} 100%{transform:translateX(-50%)} }
  @keyframes ms-cloudDrift { 0%{transform:translateX(-8%) translateY(10px) scale(0.92); opacity:0}
    30%{opacity:0.7} 100%{transform:translateX(0) translateY(0) scale(1); opacity:0.9} }
  @keyframes ms-cloudDriftR { 0%{transform:translateX(8%) translateY(10px) scale(0.92); opacity:0}
    30%{opacity:0.6} 100%{transform:translateX(0) translateY(0) scale(1); opacity:0.75} }
  @keyframes ms-ecgDraw { 0%{stroke-dashoffset:3200;opacity:0} 5%{opacity:1} 100%{stroke-dashoffset:0} }
  @keyframes ms-pulse { 0%,100%{transform:scale(1);opacity:0.7} 50%{transform:scale(1.04);opacity:1} }
  @keyframes ms-wipeIn { from{transform:scaleX(0)} to{transform:scaleX(1)} }
  @keyframes ms-blobMorph {
    0%{border-radius:60% 40% 30% 70% / 60% 30% 70% 40%}
    33%{border-radius:30% 60% 70% 40% / 50% 60% 30% 60%}
    66%{border-radius:40% 60% 50% 30% / 40% 50% 60% 50%}
    100%{border-radius:60% 40% 30% 70% / 60% 30% 70% 40%}
  }
  @keyframes ms-birdFlap {
    0%,100%{d:path("M0 0 Q-8 -5 -16 0 M0 0 Q8 -5 16 0")}
    50%{d:path("M0 0 Q-8 3 -16 0 M0 0 Q8 3 16 0")}
  }
  @keyframes ms-letterReveal {
    from{clip-path:inset(0 100% 0 0); opacity:0}
    to{clip-path:inset(0 0% 0 0); opacity:1}
  }
  @keyframes ms-counterUp { from{transform:translateY(100%)} to{transform:translateY(0%)} }
  @keyframes ms-rotate { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
  @keyframes ms-shimmer {
    0%{background-position:200% center}
    100%{background-position:-200% center}
  }

  .ms-char-reveal {
    display:inline-block;
    clip-path:inset(0 100% 0 0);
    opacity:0;
  }
  .ms-char-reveal.visible {
    animation: ms-letterReveal 0.7s cubic-bezier(.22,.68,0,1.2) forwards;
  }

  .ms-hover-link {
    position:relative;
    cursor:pointer;
    display:inline-block;
  }
  .ms-hover-link::after {
    content:'';
    position:absolute;
    bottom:-2px; left:0;
    width:0; height:1px;
    background:currentColor;
    transition:width 0.4s cubic-bezier(.22,.68,0,1.2);
  }
  .ms-hover-link:hover::after { width:100%; }

  .ms-cursor-blob {
    position:fixed;
    pointer-events:none;
    z-index:9998;
    mix-blend-mode:multiply;
    animation:ms-blobMorph 5s ease-in-out infinite;
    transition:width 0.4s ease, height 0.4s ease, background 0.4s ease;
  }
`;

/* ═══════════════════════════════════════════════════════
   CURSOR BLOB
═══════════════════════════════════════════════════════ */
function CursorBlob() {
  const blobRef = useRef(null);
  const pos = useRef({ x: -200, y: -200 });
  const current = useRef({ x: -200, y: -200 });
  const hovering = useRef(false);
  const raf = useRef(null);

  useEffect(() => {
    const onMove = (e) => { pos.current = { x: e.clientX, y: e.clientY }; };
    const onEnter = (e) => {
      if (e.target.tagName === 'BUTTON' || e.target.tagName === 'A' || e.target.closest('button') || e.target.closest('a')) {
        hovering.current = true;
        if (blobRef.current) {
          blobRef.current.style.width = '80px';
          blobRef.current.style.height = '80px';
          blobRef.current.style.background = 'rgba(196,86,42,0.25)';
        }
      }
    };
    const onLeave = () => {
      hovering.current = false;
      if (blobRef.current) {
        blobRef.current.style.width = '36px';
        blobRef.current.style.height = '36px';
        blobRef.current.style.background = 'rgba(61,90,62,0.18)';
      }
    };

    const animate = () => {
      current.current.x += (pos.current.x - current.current.x) * 0.1;
      current.current.y += (pos.current.y - current.current.y) * 0.1;
      if (blobRef.current) {
        blobRef.current.style.left = `${current.current.x}px`;
        blobRef.current.style.top = `${current.current.y}px`;
      }
      raf.current = requestAnimationFrame(animate);
    };
    animate();
    window.addEventListener('mousemove', onMove);
    document.addEventListener('mouseover', onEnter);
    document.addEventListener('mouseout', onLeave);
    return () => {
      cancelAnimationFrame(raf.current);
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseover', onEnter);
      document.removeEventListener('mouseout', onLeave);
    };
  }, []);

  return (
    <div
      ref={blobRef}
      className="ms-cursor-blob"
      style={{
        width: 36, height: 36,
        background: 'rgba(61,90,62,0.18)',
        transform: 'translate(-50%, -50%)',
      }}
    />
  );
}

/* ═══════════════════════════════════════════════════════
   BIRDS CANVAS
═══════════════════════════════════════════════════════ */
function BirdsCanvas({ active = true }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const ctx = c.getContext('2d');
    let W = c.width = window.innerWidth;
    let H = c.height = window.innerHeight;

    const flock = Array.from({ length: 22 }, (_, i) => ({
      x: -100 - Math.random() * W * 1.2,
      y: 60 + Math.random() * H * 0.42,
      vx: 0.5 + Math.random() * 0.9,
      vy: (Math.random() - 0.5) * 0.06,
      phase: Math.random() * Math.PI * 2,
      ps: 0.035 + Math.random() * 0.03,
      sz: 5 + Math.random() * 8,
      op: 0.18 + Math.random() * 0.4,
      delay: Math.random() * 300,
      tick: 0,
    }));

    let frame = 0, raf;
    const draw = () => {
      if (!active) { raf = requestAnimationFrame(draw); return; }
      ctx.clearRect(0, 0, W, H);
      frame++;
      flock.forEach(b => {
        if (b.tick++ < b.delay) return;
        b.x += b.vx; b.y += b.vy + Math.sin(frame * 0.008 + b.phase) * 0.05;
        b.phase += b.ps;
        if (b.x > W + 100) { b.x = -120 - Math.random() * 300; b.y = 40 + Math.random() * H * 0.45; b.vx = 0.4 + Math.random() * 0.9; }
        const w = Math.sin(b.phase) * b.sz * 0.75;
        ctx.save(); ctx.globalAlpha = b.op; ctx.strokeStyle = '#2a200a'; ctx.lineWidth = 1.1; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(b.x - b.sz, b.y - w);
        ctx.quadraticCurveTo(b.x - b.sz * 0.45, b.y, b.x, b.y);
        ctx.quadraticCurveTo(b.x + b.sz * 0.45, b.y, b.x + b.sz, b.y - w);
        ctx.stroke(); ctx.restore();
      });
      raf = requestAnimationFrame(draw);
    };
    draw();
    const onResize = () => { W = c.width = window.innerWidth; H = c.height = window.innerHeight; };
    window.addEventListener('resize', onResize);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); };
  }, [active]);

  return <canvas ref={ref} style={{ position:'fixed', inset:0, zIndex:3, pointerEvents:'none' }} />;
}

/* ═══════════════════════════════════════════════════════
   NOISE OVERLAY
═══════════════════════════════════════════════════════ */
function Noise() {
  return <div style={{
    position:'fixed', inset:0, zIndex:9990, pointerEvents:'none',
    backgroundImage:`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23n)' opacity='0.045'/%3E%3C/svg%3E")`,
    backgroundSize:'180px 180px', opacity:0.6,
  }} />;
}

/* ═══════════════════════════════════════════════════════
   SCROLL REVEAL HOOK
═══════════════════════════════════════════════════════ */
function useInView(threshold = 0.18) {
  const ref = useRef(null);
  const [vis, setVis] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const ob = new IntersectionObserver(([e]) => { if (e.isIntersecting) setVis(true); }, { threshold });
    ob.observe(el);
    return () => ob.disconnect();
  }, [threshold]);
  return { ref, vis };
}

/* ═══════════════════════════════════════════════════════
   STAGGERED WORD REVEAL
═══════════════════════════════════════════════════════ */
function WordReveal({ text, vis, delay = 0, style, className }) {
  return (
    <span className={className} style={{ ...style, display:'inline' }}>
      {text.split(' ').map((w, i) => (
        <span key={i} style={{ display:'inline-block', overflow:'hidden', verticalAlign:'bottom', marginRight:'0.22em' }}>
          <span style={{
            display:'inline-block',
            transform: vis ? 'translateY(0) skewY(0deg)' : 'translateY(110%) skewY(4deg)',
            opacity: vis ? 1 : 0,
            transition: `transform 0.8s cubic-bezier(.22,.68,0,1.15) ${delay + i * 0.08}s, opacity 0.5s ease ${delay + i * 0.08}s`,
          }}>{w}</span>
        </span>
      ))}
    </span>
  );
}

/* ═══════════════════════════════════════════════════════
   LOADER
═══════════════════════════════════════════════════════ */
const LOADER_WORDS = ['DIAGNOSIS', 'PROGNOSIS', 'TREATMENT', 'RECOVERY', 'MEDISIM'];
function Loader({ onDone }) {
  const [pct, setPct] = useState(0);
  const [wordIdx, setWordIdx] = useState(0);
  const [exit, setExit] = useState(false);

  useEffect(() => {
    let p = 0;
    const iv = setInterval(() => {
      p += p < 60 ? 2.8 : p < 88 ? 1.1 : 0.4;
      if (p >= 100) { p = 100; clearInterval(iv); setTimeout(() => setExit(true), 200); setTimeout(onDone, 800); }
      setPct(Math.floor(p));
      setWordIdx(Math.floor((p / 100) * (LOADER_WORDS.length - 1)));
    }, 24);
    return () => clearInterval(iv);
  }, [onDone]);

  return (
    <div style={{
      position:'fixed', inset:0, zIndex:99999, background:'#1C1A14',
      display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
      gap:0,
      opacity: exit ? 0 : 1, transform: exit ? 'translateY(-4px)' : 'none',
      transition:'opacity 0.7s ease, transform 0.7s ease',
      pointerEvents: exit ? 'none' : 'all',
    }}>
      <div style={{
        fontFamily:"'Playfair Display', serif",
        fontSize:'clamp(2.4rem, 8vw, 7rem)',
        fontWeight:900, fontStyle:'italic',
        color:'#F0EBE1', letterSpacing:'-0.04em',
        transition:'all 0.25s ease',
        marginBottom:32,
        background:'linear-gradient(90deg, #F0EBE1 0%, #C4562A 50%, #F0EBE1 100%)',
        backgroundSize:'200% auto',
        WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent',
        animation:'ms-shimmer 2s linear infinite',
      }}>
        {LOADER_WORDS[wordIdx]}
      </div>

      {/* Progress bar */}
      <div style={{ width:'min(320px, 60vw)', height:1, background:'rgba(240,235,225,0.1)', position:'relative' }}>
        <div style={{
          position:'absolute', top:0, left:0, height:'100%',
          width:`${pct}%`, background:'#3D5A3E',
          transition:'width 0.08s linear',
        }}/>
      </div>
      <div style={{
        marginTop:12,
        fontFamily:"'Space Grotesk', sans-serif",
        fontSize:11, letterSpacing:'0.3em', textTransform:'uppercase',
        color:'rgba(240,235,225,0.25)',
      }}>{pct}%</div>

      {/* Bottom text */}
      <div style={{
        position:'absolute', bottom:32,
        fontFamily:"'Playfair Display', serif", fontStyle:'italic',
        fontSize:'clamp(0.75rem, 2vw, 1rem)',
        color:'rgba(240,235,225,0.2)', letterSpacing:'0.05em',
      }}>the body speaks — learn to listen</div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   SECTION 0: HERO
═══════════════════════════════════════════════════════ */
function HeroSection({ onEnter }) {
  const [ready, setReady] = useState(false);
  const [mouseX, setMouseX] = useState(0);
  const [mouseY, setMouseY] = useState(0);

  useEffect(() => {
    setTimeout(() => setReady(true), 100);
    const onMouse = (e) => {
      setMouseX((e.clientX / window.innerWidth - 0.5) * 18);
      setMouseY((e.clientY / window.innerHeight - 0.5) * 10);
    };
    window.addEventListener('mousemove', onMouse);
    return () => window.removeEventListener('mousemove', onMouse);
  }, []);

  return (
    <section id="hero" style={{
      position:'relative', minHeight:'100vh', background:'#F0EBE1',
      display:'flex', flexDirection:'column', justifyContent:'flex-end',
      overflow:'hidden', padding:'0 7vw 8vh',
    }}>
      {/* Nav */}
      <nav style={{
        position:'absolute', top:0, left:0, right:0,
        padding:'28px 7vw', display:'flex', justifyContent:'space-between', alignItems:'center',
        zIndex:20,
      }}>
        <div style={{
          fontFamily:"'Playfair Display', serif", fontSize:15, letterSpacing:'0.06em',
          color:'#1C1A14', fontWeight:700,
        }}>MediSim</div>
        <div style={{ display:'flex', gap:36, alignItems:'center' }}>
          {['About','Features','Cases'].map(l => (
            <span key={l} className="ms-hover-link" style={{
              fontFamily:"'Space Grotesk', sans-serif",
              fontSize:12, letterSpacing:'0.18em', textTransform:'uppercase',
              color:'rgba(28,26,20,0.45)', fontWeight:500,
            }}>{l}</span>
          ))}
          <button onClick={onEnter} style={{
            fontFamily:"'Space Grotesk', sans-serif", fontWeight:700,
            fontSize:11, letterSpacing:'0.2em', textTransform:'uppercase',
            color:'#F0EBE1', background:'#1C1A14', border:'none',
            padding:'10px 22px', cursor:'pointer', borderRadius:0,
            transition:'background 0.3s',
          }}
          onMouseEnter={e=>e.currentTarget.style.background='#3D5A3E'}
          onMouseLeave={e=>e.currentTarget.style.background='#1C1A14'}
          >Begin →</button>
        </div>
      </nav>

      {/* Giant ghost M */}
      <div style={{
        position:'absolute', right:'-4vw', top:'50%',
        transform:`translateY(-50%) translate(${mouseX * 0.4}px, ${mouseY * 0.3}px)`,
        fontFamily:"'Playfair Display', serif", fontWeight:900,
        fontSize:'clamp(220px, 38vw, 480px)',
        color:'rgba(28,26,20,0.038)', lineHeight:1,
        userSelect:'none', pointerEvents:'none',
        transition:'transform 0.12s ease-out',
        letterSpacing:'-0.06em',
      }}>M</div>

      {/* Image panel — right floating */}
      <div style={{
        position:'absolute', right:'7vw', top:'50%',
        transform:`translateY(-50%) translate(${mouseX * 0.6}px, ${mouseY * 0.5}px)`,
        width:'min(38vw, 480px)', aspectRatio:'4/5',
        overflow:'hidden', borderRadius:0,
        opacity: ready ? 1 : 0,
        transition:'opacity 1.4s ease 0.4s, transform 0.12s ease-out',
        border:'1px solid rgba(28,26,20,0.07)',
      }}>
        <div style={{
          width:'100%', height:'100%', position:'relative',
          background:'linear-gradient(135deg,rgba(61,90,62,0.08),rgba(196,86,42,0.06))',
          display:'flex', alignItems:'center', justifyContent:'center',
        }}>
          <img src="/img1.png" alt="" style={{
            position:'absolute', inset:0, width:'100%', height:'100%',
            objectFit:'cover', filter:'saturate(0.6) brightness(0.9)',
          }} onError={e=>{e.target.style.display='none'}} />
          <span style={{
            fontFamily:"'Space Grotesk', sans-serif", fontSize:9,
            letterSpacing:'0.16em', textTransform:'uppercase',
            color:'rgba(28,26,20,0.2)', textAlign:'center', lineHeight:2,
          }}>img1.png<br/>Medical student at lamp-lit desk</span>
        </div>
        {/* Gradient veil over image bottom */}
        <div style={{
          position:'absolute', bottom:0, left:0, right:0, height:'40%',
          background:'linear-gradient(to top, #F0EBE1, transparent)',
        }}/>
      </div>

      {/* Main headline — overflowing left */}
      <div style={{ position:'relative', zIndex:10, maxWidth:'60vw' }}>
        <div style={{
          fontFamily:"'Space Grotesk', sans-serif",
          fontSize:10, letterSpacing:'0.3em', textTransform:'uppercase',
          color:'rgba(28,26,20,0.35)', marginBottom:20,
          display:'flex', alignItems:'center', gap:12,
          opacity: ready ? 1 : 0, transform: ready ? 'none' : 'translateY(10px)',
          transition:'opacity 0.7s ease 0.2s, transform 0.7s ease 0.2s',
        }}>
          <span style={{ display:'inline-block', width:28, height:1, background:'#3D5A3E' }}/>
          Clinical Simulation · India
        </div>

        <h1 style={{
          fontFamily:"'Playfair Display', serif",
          fontSize:'clamp(4.2rem, 10.5vw, 11.5rem)',
          lineHeight:0.92, letterSpacing:'-0.04em',
          color:'#1C1A14', fontWeight:900, margin:0,
        }}>
          <WordReveal text="The body" vis={ready} delay={0.3} style={{ display:'block' }} />
          <WordReveal text="speaks." vis={ready} delay={0.55}
            style={{ display:'block', fontStyle:'italic', color:'#3D5A3E', fontWeight:400 }} />
          <WordReveal text="Learn" vis={ready} delay={0.82} style={{ display:'block' }} />
          <WordReveal text="to listen." vis={ready} delay={1.06}
            style={{ display:'block', WebkitTextStroke:'2px #1C1A14', color:'transparent', fontWeight:900 }} />
        </h1>

        <div style={{
          marginTop:36, display:'flex', gap:20, alignItems:'center',
          opacity: ready ? 1 : 0, transform: ready ? 'none' : 'translateY(20px)',
          transition:'opacity 0.8s ease 1.6s, transform 0.8s ease 1.6s',
        }}>
          <button onClick={onEnter} style={{
            fontFamily:"'Space Grotesk', sans-serif", fontWeight:700,
            fontSize:12, letterSpacing:'0.22em', textTransform:'uppercase',
            color:'#F0EBE1', background:'#1C1A14', border:'none',
            padding:'16px 44px', cursor:'pointer',
            transition:'all 0.35s cubic-bezier(.22,.68,0,1.2)',
            position:'relative', overflow:'hidden',
          }}
          onMouseEnter={e=>{e.currentTarget.style.background='#3D5A3E'; e.currentTarget.style.transform='translateY(-2px) scale(1.01)';}}
          onMouseLeave={e=>{e.currentTarget.style.background='#1C1A14'; e.currentTarget.style.transform='none';}}
          >
            Begin Simulation
          </button>
          <span style={{
            fontFamily:"'Space Grotesk', sans-serif", fontSize:11,
            color:'rgba(28,26,20,0.3)', letterSpacing:'0.1em',
          }}>No account required</span>
        </div>
      </div>

      {/* Scroll indicator */}
      <div style={{
        position:'absolute', bottom:32, left:'50%', transform:'translateX(-50%)',
        display:'flex', flexDirection:'column', alignItems:'center', gap:6,
        opacity: ready ? 1 : 0, transition:'opacity 0.8s ease 2.2s',
      }}>
        <span style={{
          fontFamily:"'Space Grotesk', sans-serif", fontSize:8,
          letterSpacing:'0.3em', textTransform:'uppercase',
          color:'rgba(28,26,20,0.28)', fontWeight:500,
        }}>Scroll</span>
        <div style={{ width:1, height:48,
          background:'linear-gradient(to bottom,rgba(28,26,20,0.3),transparent)',
          animation:'ms-pulse 2.2s ease-in-out infinite',
        }}/>
      </div>

      {/* Side vertical label */}
      <div style={{
        position:'absolute', left:0, top:'50%',
        transform:'translateY(-50%) rotate(-90deg)', transformOrigin:'center',
        fontFamily:"'Space Grotesk', sans-serif", fontSize:8,
        letterSpacing:'0.35em', textTransform:'uppercase',
        color:'rgba(28,26,20,0.18)', fontWeight:500, whiteSpace:'nowrap',
      }}>§ 001 — Hero</div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════
   WIPE TRANSITION BAND
═══════════════════════════════════════════════════════ */
function WipeBand({ fromColor, toColor, text }) {
  const { ref, vis } = useInView(0.3);
  return (
    <div ref={ref} style={{
      position:'relative', height:'18vh', overflow:'hidden',
      background: fromColor, display:'flex', alignItems:'center', justifyContent:'center',
    }}>
      {/* Sliding color fill */}
      <div style={{
        position:'absolute', inset:0, background:toColor,
        transformOrigin:'left center',
        animation: vis ? 'ms-wipeIn 1.1s cubic-bezier(.77,0,.18,1) forwards' : 'none',
      }}/>
      {vis && text && (
        <div style={{
          position:'relative', zIndex:2,
          fontFamily:"'Playfair Display', serif",
          fontSize:'clamp(0.8rem, 2.2vw, 1.6rem)',
          fontStyle:'italic', letterSpacing:'0.08em',
          color: toColor === '#1C1A14' ? '#F0EBE1' : '#1C1A14',
          opacity: vis ? 1 : 0, transition:'opacity 0.4s ease 0.8s',
        }}>{text}</div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════
   SECTION 1: PROLOGUE — Dark, full-height manifesto
═══════════════════════════════════════════════════════ */
function PrologueSection() {
  const { ref, vis } = useInView(0.2);
  return (
    <section ref={ref} id="prologue" style={{
      minHeight:'100vh', background:'#1C1A14',
      display:'flex', flexDirection:'column', justifyContent:'center',
      padding:'10vh 10vw', position:'relative', overflow:'hidden',
    }}>
      {/* Giant background text */}
      <div style={{
        position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center',
        fontFamily:"'Playfair Display', serif", fontWeight:900, fontSize:'clamp(120px,22vw,280px)',
        color:'rgba(240,235,225,0.025)', letterSpacing:'-0.06em',
        userSelect:'none', pointerEvents:'none', lineHeight:1,
      }}>TRUTH</div>

      {/* Section label */}
      <div style={{
        position:'absolute', left:0, top:'50%',
        transform:'translateY(-50%) rotate(-90deg)', transformOrigin:'center',
        fontFamily:"'Space Grotesk', sans-serif", fontSize:8,
        letterSpacing:'0.35em', textTransform:'uppercase',
        color:'rgba(240,235,225,0.1)', whiteSpace:'nowrap',
      }}>§ 002 — Prologue</div>

      <div style={{ maxWidth:860, position:'relative', zIndex:5 }}>
        {/* Kicker */}
        <div style={{
          fontFamily:"'Space Grotesk', sans-serif", fontSize:9,
          letterSpacing:'0.3em', textTransform:'uppercase',
          color:'rgba(240,235,225,0.3)', marginBottom:32,
          opacity: vis ? 1 : 0, transition:'opacity 0.6s ease 0.2s',
        }}>Manifesto</div>

        {/* The big quote */}
        <blockquote style={{
          fontFamily:"'Playfair Display', serif",
          fontSize:'clamp(2rem, 5vw, 5rem)',
          lineHeight:1.12, letterSpacing:'-0.025em',
          color:'#F0EBE1', fontWeight:400, fontStyle:'italic',
          margin:0,
        }}>
          <WordReveal text={`"Among these wards,`} vis={vis} delay={0.3} style={{ display:'block' }} />
          <WordReveal text="where each patient" vis={vis} delay={0.65}
            style={{ display:'block', color:'rgba(240,235,225,0.55)' }} />
          <WordReveal text="is a question" vis={vis} delay={1.0}
            style={{ display:'block' }} />
          <WordReveal text="waiting to be asked —" vis={vis} delay={1.35}
            style={{ display:'block', color:'rgba(240,235,225,0.55)' }} />
          <WordReveal text="medicine begins." vis={vis} delay={1.7}
            style={{ display:'block', color:'#C4562A', fontStyle:'normal', fontWeight:700 }} />
        </blockquote>

        {/* Divider line */}
        <div style={{
          marginTop:56, width: vis ? 60 : 0, height:1, background:'#3D5A3E',
          transition:'width 1s ease 2s',
        }}/>

        <div style={{
          marginTop:24,
          fontFamily:"'Space Grotesk', sans-serif",
          fontSize:11, letterSpacing:'0.18em', textTransform:'uppercase',
          color:'rgba(240,235,225,0.25)',
          opacity: vis ? 1 : 0, transition:'opacity 0.6s ease 2.2s',
        }}>Built for MBBS · MD students · India</div>
      </div>

      {/* Rust accent lines */}
      <div style={{
        position:'absolute', bottom:0, left:0, right:0,
        height:2, background:'linear-gradient(to right, #C4562A, transparent)',
        opacity:0.6,
      }}/>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════
   SECTION 2: HORIZONTAL SCROLL (WHEEL HIJACK)
   - locks body scroll
   - converts wheel delta → horizontal translation
   - unlocks when all panels scrolled through
═══════════════════════════════════════════════════════ */
const H_PANELS = [
  {
    num:'01', tag:'ENCOUNTER', bg:'#F0EBE1', textColor:'#1C1A14', accent:'#3D5A3E',
    title:'The Patient\nSpeaks',
    body:'A patient presents. Chief complaint: chest pain. You take history. The AI never breaks character — it speaks only in symptoms, never in clues.',
    img:null,
    imgLabel:'img2.png · Patient hand holding doctor\'s hand',
  },
  {
    num:'02', tag:'EXAMINE', bg:'#EDEAE0', textColor:'#1C1A14', accent:'#3D5A3E',
    title:'Order.\nInterpret.',
    body:'Request investigations. Read ECG traces. Interpret real MIT-BIH arrhythmia waveforms — not textbook diagrams. The data doesn\'t lie.',
    img:null,
    imgLabel:'img3.png · Anatomical heart on parchment',
  },
  {
    num:'03', tag:'DIAGNOSE', bg:'#1C1A14', textColor:'#F0EBE1', accent:'#C4562A',
    title:'Commit.\nFace Truth.',
    body:'Commit to a diagnosis. Face the debrief. See exactly where your reasoning diverged from the optimal clinical path.',
    img:null,
    imgLabel:'img4.png · Doctor silhouette in dark consultation',
  },
  {
    num:'04', tag:'DEBRIEF', bg:'#3D5A3E', textColor:'#F0EBE1', accent:'#F0EBE1',
    title:'Every Error\nTeaches.',
    body:'Forensic feedback on each decision. Weighted scoring. Time pressure. Build clinical intuition through repeated high-fidelity exposure.',
    img:null,
    imgLabel:'img5.png · ECG monitor green glow',
  },
  {
    num:'05', tag:'SPECIALTIES', bg:'#C4562A', textColor:'#F0EBE1', accent:'#F0EBE1',
    title:'9 Fields.\n60+ Cases.',
    body:'Cardiology. Emergency. OB/GYN. Paediatrics. Psychiatry. Surgery. Internal Medicine. Neurology. Pulmonology. Every case built to MBBS/MD standard.',
    img:null,
    imgLabel:null,
  },
];

function HorizontalSection() {
  const wrapRef = useRef(null);
  const trackRef = useRef(null);
  const [panelIdx, setPanelIdx] = useState(0);
  const [locked, setLocked] = useState(false);
  const [done, setDone] = useState(false);
  const xRef = useRef(0);
  const targetXRef = useRef(0);
  const rafRef = useRef(null);
  const PANEL_COUNT = H_PANELS.length;

  // Smooth lerp animation
  useEffect(() => {
    const lerp = () => {
      xRef.current += (targetXRef.current - xRef.current) * 0.09;
      if (trackRef.current) {
        trackRef.current.style.transform = `translateX(${xRef.current}px)`;
      }
      // Update active panel
      const vw = window.innerWidth;
      const idx = Math.round(-xRef.current / vw);
      setPanelIdx(Math.max(0, Math.min(PANEL_COUNT - 1, idx)));
      rafRef.current = requestAnimationFrame(lerp);
    };
    rafRef.current = requestAnimationFrame(lerp);
    return () => cancelAnimationFrame(rafRef.current);
  }, [PANEL_COUNT]);

  // Intersection observer — engage/disengage lock
  useEffect(() => {
    const el = wrapRef.current; if (!el) return;
    const ob = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !done) {
        setLocked(true);
      } else {
        setLocked(false);
      }
    }, { threshold: 0.85 });
    ob.observe(el);
    return () => ob.disconnect();
  }, [done]);

  // Wheel hijack
  useEffect(() => {
    if (!locked) return;
    const onWheel = (e) => {
      e.preventDefault();
      const vw = window.innerWidth;
      const maxX = -(PANEL_COUNT - 1) * vw;
      targetXRef.current = Math.max(maxX, Math.min(0, targetXRef.current - e.deltaY * 1.2));

      // Check if we've reached the end
      if (targetXRef.current <= maxX + 20) {
        // Allow next scroll to disengage
        const idx = PANEL_COUNT - 1;
        if (panelIdx >= idx) {
          setDone(true);
          setLocked(false);
        }
      }
      // Check if back at start and scrolling up
      if (targetXRef.current >= -10 && e.deltaY < 0) {
        setLocked(false);
      }
    };
    window.addEventListener('wheel', onWheel, { passive: false });
    return () => window.removeEventListener('wheel', onWheel);
  }, [locked, PANEL_COUNT, panelIdx]);

  return (
    <section
      ref={wrapRef}
      id="horizontal"
      style={{
        position:'relative',
        height:'100vh',
        overflow:'hidden',
        background: H_PANELS[panelIdx].bg,
        transition:'background 0.8s ease',
      }}
    >
      {/* Section label */}
      <div style={{
        position:'absolute', left:0, top:'50%',
        transform:'translateY(-50%) rotate(-90deg)', transformOrigin:'center',
        fontFamily:"'Space Grotesk', sans-serif", fontSize:8,
        letterSpacing:'0.35em', textTransform:'uppercase',
        color: panelIdx >= 2 ? 'rgba(240,235,225,0.15)' : 'rgba(28,26,20,0.15)',
        whiteSpace:'nowrap', zIndex:20,
      }}>§ 003 — Methodology</div>

      {/* Scrolling track */}
      <div ref={trackRef} style={{
        display:'flex', width:`${PANEL_COUNT * 100}vw`,
        height:'100%', willChange:'transform',
        transform:'translateX(0)',
      }}>
        {H_PANELS.map((p, i) => (
          <div key={i} style={{
            flexShrink:0, width:'100vw', height:'100vh',
            background: p.bg,
            display:'grid', gridTemplateColumns:'1fr 1fr',
            position:'relative', overflow:'hidden',
          }}>
            {/* Left — text */}
            <div style={{
              display:'flex', flexDirection:'column', justifyContent:'center',
              padding:'0 7vw', position:'relative', zIndex:5,
            }}>
              <div style={{
                fontFamily:"'Space Grotesk', sans-serif",
                fontSize:9, letterSpacing:'0.3em', textTransform:'uppercase',
                color: p.accent, marginBottom:20, fontWeight:700,
                display:'flex', alignItems:'center', gap:10,
              }}>
                <span style={{ fontFamily:"'Playfair Display', serif", fontSize:'2rem', fontWeight:900, letterSpacing:0, color: p.textColor, opacity:0.12 }}>{p.num}</span>
                <span>— {p.tag}</span>
              </div>

              <h2 style={{
                fontFamily:"'Playfair Display', serif",
                fontSize:'clamp(2.6rem, 5.5vw, 6rem)',
                lineHeight:0.95, letterSpacing:'-0.04em',
                color: p.textColor, fontWeight:900,
                margin:'0 0 28px', whiteSpace:'pre-line',
              }}>{p.title}</h2>

              <p style={{
                fontFamily:"'Space Grotesk', sans-serif",
                fontSize:'clamp(0.85rem, 1.5vw, 1.05rem)',
                lineHeight:1.7, color: p.textColor, opacity:0.6,
                maxWidth:380, fontWeight:300,
              }}>{p.body}</p>
            </div>

            {/* Right — image */}
            <div style={{
              position:'relative', overflow:'hidden',
              background: p.textColor === '#F0EBE1'
                ? 'rgba(240,235,225,0.05)' : 'rgba(28,26,20,0.04)',
            }}>
              <div style={{
                position:'absolute', inset:0,
                background:`linear-gradient(135deg, ${p.accent}18, transparent)`,
              }}/>
              {p.imgLabel && (
                <div style={{
                  position:'absolute', inset:0,
                  display:'flex', alignItems:'center', justifyContent:'center',
                }}>
                  <span style={{
                    fontFamily:"'Space Grotesk', sans-serif", fontSize:9,
                    letterSpacing:'0.16em', textTransform:'uppercase',
                    color: p.textColor, opacity:0.2, textAlign:'center', lineHeight:2,
                  }}>{p.imgLabel}</span>
                </div>
              )}
              <img src={`/img${i+1}.png`} alt="" style={{
                position:'absolute', inset:0, width:'100%', height:'100%',
                objectFit:'cover', opacity:0.8,
                filter: p.bg === '#1C1A14' ? 'brightness(0.5)' : 'saturate(0.55) brightness(0.95)',
              }} onError={e=>{e.target.style.display='none'}} />
              {/* Gradient over image */}
              <div style={{
                position:'absolute', inset:0,
                background:`linear-gradient(to right, ${p.bg} 0%, transparent 30%)`,
              }}/>
            </div>

            {/* Giant ghost number */}
            <div style={{
              position:'absolute', right:'-2vw', bottom:'-8vh',
              fontFamily:"'Playfair Display', serif", fontWeight:900,
              fontSize:'clamp(140px, 26vw, 320px)',
              color: p.textColor, opacity:0.03, lineHeight:1,
              userSelect:'none', pointerEvents:'none', letterSpacing:'-0.06em',
            }}>{p.num}</div>
          </div>
        ))}
      </div>

      {/* Progress bar bottom */}
      <div style={{
        position:'absolute', bottom:0, left:0, right:0, height:2,
        background:'rgba(28,26,20,0.08)',
      }}>
        <div style={{
          height:'100%',
          width:`${((panelIdx) / (PANEL_COUNT - 1)) * 100}%`,
          background: H_PANELS[panelIdx].accent,
          transition:'width 0.4s ease, background 0.8s ease',
        }}/>
      </div>

      {/* Panel counter */}
      <div style={{
        position:'absolute', right:'7vw', bottom:24,
        fontFamily:"'Playfair Display', serif",
        fontSize:'clamp(0.9rem, 2vw, 1.6rem)', fontWeight:700,
        color: panelIdx >= 2 ? 'rgba(240,235,225,0.4)' : 'rgba(28,26,20,0.25)',
        letterSpacing:'0.1em',
        transition:'color 0.5s',
      }}>
        {String(panelIdx + 1).padStart(2,'0')} / {String(PANEL_COUNT).padStart(2,'0')}
      </div>

      {/* Scroll hint */}
      {panelIdx < PANEL_COUNT - 1 && (
        <div style={{
          position:'absolute', bottom:18, left:'50%', transform:'translateX(-50%)',
          fontFamily:"'Space Grotesk', sans-serif", fontSize:8,
          letterSpacing:'0.3em', textTransform:'uppercase',
          color: panelIdx >= 2 ? 'rgba(240,235,225,0.2)' : 'rgba(28,26,20,0.2)',
        }}>scroll →</div>
      )}
      {panelIdx === PANEL_COUNT - 1 && (
        <div style={{
          position:'absolute', bottom:18, left:'50%', transform:'translateX(-50%)',
          fontFamily:"'Space Grotesk', sans-serif", fontSize:8,
          letterSpacing:'0.3em', textTransform:'uppercase',
          color:'rgba(240,235,225,0.35)',
        }}>continue ↓</div>
      )}
    </section>
  );
}

/* ═══════════════════════════════════════════════════════
   SECTION 3: CLOUDS + ANATOMY
═══════════════════════════════════════════════════════ */
function CloudSection() {
  const { ref, vis } = useInView(0.15);

  const Cloud = ({ style, delay = 0, right = false }) => (
    <div style={{
      position:'absolute',
      animation: vis
        ? `${right ? 'ms-cloudDriftR' : 'ms-cloudDrift'} 1.8s cubic-bezier(.22,.68,0,1) ${delay}s both`
        : 'none',
      ...style,
    }}>
      <svg viewBox="0 0 220 80" style={{ width:'100%', height:'auto' }}>
        <path d="M30 60 Q10 60 10 45 Q10 28 25 26 Q22 10 40 8 Q52 0 68 10 Q80 2 96 8 Q118 2 130 16 Q148 10 158 26 Q175 22 178 38 Q190 38 190 52 Q190 62 178 62 Q178 64 30 64 Z"
          fill="rgba(240,235,225,0.7)" />
      </svg>
    </div>
  );

  return (
    <section ref={ref} id="anatomy" style={{
      minHeight:'100vh', background:'#F0EBE1',
      position:'relative', overflow:'hidden',
      display:'flex', alignItems:'center', padding:'10vh 7vw',
    }}>
      {/* Clouds */}
      {vis && <>
        <Cloud delay={0} style={{ top:'8%', left:'10%', width:'min(280px,28vw)', opacity:0.85 }} />
        <Cloud delay={0.3} right style={{ top:'12%', right:'8%', width:'min(200px,20vw)', opacity:0.65 }} />
        <Cloud delay={0.6} style={{ top:'22%', left:'55%', width:'min(160px,16vw)', opacity:0.5 }} />
        <Cloud delay={0.9} right style={{ bottom:'18%', right:'15%', width:'min(240px,24vw)', opacity:0.6 }} />
        <Cloud delay={1.1} style={{ bottom:'12%', left:'5%', width:'min(180px,18vw)', opacity:0.5 }} />
      </>}

      {/* Ghost text */}
      <div style={{
        position:'absolute', bottom:'-6%', left:'-2%',
        fontFamily:"'Playfair Display', serif", fontWeight:900,
        fontSize:'clamp(80px, 16vw, 200px)',
        color:'rgba(61,90,62,0.05)', lineHeight:1,
        userSelect:'none', pointerEvents:'none',
        letterSpacing:'-0.05em', whiteSpace:'nowrap',
      }}>ANATOMY</div>

      {/* Side label */}
      <div style={{
        position:'absolute', left:0, top:'50%',
        transform:'translateY(-50%) rotate(-90deg)', transformOrigin:'center',
        fontFamily:"'Space Grotesk', sans-serif", fontSize:8,
        letterSpacing:'0.35em', textTransform:'uppercase',
        color:'rgba(28,26,20,0.12)', whiteSpace:'nowrap',
      }}>§ 004 — Architecture</div>

      <div style={{ position:'relative', zIndex:5, width:'100%' }}>
        <div style={{
          fontFamily:"'Space Grotesk', sans-serif", fontSize:9,
          letterSpacing:'0.3em', textTransform:'uppercase',
          color:'rgba(28,26,20,0.35)', marginBottom:24,
          opacity: vis ? 1 : 0, transition:'opacity 0.6s ease',
        }}>Architecture</div>

        <h2 style={{
          fontFamily:"'Playfair Display', serif",
          fontSize:'clamp(3rem, 7vw, 8rem)',
          lineHeight:0.92, letterSpacing:'-0.04em',
          color:'#1C1A14', fontWeight:900, margin:'0 0 16px',
        }}>
          <WordReveal text="Three acts." vis={vis} delay={0.2} style={{ display:'block' }} />
          <WordReveal text="One truth." vis={vis} delay={0.6}
            style={{ display:'block', fontStyle:'italic', fontWeight:400, color:'#3D5A3E' }} />
        </h2>

        <div style={{ width: vis ? 40 : 0, height:1, background:'#3D5A3E', transition:'width 1s ease 0.9s', marginBottom:56 }}/>

        <div style={{
          display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:'2px',
          maxWidth:800,
        }}>
          {[
            { num:'Ⅰ', t:'Encounter', d:'You meet the patient. Chief complaint. Vital history. The AI speaks only in symptoms — no hints, no scaffolding.' },
            { num:'Ⅱ', t:'Examine', d:'Order investigations. Read the ECG. Interpret lab reports. Diagnose from real waveforms, not textbook images.' },
            { num:'Ⅲ', t:'Diagnose', d:'Commit. Face the debrief. A forensic map of every fork where your reasoning diverged from the optimal path.' },
          ].map((p, i) => (
            <div key={i}
              style={{
                padding:'32px 28px', border:'1px solid rgba(28,26,20,0.07)',
                opacity: vis ? 1 : 0, transform: vis ? 'none' : 'translateY(30px)',
                transition:`opacity 0.7s ease ${0.9 + i * 0.18}s, transform 0.7s ease ${0.9 + i * 0.18}s`,
                cursor:'default', background:'rgba(255,255,255,0.5)',
                backdropFilter:'blur(8px)',
              }}
              onMouseEnter={e=>{
                e.currentTarget.style.background='rgba(61,90,62,0.07)';
                e.currentTarget.style.borderColor='rgba(61,90,62,0.2)';
                e.currentTarget.style.transform='translateY(-6px) rotate(-0.3deg)';
              }}
              onMouseLeave={e=>{
                e.currentTarget.style.background='rgba(255,255,255,0.5)';
                e.currentTarget.style.borderColor='rgba(28,26,20,0.07)';
                e.currentTarget.style.transform='none';
              }}
            >
              <div style={{
                fontFamily:"'Playfair Display', serif", fontSize:'3rem',
                color:'rgba(61,90,62,0.15)', lineHeight:1, marginBottom:16, fontWeight:700,
              }}>{p.num}</div>
              <div style={{
                fontFamily:"'Playfair Display', serif", fontSize:'1.25rem',
                color:'#1C1A14', fontWeight:700, marginBottom:10, letterSpacing:'-0.01em',
              }}>{p.t}</div>
              <div style={{
                fontFamily:"'Space Grotesk', sans-serif", fontSize:'0.88rem',
                lineHeight:1.65, color:'rgba(28,26,20,0.55)', fontWeight:300,
              }}>{p.d}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════
   SECTION 4: SIGNAL (dark ECG)
═══════════════════════════════════════════════════════ */
function SignalSection() {
  const { ref, vis } = useInView(0.2);
  return (
    <section ref={ref} id="signal" style={{
      minHeight:'100vh', background:'#0E0D08',
      position:'relative', overflow:'hidden',
      display:'flex', flexDirection:'column', justifyContent:'center',
      padding:'10vh 7vw',
    }}>
      {/* Gradient vignette */}
      <div style={{
        position:'absolute', inset:0, zIndex:1,
        background:'radial-gradient(ellipse at 20% 50%, rgba(61,90,62,0.08) 0%, transparent 70%)',
        pointerEvents:'none',
      }}/>

      {/* Side label */}
      <div style={{
        position:'absolute', left:0, top:'50%',
        transform:'translateY(-50%) rotate(-90deg)', transformOrigin:'center',
        fontFamily:"'Space Grotesk', sans-serif", fontSize:8,
        letterSpacing:'0.35em', textTransform:'uppercase',
        color:'rgba(240,235,225,0.08)', whiteSpace:'nowrap',
      }}>§ 005 — Signal</div>

      {/* ECG tracks */}
      <div style={{
        position:'absolute', bottom:0, left:0, right:0,
        height:'44%', overflow:'hidden', zIndex:2,
        opacity: vis ? 1 : 0, transition:'opacity 0.5s ease 0.6s',
      }}>
        {[
          { color:'#3D5A3E', offset:'0' },
          { color:'rgba(196,86,42,0.45)', offset:'100' },
          { color:'rgba(61,90,62,0.2)', offset:'200' },
        ].map((e, i) => (
          <svg key={i} style={{ display:'block', marginBottom:3 }}
            width="100%" height="44" viewBox="0 0 1200 44" preserveAspectRatio="none">
            <path
              d={`M0 22 L${e.offset} 22 L${120+parseInt(e.offset)} 22 L${138+parseInt(e.offset)} 3 L${156+parseInt(e.offset)} 42 L${172+parseInt(e.offset)} 8 L${188+parseInt(e.offset)} 36 L${205+parseInt(e.offset)} 22 L${350+parseInt(e.offset)} 22 L${370+parseInt(e.offset)} 22 L${388+parseInt(e.offset)} 3 L${406+parseInt(e.offset)} 42 L${422+parseInt(e.offset)} 8 L${438+parseInt(e.offset)} 36 L${454+parseInt(e.offset)} 22 L${600+parseInt(e.offset)} 22 L${618+parseInt(e.offset)} 22 L${636+parseInt(e.offset)} 3 L${654+parseInt(e.offset)} 42 L${670+parseInt(e.offset)} 8 L${686+parseInt(e.offset)} 36 L${702+parseInt(e.offset)} 22 L1200 22`}
              stroke={e.color} strokeWidth="1.3" fill="none" strokeLinecap="round"
              style={{
                strokeDasharray:3200,
                strokeDashoffset: vis ? 0 : 3200,
                transition:`stroke-dashoffset 3.5s ease ${0.8 + i*0.3}s`,
              }}
            />
          </svg>
        ))}
      </div>

      <div style={{ position:'relative', zIndex:5 }}>
        <div style={{
          fontFamily:"'Space Grotesk', sans-serif", fontSize:9,
          letterSpacing:'0.3em', textTransform:'uppercase',
          color:'rgba(61,90,62,0.6)', marginBottom:28,
          opacity: vis ? 1 : 0, transition:'opacity 0.6s ease',
        }}>Signal · Data · Truth</div>

        <h2 style={{
          fontFamily:"'Playfair Display', serif",
          fontSize:'clamp(3rem, 8vw, 9.5rem)',
          lineHeight:0.9, letterSpacing:'-0.04em',
          color:'#F0EBE1', fontWeight:900, margin:0,
        }}>
          <WordReveal text="Every" vis={vis} delay={0.2} style={{ display:'block' }} />
          <WordReveal text="heartbeat" vis={vis} delay={0.5}
            style={{ display:'block', color:'#3D5A3E' }} />
          <WordReveal text="is data." vis={vis} delay={0.82}
            style={{ display:'block', fontStyle:'italic', fontWeight:400, WebkitTextStroke:'1px #F0EBE1', color:'transparent' }} />
        </h2>

        <div style={{
          marginTop:36, maxWidth:440,
          opacity: vis ? 1 : 0, transition:'opacity 0.8s ease 1.4s',
        }}>
          <p style={{
            fontFamily:"'Space Grotesk', sans-serif",
            fontSize:'clamp(0.85rem, 1.5vw, 1rem)',
            lineHeight:1.75, color:'rgba(240,235,225,0.45)', fontWeight:300,
          }}>
            Real MIT-BIH arrhythmia recordings. Synthetic ECG synthesis. Actual clinical waveforms you must interpret — not diagrams. The monitor never lies.
          </p>
        </div>

        <div style={{
          marginTop:36, display:'flex', gap:10, flexWrap:'wrap',
          opacity: vis ? 1 : 0, transition:'opacity 0.8s ease 1.7s',
        }}>
          {['MIT-BIH DB', 'Synthetic ECG', '12-Lead', 'Arrhythmias', 'Real Vitals'].map(tag => (
            <span key={tag} style={{
              fontFamily:"'Space Grotesk', sans-serif",
              fontSize:9, letterSpacing:'0.18em', textTransform:'uppercase',
              color:'rgba(61,90,62,0.7)', border:'1px solid rgba(61,90,62,0.2)',
              padding:'5px 14px', borderRadius:100, fontWeight:500,
            }}>{tag}</span>
          ))}
        </div>
      </div>

      {/* Bottom rust line */}
      <div style={{
        position:'absolute', bottom:0, left:0, right:0, height:1,
        background:'linear-gradient(to right, transparent, #C4562A, transparent)',
        opacity:0.4,
      }}/>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════
   SECTION 5: MARQUEE TICKER + STATS
═══════════════════════════════════════════════════════ */
function MarqueeSection() {
  const { ref, vis } = useInView(0.15);
  const TICKER = '— Cardiology — Emergency — OB/GYN — Paediatrics — Psychiatry — Surgery — Internal Medicine — Neurology — Pulmonology ';

  return (
    <section ref={ref} id="marquee" style={{
      background:'#F0EBE1', position:'relative', overflow:'hidden',
    }}>
      {/* Marquee band */}
      <div style={{
        background:'#1C1A14', padding:'18px 0', overflow:'hidden',
        borderTop:'1px solid rgba(28,26,20,0.08)',
        borderBottom:'1px solid rgba(28,26,20,0.08)',
      }}>
        <div style={{
          display:'flex', whiteSpace:'nowrap',
          animation:'ms-ticker 22s linear infinite',
        }}>
          {[TICKER, TICKER].map((t, i) => (
            <span key={i} style={{
              fontFamily:"'Space Grotesk', sans-serif",
              fontSize:11, letterSpacing:'0.28em', textTransform:'uppercase',
              color:'rgba(240,235,225,0.5)', fontWeight:500, flexShrink:0,
            }}>{t}{t}</span>
          ))}
        </div>
      </div>

      {/* Stats grid */}
      <div style={{
        padding:'10vh 7vw', display:'grid',
        gridTemplateColumns:'repeat(4,1fr)', gap:'2px',
      }}>
        {[
          { num:'60+', label:'Clinical Cases' },
          { num:'9', label:'Specialties' },
          { num:'∞', label:'Case Variations' },
          { num:'100%', label:'MBBS Standard' },
        ].map((s, i) => (
          <div key={i} style={{
            padding:'40px 32px',
            borderRight: i < 3 ? '1px solid rgba(28,26,20,0.08)' : 'none',
            opacity: vis ? 1 : 0, transform: vis ? 'none' : 'translateY(24px)',
            transition:`opacity 0.7s ease ${0.2 + i*0.12}s, transform 0.7s ease ${0.2 + i*0.12}s`,
          }}>
            <div style={{
              fontFamily:"'Playfair Display', serif", fontWeight:900,
              fontSize:'clamp(3rem, 6vw, 6.5rem)', lineHeight:1,
              letterSpacing:'-0.04em', color:'#1C1A14',
              marginBottom:8,
            }}>{s.num}</div>
            <div style={{
              fontFamily:"'Space Grotesk', sans-serif",
              fontSize:10, letterSpacing:'0.22em', textTransform:'uppercase',
              color:'rgba(28,26,20,0.4)', fontWeight:500,
            }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Side label */}
      <div style={{
        position:'absolute', left:0, top:'60%',
        transform:'translateY(-50%) rotate(-90deg)', transformOrigin:'center',
        fontFamily:"'Space Grotesk', sans-serif", fontSize:8,
        letterSpacing:'0.35em', textTransform:'uppercase',
        color:'rgba(28,26,20,0.1)', whiteSpace:'nowrap',
      }}>§ 006 — Numbers</div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════
   SECTION 6: CONVERSATION — dark, cinematic
═══════════════════════════════════════════════════════ */
function ConversationSection() {
  const { ref, vis } = useInView(0.2);

  const lines = [
    { from:'P', text:"Doctor... I've had this chest pain for three days.", delay:0.4 },
    { from:'DR', text:"Where exactly? Does it radiate anywhere?", delay:0.9 },
    { from:'P', text:"Left side. Goes up to my jaw sometimes. Worse when I walk.", delay:1.5 },
    { from:'DR', text:"Any shortness of breath? Sweating? Nausea?", delay:2.1 },
    { from:'P', text:"Yes... all three. I feel very cold.", delay:2.8 },
    { from:'SYS', text:"↳ You order a STAT ECG + Troponin.", delay:3.5 },
  ];

  return (
    <section ref={ref} id="conversation" style={{
      minHeight:'100vh', background:'#141310',
      position:'relative', overflow:'hidden',
      display:'grid', gridTemplateColumns:'1fr 1fr',
      alignItems:'stretch',
    }}>
      {/* Left — image half */}
      <div style={{ position:'relative', overflow:'hidden' }}>
        <div style={{
          position:'absolute', inset:0,
          background:'linear-gradient(135deg, rgba(61,90,62,0.12), rgba(196,86,42,0.06))',
        }}/>
        <div style={{
          position:'absolute', inset:0,
          display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', gap:8,
        }}>
          <img src="/img4.png" alt="" style={{
            position:'absolute', inset:0, width:'100%', height:'100%',
            objectFit:'cover', filter:'brightness(0.28) saturate(0.3)',
          }} onError={e=>{e.target.style.display='none'}} />
          <span style={{
            position:'relative', zIndex:2,
            fontFamily:"'Space Grotesk', sans-serif", fontSize:9,
            letterSpacing:'0.16em', textTransform:'uppercase',
            color:'rgba(240,235,225,0.15)', textAlign:'center', lineHeight:2,
          }}>img4.png<br/>Doctor & patient<br/>silhouette, soft backlight</span>
        </div>
        {/* Right veil */}
        <div style={{
          position:'absolute', inset:0,
          background:'linear-gradient(to right, transparent 60%, #141310 100%)',
        }}/>

        {/* Big italic text over image */}
        <div style={{
          position:'absolute', bottom:'10%', left:'8%', right:'8%', zIndex:5,
          opacity: vis ? 1 : 0, transform: vis ? 'none' : 'translateY(20px)',
          transition:'opacity 1s ease 0.3s, transform 1s ease 0.3s',
        }}>
          <div style={{
            fontFamily:"'Playfair Display', serif", fontSize:'clamp(2rem, 4vw, 4rem)',
            color:'rgba(240,235,225,0.55)', fontStyle:'italic', fontWeight:400, lineHeight:1.1,
          }}>Every patient<br/>is a question.</div>
        </div>
      </div>

      {/* Right — dialogue */}
      <div style={{
        display:'flex', flexDirection:'column', justifyContent:'center',
        padding:'10vh 7vw 10vh 5vw',
      }}>
        <div style={{
          fontFamily:"'Space Grotesk', sans-serif", fontSize:9,
          letterSpacing:'0.3em', textTransform:'uppercase',
          color:'rgba(61,90,62,0.5)', marginBottom:32,
          opacity: vis ? 1 : 0, transition:'opacity 0.6s ease',
        }}>§ 007 — Encounter</div>

        <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
          {lines.map((l, i) => (
            <div key={i} style={{
              display:'flex',
              flexDirection: l.from === 'DR' ? 'row-reverse' : 'row',
              alignItems:'flex-start', gap:12,
              opacity: vis ? 1 : 0,
              transform: vis ? 'none' : (l.from === 'DR' ? 'translateX(20px)' : 'translateX(-20px)'),
              transition:`opacity 0.6s ease ${l.delay * 0.4}s, transform 0.6s ease ${l.delay * 0.4}s`,
            }}>
              {l.from !== 'SYS' && (
                <div style={{
                  flexShrink:0, width:30, height:30, borderRadius:'50%',
                  background: l.from === 'DR' ? '#3D5A3E' : 'rgba(240,235,225,0.08)',
                  display:'flex', alignItems:'center', justifyContent:'center',
                  fontFamily:"'Space Grotesk', sans-serif", fontSize:8,
                  color: l.from === 'DR' ? '#F0EBE1' : 'rgba(240,235,225,0.5)',
                  letterSpacing:'0.05em', fontWeight:700,
                }}>{l.from}</div>
              )}
              <div style={{
                padding: l.from === 'SYS' ? '4px 0 4px 12px' : '9px 16px',
                background: l.from === 'SYS' ? 'transparent'
                  : l.from === 'DR' ? 'rgba(61,90,62,0.15)' : 'rgba(240,235,225,0.05)',
                borderLeft: l.from === 'SYS' ? '2px solid #C4562A' : 'none',
                maxWidth:'76%',
              }}>
                <div style={{
                  fontFamily: l.from === 'SYS' ? "'Space Grotesk', sans-serif" : "'Playfair Display', serif",
                  fontSize: l.from === 'SYS' ? 9 : '0.95rem',
                  color: l.from === 'SYS' ? 'rgba(196,86,42,0.65)'
                    : 'rgba(240,235,225,0.7)',
                  letterSpacing: l.from === 'SYS' ? '0.14em' : 0,
                  textTransform: l.from === 'SYS' ? 'uppercase' : 'none',
                  fontStyle: l.from !== 'SYS' ? 'italic' : 'normal',
                  lineHeight:1.5, fontWeight: l.from === 'SYS' ? 500 : 400,
                }}>{l.text}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════
   SECTION 7: CTA — final
═══════════════════════════════════════════════════════ */
function CTASection({ onEnter }) {
  const { ref, vis } = useInView(0.25);
  const [hov, setHov] = useState(false);

  return (
    <section ref={ref} id="cta" style={{
      minHeight:'100vh', background:'#F0EBE1',
      position:'relative', overflow:'hidden',
      display:'flex', flexDirection:'column',
      justifyContent:'center', alignItems:'center',
      textAlign:'center', padding:'10vh 7vw',
    }}>
      {/* Animated background gradients */}
      <div style={{
        position:'absolute', inset:0, zIndex:0,
        background:'radial-gradient(ellipse at 30% 60%, rgba(61,90,62,0.07) 0%, transparent 60%)',
        animation:'ms-pulse 6s ease-in-out infinite',
      }}/>
      <div style={{
        position:'absolute', inset:0, zIndex:0,
        background:'radial-gradient(ellipse at 70% 40%, rgba(196,86,42,0.05) 0%, transparent 60%)',
        animation:'ms-pulse 8s ease-in-out infinite reverse',
      }}/>

      {/* Ghost text */}
      <div style={{
        position:'absolute',
        fontFamily:"'Playfair Display', serif", fontWeight:900,
        fontSize:'clamp(80px, 15vw, 200px)',
        color:'rgba(28,26,20,0.03)', letterSpacing:'-0.05em',
        userSelect:'none', pointerEvents:'none', zIndex:0,
      }}>READY</div>

      {/* Side label */}
      <div style={{
        position:'absolute', left:0, top:'50%',
        transform:'translateY(-50%) rotate(-90deg)', transformOrigin:'center',
        fontFamily:"'Space Grotesk', sans-serif", fontSize:8,
        letterSpacing:'0.35em', textTransform:'uppercase',
        color:'rgba(28,26,20,0.1)', whiteSpace:'nowrap',
      }}>§ 008 — Enter</div>

      <div style={{ position:'relative', zIndex:5, maxWidth:760 }}>
        <div style={{
          fontFamily:"'Space Grotesk', sans-serif", fontSize:9,
          letterSpacing:'0.3em', textTransform:'uppercase',
          color:'rgba(28,26,20,0.3)', marginBottom:32,
          opacity: vis ? 1 : 0, transition:'opacity 0.6s ease',
        }}>Begin your residency</div>

        <h2 style={{
          fontFamily:"'Playfair Display', serif",
          fontSize:'clamp(3.5rem, 10vw, 11rem)',
          lineHeight:0.88, letterSpacing:'-0.045em',
          color:'#1C1A14', fontWeight:900, margin:'0 0 8px',
        }}>
          <WordReveal text="Are you" vis={vis} delay={0.2} style={{ display:'block' }} />
          <WordReveal text="ready?" vis={vis} delay={0.55}
            style={{ display:'block', fontStyle:'italic', fontWeight:400, color:'#3D5A3E' }} />
        </h2>

        <div style={{
          marginTop:52, display:'flex', flexDirection:'column', alignItems:'center', gap:16,
          opacity: vis ? 1 : 0, transition:'opacity 0.8s ease 1.1s',
        }}>
          <button
            onClick={onEnter}
            onMouseEnter={() => setHov(true)}
            onMouseLeave={() => setHov(false)}
            style={{
              fontFamily:"'Space Grotesk', sans-serif", fontWeight:700,
              fontSize:12, letterSpacing:'0.24em', textTransform:'uppercase',
              color: hov ? '#1C1A14' : '#F0EBE1',
              background: hov ? '#F0EBE1' : '#1C1A14',
              border:'1.5px solid #1C1A14', padding:'18px 64px',
              cursor:'pointer', borderRadius:0,
              transition:'all 0.4s cubic-bezier(.22,.68,0,1.2)',
              transform: hov ? 'translateY(-4px) scale(1.02)' : 'none',
              boxShadow: hov ? '0 16px 48px rgba(28,26,20,0.18)' : 'none',
            }}
          >
            Begin Simulation →
          </button>

          <span style={{
            fontFamily:"'Space Grotesk', sans-serif", fontSize:9,
            letterSpacing:'0.2em', textTransform:'uppercase',
            color:'rgba(28,26,20,0.28)', fontWeight:400,
          }}>No account · No payment · Free to explore</span>
        </div>

        {/* Back to top */}
        <button
          onClick={() => window.scrollTo({ top:0, behavior:'smooth' })}
          style={{
            marginTop:64,
            fontFamily:"'Space Grotesk', sans-serif",
            fontSize:9, letterSpacing:'0.22em', textTransform:'uppercase',
            color:'rgba(28,26,20,0.25)', background:'none', border:'none',
            cursor:'pointer', transition:'color 0.3s',
          }}
          onMouseEnter={e=>e.target.style.color='#3D5A3E'}
          onMouseLeave={e=>e.target.style.color='rgba(28,26,20,0.25)'}
        >↑ Back to top</button>
      </div>

      {/* Footer */}
      <div style={{
        position:'absolute', bottom:24, left:0, right:0,
        display:'flex', justifyContent:'space-between', padding:'0 7vw',
        fontFamily:"'Space Grotesk', sans-serif", fontSize:8,
        letterSpacing:'0.18em', textTransform:'uppercase',
        color:'rgba(28,26,20,0.2)', fontWeight:400,
      }}>
        <span>MediSim © 2025</span>
        <span>Clinical Education · MBBS / MD · India</span>
        <span>v2.0</span>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════
   ROOT
═══════════════════════════════════════════════════════ */
export default function LandingPage({ onEnter }) {
  const [loaded, setLoaded] = useState(false);
  const [scrollY, setScrollY] = useState(0);
  const handle = useCallback(() => { onEnter && onEnter(); }, [onEnter]);

  // Track scroll for birds fade
  useEffect(() => {
    const onS = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', onS, { passive:true });
    return () => window.removeEventListener('scroll', onS);
  }, []);

  const birdsActive = scrollY < window.innerHeight * 1.8;

  return (
    <div style={{ background:'#F0EBE1', overflowX:'hidden' }}>
      <style>{GLOBAL_CSS}</style>

      {/* Loader */}
      {!loaded && <Loader onDone={() => setLoaded(true)} />}

      {/* Persistent */}
      <Noise />
      {loaded && <CursorBlob />}
      {loaded && <BirdsCanvas active={birdsActive} />}

      {/* Top progress */}
      {loaded && (() => {
        const el = document.documentElement;
        const pct = el ? el.scrollTop / (el.scrollHeight - el.clientHeight) * 100 : 0;
        return (
          <div style={{
            position:'fixed', top:0, left:0, zIndex:9985,
            height:2, background:'linear-gradient(to right,#3D5A3E,#C4562A)',
            width:`${pct}%`, transition:'width 0.1s linear',
          }}/>
        );
      })()}

      {/* Sections */}
      {loaded && (
        <>
          <HeroSection onEnter={handle} />
          <WipeBand fromColor="#F0EBE1" toColor="#1C1A14" text="where the body speaks truth" />
          <PrologueSection />
          <WipeBand fromColor="#1C1A14" toColor="#F0EBE1" />
          <HorizontalSection />
          <WipeBand fromColor="#F0EBE1" toColor="#F0EBE1" />
          <CloudSection />
          <WipeBand fromColor="#F0EBE1" toColor="#0E0D08" text="every heartbeat is data" />
          <SignalSection />
          <WipeBand fromColor="#0E0D08" toColor="#F0EBE1" />
          <MarqueeSection />
          <WipeBand fromColor="#F0EBE1" toColor="#141310" />
          <ConversationSection />
          <WipeBand fromColor="#141310" toColor="#F0EBE1" />
          <CTASection onEnter={handle} />
        </>
      )}
    </div>
  );
} 