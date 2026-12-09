import React, { useState } from "react";
import { AlertCircle, Eye, EyeOff, LogIn } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { MainLayout } from "../layouts/MainLayout";
import { extractApiError } from "../services/api";

const SAMPLE_ACCOUNTS = [
  {
    label: "Standard User",
    username: "alex_green",
    password: "EcoSortDemo123!",
    note: "Personal dashboard, history & CSV export",
  },
  {
    label: "Administrator",
    username: "admin",
    password: "EcoSortAdmin123!",
    note: "Full admin console, user controls & model monitoring",
  },
];

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname?: string } })?.from?.pathname || "/dashboard";

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!username.trim() || !password) {
      setError("Please enter both your username or email and password.");
      return;
    }

    setSubmitting(true);
    try {
      const signedInUser = await login(username.trim(), password);
      if (signedInUser.role === "admin" && from === "/dashboard") {
        navigate("/admin", { replace: true });
      } else {
        navigate(from, { replace: true });
      }
    } catch (err) {
      setError(extractApiError(err, "Invalid credentials. Please check and try again."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainLayout>
      <section className="mx-auto flex max-w-md flex-col justify-center px-4 py-16 sm:py-24">
        <div className="rounded-2xl border border-borderwarm bg-white p-7 sm:p-8">
          <h1 className="font-display text-2xl font-bold text-deep">Welcome back</h1>
          <p className="mt-1.5 text-sm text-muted">
            Sign in to view your dashboard, history, and disposal reports.
          </p>

          {error && (
            <div className="mt-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="login-username" className="block text-xs font-semibold text-deep">
                Username or Email
              </label>
              <input
                id="login-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="alex_green or alex@ecosort.local"
                className="mt-1.5 w-full rounded-xl border border-borderwarm bg-cream/40 px-3.5 py-2.5 text-sm text-ink outline-none focus:border-forest focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-semibold text-deep">
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-borderwarm bg-cream/40 px-3.5 py-2.5 pr-10 text-sm text-ink outline-none focus:border-forest focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-2.5 text-muted hover:text-ink"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-deep disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" />
              {submitting ? "Signing in..." : "Sign In"}
            </button>
          </form>

          {/* Sample Demo Credentials */}
          <div className="mt-6 rounded-xl border border-borderwarm bg-cream/70 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-forest">
              Sample Credentials (Click to Fill)
            </p>
            <div className="mt-2.5 space-y-2">
              {SAMPLE_ACCOUNTS.map((acct) => (
                <button
                  key={acct.username}
                  type="button"
                  onClick={() => {
                    setUsername(acct.username);
                    setPassword(acct.password);
                    setError(null);
                  }}
                  className="w-full rounded-lg border border-borderwarm bg-white px-3 py-2 text-left text-xs transition-colors hover:border-forest/50"
                >
                  <div className="flex items-center justify-between font-semibold text-deep">
                    <span>{acct.label}</span>
                    <span className="font-mono text-[11px] text-forest">{acct.username}</span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between text-[11px] text-muted">
                    <span>{acct.note}</span>
                    <span className="font-mono">{acct.password}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-muted">
            New to EcoSort?{" "}
            <Link to="/register" className="font-semibold text-forest hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </section>
    </MainLayout>
  );
};
