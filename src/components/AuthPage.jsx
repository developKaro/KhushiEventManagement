import { useState } from "react";

export default function AuthPage({ supabase, configured }) {
  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (!configured) return;
    setBusy(true);
    setMessage("");
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      } else {
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
        if (error) throw error;
        if (!data.session) setMessage("Account created. Check your email to confirm your address, then sign in.");
      }
    } catch (error) {
      setMessage(error.message || "Unable to connect. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-screen">
      <form className="auth-card" onSubmit={submit}>
        <div className="eyebrow">Khushi Event Creations</div>
        <h1>{mode === "signin" ? "Welcome back" : "Create your account"}</h1>
        <p className="auth-copy">Sign in to manage your clients, events and payments.</p>
        {!configured && <div className="auth-alert" role="alert">Supabase is not configured for this deployment. Add the project URL and publishable key in the app environment settings.</div>}
        <div className="field"><label htmlFor="auth-email">Email</label><input id="auth-email" className="control" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></div>
        <div className="field"><label htmlFor="auth-password">Password</label><input id="auth-password" className="control" type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} minLength="8" required value={password} onChange={(event) => setPassword(event.target.value)} /></div>
        {message && <div className="auth-alert" role="status">{message}</div>}
        <button className="primary auth-submit" type="submit" disabled={!configured || busy}>{busy ? "Please wait." : mode === "signin" ? "Sign in" : "Create account"}</button>
        <button className="auth-toggle" type="button" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setMessage(""); }}>
          {mode === "signin" ? "New to Khushi Events? Create an account" : "Already have an account? Sign in"}
        </button>
      </form>
    </main>
  );
}

