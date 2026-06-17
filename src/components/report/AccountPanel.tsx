import { useState } from "react";
import { supabaseConfigured } from "../../lib/supabase";
import { useSession, signIn, signUp, signOut } from "../../lib/auth";

// Sidebar account control: sign in / up, then save the current report.
// Renders nothing if Supabase isn't configured, so the local demo is unaffected.
export function AccountPanel({ onSave, saveState }: { onSave: () => void; saveState: string }) {
  const session = useSession();
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [mode, setMode] = useState<"in" | "up">("in");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!supabaseConfigured) return null;

  async function submit() {
    setErr(null); setBusy(true);
    try {
      mode === "in" ? await signIn(email, pw) : await signUp(email, pw);
    } catch (e) { setErr(e instanceof Error ? e.message : "Failed"); }
    finally { setBusy(false); }
  }

  if (!session) {
    return (
      <div className="q-acct">
        <div className="q-acct-title">{mode === "in" ? "Sign in to save" : "Create account"}</div>
        <input className="q-acct-in" placeholder="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="q-acct-in" type="password" placeholder="password" value={pw} onChange={(e) => setPw(e.target.value)} />
        {err && <div className="q-acct-err">{err}</div>}
        <button className="q-mini-btn" onClick={submit} disabled={busy}>
          {busy ? "…" : mode === "in" ? "Sign in" : "Sign up"}
        </button>
        <button className="q-link" onClick={() => setMode(mode === "in" ? "up" : "in")}>
          {mode === "in" ? "Need an account? Sign up" : "Have an account? Sign in"}
        </button>
      </div>
    );
  }

  return (
    <div className="q-acct">
      <div className="q-acct-title">{session.user.email}</div>
      <button className="q-mini-btn" onClick={onSave} disabled={saveState === "saving"}>
        {saveState === "saving" ? "Saving…" : saveState === "saved" ? "✓ Saved" : "Save this report"}
      </button>
      <button className="q-link" onClick={() => signOut()}>Sign out</button>
    </div>
  );
}
