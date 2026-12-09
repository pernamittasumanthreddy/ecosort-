import React, { useState } from "react";
import { AlertCircle, UserPlus } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { MainLayout } from "../layouts/MainLayout";
import { extractApiError } from "../services/api";

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    username: "",
    email: "",
    first_name: "",
    last_name: "",
    organization: "",
    location: "",
    password: "",
    password_confirm: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (field: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (form.username.trim().length < 3) {
      setError("Username must be at least 3 characters.");
      return;
    }
    if (!form.email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (form.password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (form.password !== form.password_confirm) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await register(form);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(extractApiError(err, "Registration failed. Please check your details."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainLayout>
      <section className="mx-auto max-w-xl px-4 py-14 sm:py-20">
        <div className="rounded-2xl border border-borderwarm bg-white p-7 sm:p-8">
          <h1 className="font-display text-2xl font-bold text-deep">Create your EcoSort account</h1>
          <p className="mt-1.5 text-sm text-muted">
            Save your waste classifications, track material breakdown, and export CSV reports.
          </p>

          {error && (
            <div className="mt-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-deep">First Name</label>
                <input
                  type="text"
                  value={form.first_name}
                  onChange={(e) => handleChange("first_name", e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-borderwarm bg-cream/40 px-3.5 py-2.5 text-sm outline-none focus:border-forest focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-deep">Last Name</label>
                <input
                  type="text"
                  value={form.last_name}
                  onChange={(e) => handleChange("last_name", e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-borderwarm bg-cream/40 px-3.5 py-2.5 text-sm outline-none focus:border-forest focus:bg-white"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-deep">Username *</label>
                <input
                  type="text"
                  required
                  value={form.username}
                  onChange={(e) => handleChange("username", e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-borderwarm bg-cream/40 px-3.5 py-2.5 text-sm outline-none focus:border-forest focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-deep">Email *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => handleChange("email", e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-borderwarm bg-cream/40 px-3.5 py-2.5 text-sm outline-none focus:border-forest focus:bg-white"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-deep">
                  Organization / Campus (optional)
                </label>
                <input
                  type="text"
                  value={form.organization}
                  onChange={(e) => handleChange("organization", e.target.value)}
                  placeholder="Household, School, Facility..."
                  className="mt-1.5 w-full rounded-xl border border-borderwarm bg-cream/40 px-3.5 py-2.5 text-sm outline-none focus:border-forest focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-deep">City / Location (optional)</label>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => handleChange("location", e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-borderwarm bg-cream/40 px-3.5 py-2.5 text-sm outline-none focus:border-forest focus:bg-white"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-deep">Password *</label>
                <input
                  type="password"
                  required
                  value={form.password}
                  onChange={(e) => handleChange("password", e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="mt-1.5 w-full rounded-xl border border-borderwarm bg-cream/40 px-3.5 py-2.5 text-sm outline-none focus:border-forest focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-deep">Confirm Password *</label>
                <input
                  type="password"
                  required
                  value={form.password_confirm}
                  onChange={(e) => handleChange("password_confirm", e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-borderwarm bg-cream/40 px-3.5 py-2.5 text-sm outline-none focus:border-forest focus:bg-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-deep disabled:opacity-60"
            >
              <UserPlus className="h-4 w-4" />
              {submitting ? "Creating Account..." : "Create Account"}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-muted">
            Already registered?{" "}
            <Link to="/login" className="font-semibold text-forest hover:underline">
              Sign in here
            </Link>
          </p>
        </div>
      </section>
    </MainLayout>
  );
};
