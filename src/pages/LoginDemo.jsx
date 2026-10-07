import { useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { Shell, Lines, Mark, Brand, leave, FRAG, SERIF, EASE } from "../lib/motion";

/**
 * Proves the woven password actually works by logging back in through
 * real Supabase auth — the "witness" moment of the whole demo.
 *
 * Motion: a wrong password shakes the form; success floods the page with teal from
 * behind the form (a circle clip), the form folds away, and the mark's seams close.
 */

const LG = `
.lg{position:relative;min-height:100vh;display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:6vw;padding:14vh 7vw 10vh;overflow:hidden;color:#14171F;transition:color .9s ${EASE}}
.lg[data-ok="true"]{color:#F6F3EA}
.lg-wash{position:absolute;inset:0;background:${FRAG[1]};clip-path:circle(0% at 72% 62%);transition:clip-path 1.5s ${EASE}}
.lg[data-ok="true"] .lg-wash{clip-path:circle(150% at 72% 62%)}
.lg>:not(.lg-wash){position:relative}
.lg-brand{position:absolute!important;top:22px;left:7vw}
.lg-stack{display:grid}
.lg-stack>*{grid-area:1/1;transition:opacity .7s,transform 1s ${EASE},visibility 0s}
.lg-done{opacity:0;transform:translateY(16px);visibility:hidden}
.lg[data-ok="true"] .lg-form{opacity:0;transform:translateY(-16px);visibility:hidden;transition-delay:0s,0s,.7s}
.lg[data-ok="true"] .lg-done{opacity:1;transform:none;visibility:visible;transition-delay:.5s,.5s,0s}
.lg-field+.lg-field{margin-top:30px}
@media (max-width:900px){.lg{grid-template-columns:1fr;gap:48px;padding-top:18vh}}
`;

export default function LoginDemo({ account, password, onRestart }) {
  const [emailInput, setEmailInput] = useState(account?.email ?? "");
  const [passwordInput, setPasswordInput] = useState("");
  const [status, setStatus] = useState("idle"); // idle | checking | success | error
  const [message, setMessage] = useState("");
  const form = useRef();

  useEffect(() => {
    // Prefills the password once so the demo doesn't require retyping a
    // 20-char random string by hand. Remove this in anything real —
    // the whole point is the user is the only one who should have it.
    if (password) setPasswordInput(password);
  }, [password]);

  const login = async (e) => {
    e.preventDefault();
    setStatus("checking");
    const { error } = await supabase.auth.signInWithPassword({ email: emailInput, password: passwordInput });
    if (error) {
      setStatus("error");
      setMessage(error.message);
      form.current?.animate(
        [{ transform: "translateX(0)" }, { transform: "translateX(-10px)" }, { transform: "translateX(8px)" }, { transform: "translateX(-5px)" }, { transform: "translateX(0)" }],
        { duration: 480, easing: "ease-out" }
      );
    } else {
      setStatus("success");
      setMessage("Signed in — the woven password checks out.");
    }
  };

  const ok = status === "success";

  return (
    <Shell>
      <style>{LG}</style>
      <section id="login-demo" className="lg" data-ok={ok}>
        <div className="lg-wash" aria-hidden="true" />
        <div className="lg-brand"><Brand /></div>

        <div>
          <Lines as="h2" delay={0.8} lines={["Prove it."]}
            style={{ fontFamily: SERIF, fontWeight: 350, fontSize: "clamp(3.4rem,9vw,9rem)", lineHeight: 1, letterSpacing: "-0.04em" }} />
          <p style={{ marginTop: 24, maxWidth: 380, lineHeight: 1.7, opacity: 0.75 }}>
            Log back in with the password MOSAIC just wove for you.
          </p>
          <Mark size={88} gap={ok ? 0 : 7} spin={ok ? 90 : 0} style={{ margin: "44px 0 36px" }} />
          <button className="mo-link" onClick={onRestart}>Start over</button>
        </div>

        <div className="lg-stack">
          <div className="lg-form">
            <form ref={form} onSubmit={login}>
              <label className="lg-field">
                <span className="mo-lab">Email</span>
                <input className="mo-field" type="email" autoComplete="email" value={emailInput} onChange={(e) => setEmailInput(e.target.value)} />
              </label>
              <label className="lg-field">
                <span className="mo-lab">Password</span>
                <input className="mo-field" type="password" autoComplete="current-password" value={passwordInput} onChange={(e) => setPasswordInput(e.target.value)} />
              </label>
              {status === "error" && <p role="alert" className="mo-err">{message}</p>}
              <button type="submit" className={`mo-btn${status === "checking" ? " busy" : ""}`} disabled={status === "checking"} style={{ marginTop: 36 }}>
                {status === "checking" ? "Checking…" : "Log in"}
              </button>
            </form>
          </div>

          <div className="lg-done">
            {ok && (
              <p role="status" style={{ fontFamily: SERIF, fontWeight: 350, fontSize: "clamp(1.8rem,3.4vw,3rem)", lineHeight: 1.15, letterSpacing: "-0.025em", maxWidth: 480 }}>
                {message}
              </p>
            )}
          </div>
        </div>
      </section>
    </Shell>
  );
}