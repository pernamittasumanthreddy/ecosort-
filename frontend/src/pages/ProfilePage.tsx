import React, { useEffect, useState } from "react";
import { Archive, CheckCircle2, KeyRound, Save } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { MainLayout } from "../layouts/MainLayout";
import { authApi, extractApiError, reportsApi } from "../services/api";

export const ProfilePage: React.FC = () => {
  const { user, refreshProfile } = useAuth();
  const { showToast } = useToast();
  const [downloadingArchive, setDownloadingArchive] = useState(false);
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    organization: "",
    location: "",
    bio: "",
  });
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwForm, setPwForm] = useState({
    current_password: "",
    new_password: "",
    new_password_confirm: "",
  });
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [pwErr, setPwErr] = useState<string | null>(null);
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({
        first_name: user.first_name || "",
        last_name: user.last_name || "",
        email: user.email || "",
        organization: user.profile?.organization || "",
        location: user.profile?.location || "",
        bio: user.profile?.bio || "",
      });
    }
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setProfileErr(null);
    setSavingProfile(true);
    try {
      await authApi.updateProfile(form);
      await refreshProfile();
      setProfileMsg("Profile updated successfully.");
    } catch (err) {
      setProfileErr(extractApiError(err, "Unable to update profile."));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    setPwErr(null);
    if (pwForm.new_password !== pwForm.new_password_confirm) {
      setPwErr("New passwords do not match.");
      return;
    }
    setSavingPw(true);
    try {
      await authApi.changePassword(pwForm);
      setPwMsg("Password updated successfully.");
      setPwForm({ current_password: "", new_password: "", new_password_confirm: "" });
    } catch (err) {
      setPwErr(extractApiError(err, "Unable to update password."));
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <MainLayout>
      <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="border-b border-borderwarm pb-6">
          <span className="text-xs font-semibold uppercase tracking-wider text-forest">
            Account Settings
          </span>
          <h1 className="mt-1 font-display text-3xl font-bold text-deep">
            Profile &amp; Security
          </h1>
          <p className="mt-1 text-sm text-muted">
            Signed in as <strong className="text-ink">{user?.username}</strong> ({user?.role})
          </p>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          <form
            onSubmit={handleSaveProfile}
            className="rounded-2xl border border-borderwarm bg-white p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-deep">Profile Information</h2>

            {profileMsg && (
              <div className="flex items-center gap-2 rounded-xl bg-forest/10 p-3 text-xs font-medium text-forest">
                <CheckCircle2 className="h-4 w-4" />
                {profileMsg}
              </div>
            )}
            {profileErr && (
              <div className="rounded-xl bg-red-50 p-3 text-xs text-red-900">{profileErr}</div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-deep">First Name</label>
                <input
                  type="text"
                  value={form.first_name}
                  onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-borderwarm px-3 py-2 text-sm outline-none focus:border-forest"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-deep">Last Name</label>
                <input
                  type="text"
                  value={form.last_name}
                  onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-borderwarm px-3 py-2 text-sm outline-none focus:border-forest"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-deep">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-1 w-full rounded-xl border border-borderwarm px-3 py-2 text-sm outline-none focus:border-forest"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-deep">Organization</label>
                <input
                  type="text"
                  value={form.organization}
                  onChange={(e) => setForm({ ...form, organization: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-borderwarm px-3 py-2 text-sm outline-none focus:border-forest"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-deep">Location</label>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-borderwarm px-3 py-2 text-sm outline-none focus:border-forest"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-deep">Bio / Notes</label>
              <textarea
                rows={3}
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                className="mt-1 w-full rounded-xl border border-borderwarm px-3 py-2 text-sm outline-none focus:border-forest"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 rounded-xl bg-forest px-5 py-2.5 text-sm font-semibold text-white hover:bg-deep disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {savingProfile ? "Saving..." : "Save Changes"}
            </button>
          </form>

          <form
            onSubmit={handleChangePassword}
            className="rounded-2xl border border-borderwarm bg-white p-6 space-y-4 self-start"
          >
            <h2 className="font-display text-lg font-bold text-deep">Change Password</h2>

            {pwMsg && (
              <div className="flex items-center gap-2 rounded-xl bg-forest/10 p-3 text-xs font-medium text-forest">
                <CheckCircle2 className="h-4 w-4" />
                {pwMsg}
              </div>
            )}
            {pwErr && (
              <div className="rounded-xl bg-red-50 p-3 text-xs text-red-900">{pwErr}</div>
            )}

            <div>
              <label className="block text-xs font-semibold text-deep">Current Password</label>
              <input
                type="password"
                required
                value={pwForm.current_password}
                onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })}
                className="mt-1 w-full rounded-xl border border-borderwarm px-3 py-2 text-sm outline-none focus:border-forest"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-deep">New Password</label>
              <input
                type="password"
                required
                value={pwForm.new_password}
                onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })}
                className="mt-1 w-full rounded-xl border border-borderwarm px-3 py-2 text-sm outline-none focus:border-forest"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-deep">Confirm New Password</label>
              <input
                type="password"
                required
                value={pwForm.new_password_confirm}
                onChange={(e) => setPwForm({ ...pwForm, new_password_confirm: e.target.value })}
                className="mt-1 w-full rounded-xl border border-borderwarm px-3 py-2 text-sm outline-none focus:border-forest"
              />
            </div>

            <button
              type="submit"
              disabled={savingPw}
              className="inline-flex items-center gap-2 rounded-xl border border-forest px-5 py-2.5 text-sm font-semibold text-forest hover:bg-forest hover:text-white disabled:opacity-60"
            >
              <KeyRound className="h-4 w-4" />
              {savingPw ? "Updating..." : "Update Password"}
            </button>
          </form>
        </div>

        <div className="mt-8 rounded-2xl border border-borderwarm bg-white p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-base font-bold text-deep">
                Personal Data Portability Archive
              </h2>
              <p className="mt-1 text-xs text-muted">
                Download a ZIP bundle containing your profile details, classification history JSON,
                and spreadsheet CSV.
              </p>
            </div>
            <button
              type="button"
              disabled={downloadingArchive}
              onClick={async () => {
                setDownloadingArchive(true);
                try {
                  const res = await reportsApi.downloadUserArchive();
                  const blob = new Blob([res.data], { type: "application/zip" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `ecosort-data-${user?.username || "archive"}.zip`;
                  a.click();
                  URL.revokeObjectURL(url);
                  showToast("Downloaded personal data archive (.zip).", "success");
                } finally {
                  setDownloadingArchive(false);
                }
              }}
              className="inline-flex items-center gap-2 self-start rounded-xl bg-deep px-4 py-2.5 text-xs font-semibold text-white hover:bg-forest disabled:opacity-60"
            >
              <Archive className="h-4 w-4" />
              {downloadingArchive ? "Preparing Archive..." : "Download Data Archive (.zip)"}
            </button>
          </div>
        </div>
      </section>
    </MainLayout>
  );
};
