import { useState, type FormEvent } from "react";

type LoginScreenProps = {
  error: string;
  onSubmit: (email: string, password: string) => Promise<void>;
  onPasswordReset: (email: string) => Promise<void>;
};

export function LoginScreen({ error, onSubmit, onPasswordReset }: LoginScreenProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetMessage, setResetMessage] = useState("");
  const [resetError, setResetError] = useState("");

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit(email.trim(), password);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordReset = async () => {
    const address = email.trim();
    if (!address) {
      setResetMessage("");
      setResetError("Enter your email address first.");
      return;
    }

    setResetting(true);
    setResetMessage("");
    setResetError("");
    try {
      await onPasswordReset(address);
      setResetMessage("If this Firebase account exists, a password reset email has been sent.");
    } catch (reason) {
      setResetError(
        reason instanceof Error ? reason.message : "The reset email could not be sent.",
      );
    } finally {
      setResetting(false);
    }
  };

  return (
    <main className="admin-shell grid min-h-screen place-items-center bg-[#f3fafa] px-4 py-8">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl border border-[#d6e3e4] bg-white p-7 shadow-[0_18px_45px_rgba(22,63,67,0.10)]"
      >
        <div className="grid size-12 place-items-center rounded-lg border border-[#b9a37a]/50 bg-[#243b53] text-lg font-bold text-white">
          99
        </div>
        <p className="mt-7 text-[10px] font-bold uppercase tracking-[0.18em] text-[#9b7e48]">
          99 Jagir commerce
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Admin sign in</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Sign in with an authorized Firebase admin account to manage your store.
        </p>

        <label className="mt-7 block text-sm font-semibold text-slate-700">
          Email address
          <input
            required
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-2 w-full rounded-xl border border-slate-200 px-3.5 py-3 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
          />
        </label>
        <div className="mt-4 flex items-center justify-between gap-3">
          <label htmlFor="admin-password" className="text-sm font-semibold text-slate-700">
            Password
          </label>
          <button
            type="button"
            disabled={resetting}
            onClick={() => void handlePasswordReset()}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 disabled:opacity-50"
          >
            {resetting ? "Sending…" : "Forgot password?"}
          </button>
        </div>
        <input
          id="admin-password"
          required
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="mt-2 w-full rounded-xl border border-slate-200 px-3.5 py-3 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
        />

        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-rose-50 px-3.5 py-3 text-sm text-rose-700">
            {error}
          </p>
        )}
        {resetError && (
          <p role="alert" className="mt-4 rounded-xl bg-rose-50 px-3.5 py-3 text-sm text-rose-700">
            {resetError}
          </p>
        )}
        {resetMessage && (
          <p
            role="status"
            className="mt-4 rounded-xl bg-emerald-50 px-3.5 py-3 text-sm text-emerald-700"
          >
            {resetMessage}
          </p>
        )}

        <button
          disabled={submitting}
          className="mt-6 w-full rounded-xl bg-indigo-600 px-4 py-3.5 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60"
        >
          {submitting ? "Signing in..." : "Sign in to dashboard"}
        </button>
        <p className="mt-5 text-center text-xs leading-5 text-slate-400">
          Admin access is provisioned by your Firebase project owner.
        </p>
      </form>
    </main>
  );
}
