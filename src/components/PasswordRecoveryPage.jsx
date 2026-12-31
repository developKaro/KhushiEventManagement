import { useState } from "react";
import { validateFormSubmission } from "../utils/formValidation.js";

export default function PasswordRecoveryPage({ supabase, onComplete }) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (password !== confirmPassword) {
      setMessage("The passwords do not match.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setMessage("Your password has been updated.");
      setPassword("");
      setConfirmPassword("");
    } catch (error) {
      setMessage(error.message || "Unable to update the password. Request a new reset link.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-screen">
      <form className="auth-card" onSubmitCapture={validateFormSubmission} onSubmit={submit}>
        <div className="eyebrow">Khushi Event Creations</div>
        <h1>Choose a new password</h1>
        <p className="auth-copy">Enter and confirm your new password to finish resetting your account.</p>
        <div className="field"><label htmlFor="reset-password">New password</label><input id="reset-password" className="control" type="password" minLength="8" required autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} /></div>
        <div className="field"><label htmlFor="reset-confirm-password">Confirm new password</label><input id="reset-confirm-password" className="control" type="password" minLength="8" required autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></div>
        {message && <div className="auth-alert" role="status">{message}</div>}
        {message === "Your password has been updated." ? <button className="primary auth-submit" type="button" onClick={onComplete}>Continue to app</button> : <button className="primary auth-submit" type="submit" disabled={busy}>{busy ? "Updating…" : "Update password"}</button>}
      </form>
    </main>
  );
}
