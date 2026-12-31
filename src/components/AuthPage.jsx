import { useState } from "react";
import { validateFormSubmission } from "../utils/formValidation.js";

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
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: window.location.origin,
        });
        if (error) throw error;
        setMessage("If an account exists for this email, a password reset link has been sent.");
      } else if (mode === "signin") {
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
      <form className="auth-card" onSubmitCapture={validateFormSubmission} onSubmit={submit}>
        <img className="auth-logo" src="/logo-transparent.png" alt="Khushi Event Creations" />
        <h1>{mode === "signin" ? "Welcome back" : mode === "signup" ? "Create your account" : "Reset your password"}</h1>
        <p className="auth-copy">{mode === "forgot" ? "We’ll email you a secure link to choose a new password." : "Sign in to manage your clients, events and payments."}</p>
        {!configured && <div className="auth-alert" role="alert">Supabase is not configured for this deployment. Add the project URL and publishable key in the app environment settings.</div>}
        <div className="field"><label htmlFor="auth-email">Email</label><input id="auth-email" className="control" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></div>
        {mode !== "forgot" && <div className="field"><label htmlFor="auth-password">Password</label><input id="auth-password" className="control" type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} minLength="8" required value={password} onChange={(event) => setPassword(event.target.value)} /></div>}
        {message && <div className="auth-alert" role="status">{message}</div>}
        <button className="primary auth-submit" type="submit" disabled={!configured || busy}>{busy ? "Please wait." : mode === "signin" ? "Sign in" : mode === "forgot" ? "Send reset link" : "Create account"}</button>
        {mode === "signin" && <button className="auth-toggle" type="button" onClick={() => { setMode("forgot"); setMessage(""); }}>Forgot your password?</button>}
        <button className="auth-toggle" type="button" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setMessage(""); }}>
          {mode === "signin" ? "New to Khushi Events? Create an account" : "Back to sign in"}
        </button>
      </form>
    </main>
  );
}

