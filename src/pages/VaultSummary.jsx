import { useEffect, useState } from "react";
import FragmentWizard from "../components/FragmentWizard";
import CustodyLedgerFeed from "../components/CustodyLedgerFeed";
import { weaveFragments } from "../lib/entropy";
import { logCustodyEvent } from "../lib/ledger";
import { supabase } from "../lib/supabaseClient";
import { Shell, Lines, Mark, Brand, Scramble, leave, C, SERIF, MONO, EASE, tileBg } from "../lib/motion";

/**
 * Shows all 4 fragment fingerprints, lets the owner rotate any single
 * one independently (its own key, its own schedule — the others never
 * change), then weaves all 4 into the final password and creates a
 * real Supabase account with it.
 *
 * Motion: rows rise in once; Rotate opens the wizard in place (smooth height);
 * a rotated fingerprint flashes; while weaving the mark's seams close and it turns;
 * the password resolves out of noise.
 */

const VS = `
.vs{min-height:100vh;display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr);gap:6vw;padding:12vh 6vw 10vh}
.vs-side{position:sticky;top:12vh;align-self:start}
.vs-brand{position:absolute;top:22px;left:6vw}
@media (max-width:900px){.vs{grid-template-columns:1fr;gap:56px;padding-top:16vh}.vs-side{position:static}}

.vs-list{list-style:none}
.vs-row{display:grid;grid-template-columns:56px minmax(0,1fr) auto;gap:6px 20px;align-items:center;padding:18px 0;border-top:1px solid ${C.line};animation:mo-rise 1s ${EASE} both}
.vs-row:last-child{border-bottom:1px solid ${C.line}}
.vs-swatch{width:56px;height:56px}
.vs-info{display:flex;flex-direction:column;gap:4px;min-width:0}
.vs-info span{font-size:13px;opacity:.62}
.vs-fp{font-family:${MONO};font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;animation:mo-flash 1.8s ease-out}
.vs-collapse{grid-column:1/-1;display:grid;grid-template-rows:0fr;transition:grid-template-rows .8s ${EASE}}
.vs-collapse[data-open="true"]{grid-template-rows:1fr}
.vs-collapse>div{overflow:hidden;min-height:0}

.vs-weave{margin-top:44px;max-width:420px;animation:mo-rise 1s ${EASE} .9s both}
.vs-actions{display:flex;align-items:center;gap:26px;margin-top:28px;flex-wrap:wrap}
.vs-pw{position:relative;display:block;font-family:${MONO};font-size:clamp(1.05rem,2vw,1.5rem);letter-spacing:.04em;padding:22px 0;margin:18px 0;border-top:1px solid ${C.line};border-bottom:1px solid ${C.line};word-break:break-all}
.vs-ledger{margin-top:64px}
`;

