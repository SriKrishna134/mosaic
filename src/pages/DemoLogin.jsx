import { useState } from "react";
import { supabase, supabaseConfigured } from "../lib/supabaseClient";
import { generateMosaicPassword } from "../lib/mosaicEngine";
import { useAmbientEntropy } from "../lib/useAmbientEntropy";
import { localSignIn, localSignUp } from "../lib/localAuth";
import CustodyLedgerFeed from "../components/CustodyLedgerFeed";

/**
 * DemoLogin.jsx — "Meridian", a fictional SaaS site with only a login page.
 *
 * MOSAIC is embedded directly in the sign-up form:
 *   - "Generate secure key" runs the 4-fragment pipeline in the backend
 *     (lib/mosaicEngine.js). The password field stays empty/locked until
 *     all 4 fragments are sealed and woven.
 *   - The "Behind the scenes" panel lets the audience watch the 4 keys
 *     appear live, plus the Supabase Realtime custody ledger.
 *   - Auth uses Supabase when configured, otherwise an in-browser store.
 */
const blank = () => [0, 1, 2, 3].map(() => ({ status: "idle", fingerprint: null, samples: 0 }));

export default function DemoLogin({ sessionId, onExit }) {
  const [mode, setMode] = useState("signup"); // signup | signin
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [frags, setFrags] = useState(blank());
  const [woven, setWoven] = useState(null); // combined fingerprint once all 4 are woven
  const [generating, setGenerating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [signedIn, setSignedIn] = useState(null);
  const [showBackend, setShowBackend] = useState(true);
  const ambient = useAmbientEntropy();

  const sealed = frags.filter((f) => f.status === "sealed").length;
  const ready = sealed === 4 && !!woven;

  const generate = async () => {
    setError("");
    setNotice("");
    setPassword("");
    setWoven(null);
    setFrags(blank());
    setGenerating(true);
    try {
      const res = await generateMosaicPassword({
        sessionId,
        takeEntropy: ambient.take,
        onStep: (s) => {
          if (s.index >= 0) {
            setFrags((prev) => prev.map((f, i) => (i === s.index ? { ...f, ...s } : f)));
          } else {
            setWoven(s.fingerprint);
          }
        },
      });
      setPassword(res.password);
      setShowPw(true);
    } catch (e) {
      setError(e.message || "Key generation failed.");
    } finally {
      setGenerating(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    if (!email.trim()) return setError("Enter your email.");
    if (mode === "signup" && !ready) return setError("Generate your key first — all four fragments must be sealed.");
    if (mode === "signin" && !password) return setError("Enter your password.");

    setBusy(true);
    try {
      if (mode === "signup") {
        if (supabaseConfigured) {
          const { error: err } = await supabase.auth.signUp({ email, password });
          if (err) throw err;
        } else {
          await localSignUp(email, password);
        }
        setMode("signin"); // password stays prefilled so the demo flows straight into login
        setNotice("Account created. Now sign in with your generated key.");
      } else {
        if (supabaseConfigured) {
          const { error: err } = await supabase.auth.signInWithPassword({ email, password });
          if (err) throw err;
        } else {
          await localSignIn(email, password);
        }
        setSignedIn(email);
      }
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  const switchMode = (m) => {
    setMode(m);
    setError("");
    setNotice("");
  };

  return (
    <div className="mdl">
      <style>{CSS}</style>

      <header className="mdl-nav">
        <div className="mdl-logo">
          <span className="mdl-mark" /> Meridian
        </div>
        <nav className="mdl-links">
          <span>Product</span>
          <span>Pricing</span>
          <span>Docs</span>
          <span>Support</span>
        </nav>
        <div className="mdl-navright">
          <span className="mdl-live">● DEMO LIVE</span>
          <button className="mdl-ghost" onClick={onExit}>← Back to MOSAIC</button>
        </div>
      </header>

      <main className="mdl-main">
        <section className="mdl-hero">
          <h1>Your data, anywhere you work.</h1>
          <p>Meridian keeps your team's files, chats and dashboards in one calm workspace. Sign in to continue.</p>
          <ul>
            <li>✓ SOC-style audit trail</li>
            <li>✓ Passwords that exist nowhere whole</li>
            <li>✓ One workspace, every device</li>
          </ul>
        </section>

        <section className="mdl-card">
          {signedIn ? (
            <div className="mdl-success">
              <div className="mdl-check">✓</div>
              <h2>Welcome back</h2>
              <p>
                Signed in as <b>{signedIn}</b> with a password that was never stored whole —
                woven from 4 independent fragments.
              </p>
              <button className="mdl-primary" onClick={() => { setSignedIn(null); setMode("signup"); setPassword(""); setWoven(null); setFrags(blank()); }}>
                Run the demo again
              </button>
            </div>
          ) : (
            <>
              <div className="mdl-tabs">
                <button className={mode === "signup" ? "on" : ""} onClick={() => switchMode("signup")}>Create account</button>
                <button className={mode === "signin" ? "on" : ""} onClick={() => switchMode("signin")}>Sign in</button>
              </div>

              <form onSubmit={submit}>
                <label>
                  Work email
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" autoComplete="email" />
                </label>

                <label>
                  Password
                  <div className="mdl-pw">
                    <input
                      type={showPw ? "text" : "password"}
                      value={password}
                      readOnly={mode === "signup"}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={mode === "signup" ? "Press “Generate secure key” →" : "Your password"}
                      autoComplete={mode === "signup" ? "new-password" : "current-password"}
                    />
                    <button type="button" className="mdl-ghost" onClick={() => setShowPw((v) => !v)}>{showPw ? "Hide" : "Show"}</button>
                  </div>
                </label>

                {mode === "signup" && (
                  <div className="mdl-gen">
                    <button type="button" className="mdl-secondary" onClick={generate} disabled={generating}>
                      {generating ? `Sealing fragment ${Math.min(sealed + 1, 4)} of 4…` : ready ? "Regenerate key" : "Generate secure key"}
                    </button>
                    <div className="mdl-dots" aria-label={`${sealed} of 4 fragments sealed`}>
                      {frags.map((f, i) => (
                        <span key={i} className={f.status} title={`Fragment ${i + 1}: ${f.status}`} />
                      ))}
                    </div>
                  </div>
                )}

                {error && <p className="mdl-err" role="alert">{error}</p>}
                {notice && <p className="mdl-ok" role="status">{notice}</p>}

                <button className="mdl-primary" type="submit" disabled={busy || generating || (mode === "signup" && !ready)}>
                  {busy ? "Please wait…" : mode === "signup" ? "Create account" : "Sign in"}
                </button>
              </form>

              <p className="mdl-fine">
                {supabaseConfigured ? "Auth: Supabase" : "Auth: local demo mode (no Supabase keys found)"} ·{" "}
                <label className="mdl-inline">
                  <input type="checkbox" checked={showBackend} onChange={(e) => setShowBackend(e.target.checked)} /> show backend
                </label>
              </p>
            </>
          )}
        </section>

        {showBackend && (
          <aside className="mdl-backend">
            <h3>Behind the scenes</h3>
            <p className="mdl-fine">
              Move your mouse and type while generating — that motion is mixed into each fragment.
              Entropy buffered now: <b>{ambient.count}</b> samples.
            </p>
            <ol>
              {frags.map((f, i) => (
                <li key={i} className={f.status}>
                  <span>Fragment {i + 1}</span>
                  <em>
                    {f.status === "idle" && "waiting"}
                    {f.status === "seeding" && "drawing CSPRNG seed…"}
                    {f.status === "mixing" && `mixing ${f.samples ?? 0} human samples…`}
                    {f.status === "sealed" && <>sealed · <code>{f.fingerprint}</code></>}
                  </em>
                </li>
              ))}
              <li className={woven ? "sealed" : "idle"}>
                <span>Weave</span>
                <em>{woven ? <>4/4 → password · <code>{woven}</code></> : "needs all 4 fragments"}</em>
              </li>
            </ol>
            {supabaseConfigured && <CustodyLedgerFeed sessionId={sessionId} />}
          </aside>
        )}
      </main>

      <footer className="mdl-foot">© 2026 Meridian Labs (fictional) · Privacy · Terms · Status</footer>
    </div>
  );
}

const CSS = `
.mdl{min-height:100vh;display:flex;flex-direction:column;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#14202b;background:linear-gradient(160deg,#f4f7fb 0%,#e8eef7 100%)}
.mdl *{box-sizing:border-box}
.mdl-nav{display:flex;align-items:center;justify-content:space-between;padding:16px 4vw;background:#fff;border-bottom:1px solid #e3e9f1}
.mdl-logo{display:flex;align-items:center;gap:10px;font-weight:700;font-size:1.1rem}
.mdl-mark{width:22px;height:22px;border-radius:6px;background:conic-gradient(#2d6cdf,#7a4fe0,#2d6cdf)}
.mdl-links{display:flex;gap:28px;color:#5a6b7d;font-size:.92rem}
.mdl-navright{display:flex;align-items:center;gap:14px}
.mdl-live{font-size:.72rem;font-weight:700;letter-spacing:.08em;color:#d93025}
.mdl-main{flex:1;display:grid;grid-template-columns:1.1fr 440px;gap:48px;align-items:start;padding:6vh 6vw;max-width:1300px;width:100%;margin:0 auto}
.mdl-hero h1{font-size:clamp(2rem,4vw,3.2rem);line-height:1.08;letter-spacing:-.02em;margin-bottom:16px}
.mdl-hero p{color:#52627a;max-width:30em;line-height:1.6}
.mdl-hero ul{list-style:none;margin-top:24px;display:grid;gap:10px;color:#2b3b4d}
.mdl-card{background:#fff;border:1px solid #e3e9f1;border-radius:16px;padding:28px;box-shadow:0 10px 40px rgba(31,60,110,.08)}
.mdl-tabs{display:flex;gap:6px;background:#eef2f8;border-radius:10px;padding:4px;margin-bottom:20px}
.mdl-tabs button{flex:1;border:0;background:transparent;padding:9px;border-radius:8px;font-weight:600;color:#5a6b7d;cursor:pointer}
.mdl-tabs button.on{background:#fff;color:#14202b;box-shadow:0 1px 4px rgba(0,0,0,.08)}
.mdl form{display:grid;gap:16px}
.mdl label{display:grid;gap:6px;font-size:.85rem;font-weight:600;color:#34465a}
.mdl input[type=email],.mdl input[type=text],.mdl input[type=password]{width:100%;padding:11px 12px;border:1px solid #cfd8e3;border-radius:9px;font-size:.95rem;font-family:inherit;background:#fff}
.mdl input:focus{outline:2px solid #2d6cdf33;border-color:#2d6cdf}
.mdl-pw{display:flex;gap:8px;align-items:center}
.mdl-pw input{font-family:ui-monospace,Menlo,Consolas,monospace;letter-spacing:.04em}
.mdl-gen{display:flex;align-items:center;justify-content:space-between;gap:12px}
.mdl-dots{display:flex;gap:7px}
.mdl-dots span{width:12px;height:12px;border-radius:50%;background:#d5dde8;transition:all .35s}
.mdl-dots span.seeding,.mdl-dots span.mixing{background:#f2b01e;transform:scale(1.2)}
.mdl-dots span.sealed{background:#1e9e5a}
.mdl-primary{border:0;background:#2d6cdf;color:#fff;padding:12px;border-radius:9px;font-weight:600;font-size:.95rem;cursor:pointer}
.mdl-primary:disabled{background:#a9bde3;cursor:not-allowed}
.mdl-secondary{border:1px solid #2d6cdf;background:#f2f6ff;color:#2d6cdf;padding:10px 14px;border-radius:9px;font-weight:600;cursor:pointer}
.mdl-secondary:disabled{opacity:.6;cursor:progress}
.mdl-ghost{border:0;background:transparent;color:#2d6cdf;font-weight:600;cursor:pointer;font-size:.85rem}
.mdl-err{color:#c62828;font-size:.85rem}
.mdl-ok{color:#1e7e45;font-size:.85rem}
.mdl-fine{margin-top:16px;font-size:.78rem;color:#7b8a9b}
.mdl-inline{display:inline-flex;flex-direction:row;align-items:center;gap:5px;font-weight:500;font-size:.78rem;color:#7b8a9b}
.mdl-success{text-align:center;display:grid;gap:14px;padding:12px 0}
.mdl-check{width:56px;height:56px;border-radius:50%;background:#e4f6ec;color:#1e9e5a;font-size:1.6rem;display:grid;place-items:center;margin:0 auto}
.mdl-backend{grid-column:1 / -1;background:#0f1b2a;color:#d7e2f0;border-radius:14px;padding:20px 24px}
.mdl-backend h3{margin-bottom:6px}
.mdl-backend .mdl-fine{color:#8ea3bb;margin:0 0 14px}
.mdl-backend ol{list-style:none;display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px}
.mdl-backend li{background:#16263a;border:1px solid #223650;border-radius:10px;padding:12px;display:grid;gap:4px;font-size:.85rem}
.mdl-backend li span{font-weight:700}
.mdl-backend li em{font-style:normal;color:#8ea3bb}
.mdl-backend li.sealed{border-color:#1e9e5a}
.mdl-backend li.seeding,.mdl-backend li.mixing{border-color:#f2b01e}
.mdl-backend code{color:#7ee2a8}
.mdl-foot{padding:18px 4vw;text-align:center;font-size:.78rem;color:#7b8a9b}
@media (max-width:900px){.mdl-main{grid-template-columns:1fr}.mdl-links{display:none}}
`;