export default function VaultSummary({
  sessionId,
  fragments,
  setFragment,
  password,
  setPassword,
  onContinueToLogin,
  onBackToFragments,
}) {
  const [rotating, setRotating] = useState(null); // fragment index being rotated, or null
  const [shown, setShown] = useState(null); // keeps the wizard mounted while the row folds shut
  const [email, setEmail] = useState("");
  const [weaving, setWeaving] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const allReady = fragments.every(Boolean);

  useEffect(() => {
    if (rotating !== null) return setShown(rotating);
    const t = setTimeout(() => setShown(null), 750);
    return () => clearTimeout(t);
  }, [rotating]);

  const handleRotateComplete = (index, fragment) => {
    setFragment(index, fragment);
    logCustodyEvent({ sessionId, fragmentIndex: index, action: "rotated", fingerprint: fragment.fingerprint });
    setRotating(null);
  };

  const weave = async () => {
    if (!allReady) return;
    if (!email) {
      setError("Enter an email so the demo can create a real Supabase account.");
      return;
    }
    setWeaving(true);
    setError("");
    try {
      const keys = fragments.map((f) => f.key);
      const { password: finalPassword, combinedFingerprint } = await weaveFragments(keys, { length: 20 });
      setPassword(finalPassword);
      await logCustodyEvent({ sessionId, fragmentIndex: -1, action: "woven", fingerprint: combinedFingerprint });

      const { error: signUpError } = await supabase.auth.signUp({ email, password: finalPassword });
      if (signUpError) throw signUpError;

      onContinueToLogin({ email });
    } catch (e) {
      setError(e.message ?? "Something went wrong weaving the password.");
    } finally {
      setWeaving(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard blocked: the password is selectable on screen */ }
  };

  const closed = weaving || !!password; // seams shut once the weave starts

  return (
    <Shell>
      <style>{VS}</style>
      <section id="vault-summary" className="vs">
        <div className="vs-brand"><Brand /></div>

        <aside className="vs-side">
          <Mark size={96} gap={closed ? 0 : 8} spin={closed ? 90 : 0} style={{ marginBottom: 40 }} />
          <Lines as="h2" delay={0.8} lines={["Your four", "fragments"]}
            style={{ fontFamily: SERIF, fontWeight: 350, fontSize: "clamp(2.6rem,5vw,4.8rem)", lineHeight: 1.02, letterSpacing: "-0.035em" }} />
          <p style={{ marginTop: 24, maxWidth: 400, lineHeight: 1.7, opacity: 0.72 }}>
            Each one is its own algorithm. Rotate any of them any time you feel uneasy
            about it — the others never change.
          </p>

          {!password && (
            <div className="vs-weave">
              <label>
                <span className="mo-lab">Email for this demo account</span>
                <input className="mo-field" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
              </label>
              {error && <p role="alert" className="mo-err">{error}</p>}
              <div className="vs-actions">
                <button className={`mo-btn${weaving ? " busy" : ""}`} onClick={weave} disabled={!allReady || weaving}>
                  {weaving ? "Weaving…" : "Weave password"}
                </button>
                <button className="mo-link" onClick={onBackToFragments}>Back</button>
              </div>
            </div>
          )}

          {password && (
            <div className="password-reveal mo-rise" style={{ marginTop: 44, maxWidth: 480 }}>
              <h3 style={{ fontFamily: SERIF, fontWeight: 350, fontSize: "1.6rem", letterSpacing: "-0.02em" }}>Your password</h3>
              <code className="vs-pw"><Scramble text={password} dur={1700} /></code>
              <p style={{ lineHeight: 1.7, opacity: 0.72, fontSize: 14 }}>
                This is the only time it's shown in full. Save it somewhere safe — the demo won't show it again.
              </p>
              <div className="vs-actions">
                <button className="mo-btn" onClick={() => leave(() => onContinueToLogin({ email }))}>Continue to login</button>
                <button className="mo-link" onClick={copy}>{copied ? "Copied" : "Copy password"}</button>
              </div>
            </div>
          )}
        </aside>

        <div>
          <ul className="vs-list">
            {fragments.map((f, i) => (
              <li key={i} className="vs-row" style={{ animationDelay: `${0.9 + i * 0.09}s` }}>
                <div className="vs-swatch" style={tileBg(i)} />
                <div className="vs-info">
                  <span>Fragment {i + 1}</span>
                  <code key={f?.fingerprint} className="vs-fp">{f ? f.fingerprint : "—"}</code>
                </div>
                {rotating === i ? (
                  <button className="mo-link" onClick={() => setRotating(null)}>Cancel</button>
                ) : (
                  <button className="mo-link" onClick={() => setRotating(i)} disabled={!f}>Rotate</button>
                )}
                <div className="vs-collapse" data-open={rotating === i}>
                  <div>
                    <div style={{ padding: "18px 0 8px" }}>
                      {shown === i && <FragmentWizard index={i} sessionId={sessionId} onComplete={(fragment) => handleRotateComplete(i, fragment)} />}
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <div className="vs-ledger">
            <CustodyLedgerFeed sessionId={sessionId} />
          </div>
        </div>
      </section>
    </Shell>
  );
}