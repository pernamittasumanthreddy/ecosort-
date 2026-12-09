import React, { useCallback, useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileEdit,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { MainLayout } from "../layouts/MainLayout";
import {
  adminApi,
  categoriesApi,
  extractApiError,
  reportsApi,
} from "../services/api";
import type {
  AdminAnalytics,
  AdminUserItem,
  ClassificationRecord,
  DisposalRecommendation,
} from "../types";

type AdminTab = "overview" | "users" | "records" | "recommendations" | "errors";

export const AdminPage: React.FC = () => {
  const [tab, setTab] = useState<AdminTab>("overview");
  const [dateRange, setDateRange] = useState("all");
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [userSearch, setUserSearch] = useState("");
  const [records, setRecords] = useState<ClassificationRecord[]>([]);
  const [feedbackFilter, setFeedbackFilter] = useState("all");
  const [recommendations, setRecommendations] = useState<DisposalRecommendation[]>([]);
  const [editingRec, setEditingRec] = useState<DisposalRecommendation | null>(null);
  const [recSummary, setRecSummary] = useState("");
  const [recInstructionsText, setRecInstructionsText] = useState("");
  const [recSafety, setRecSafety] = useState("");
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [aRes, uRes, cRes, rRes] = await Promise.all([
        adminApi.analytics(dateRange),
        adminApi.users({ search: userSearch || undefined }),
        adminApi.classifications({
          date_range: dateRange,
          feedback_status: feedbackFilter !== "all" ? feedbackFilter : undefined,
        }),
        categoriesApi.recommendations(),
      ]);
      setAnalytics(aRes.data);
      setUsers(uRes.data.results);
      setRecords(cRes.data.results);
      setRecommendations(rRes.data);
    } catch {
      // Handled per view
    } finally {
      setLoading(false);
    }
  }, [dateRange, userSearch, feedbackFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggleActive = async (u: AdminUserItem) => {
    setStatusNotice(null);
    try {
      await adminApi.updateUser(u.id, { is_active: !u.is_active });
      setStatusNotice(`Updated ${u.username} status.`);
      loadData();
    } catch (err) {
      setStatusNotice(extractApiError(err, "Cannot update user."));
    }
  };

  const handleToggleRole = async (u: AdminUserItem) => {
    setStatusNotice(null);
    try {
      const nextRole = u.role === "admin" ? "user" : "admin";
      await adminApi.updateUser(u.id, { role: nextRole });
      setStatusNotice(`Updated ${u.username} role to ${nextRole}.`);
      loadData();
    } catch (err) {
      setStatusNotice(extractApiError(err, "Cannot update role."));
    }
  };

  const handleDeleteUser = async (u: AdminUserItem) => {
    setStatusNotice(null);
    try {
      await adminApi.deleteUser(u.id);
      setStatusNotice(`Deleted user ${u.username}.`);
      loadData();
    } catch (err) {
      setStatusNotice(extractApiError(err, "Cannot delete user."));
    }
  };

  const handleExportAdminCsv = async () => {
    const res = await reportsApi.downloadAdminCsv({ date_range: dateRange });
    const blob = new Blob([res.data], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ecosort-admin-report-${dateRange}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportErrorLogsCsv = async () => {
    const res = await reportsApi.downloadAdminErrorsCsv();
    const blob = new Blob([res.data], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ecosort-error-logs.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportAuditLogsCsv = async () => {
    const res = await reportsApi.downloadAdminAuditCsv();
    const blob = new Blob([res.data], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ecosort-admin-audit-logs.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const openRecEditor = (rec: DisposalRecommendation) => {
    setEditingRec(rec);
    setRecSummary(rec.summary);
    setRecInstructionsText(rec.instructions.join("\n"));
    setRecSafety(rec.safety_precautions);
  };

  const saveRecommendation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRec) return;
    const instructions = recInstructionsText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    await adminApi.updateRecommendation(editingRec.id, {
      summary: recSummary,
      instructions,
      safety_precautions: recSafety,
    });
    setEditingRec(null);
    setStatusNotice(`Saved disposal guidance for ${editingRec.category_name}.`);
    loadData();
  };

  return (
    <MainLayout>
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-borderwarm pb-6 md:flex-row md:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-forest">
              <ShieldCheck className="h-3.5 w-3.5" />
              Administration Console
            </span>
            <h1 className="mt-1 font-display text-3xl font-bold text-deep">
              EcoSort Operations &amp; Monitoring
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Admin date filter"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="rounded-xl border border-borderwarm bg-white px-3 py-2 text-xs font-medium"
            >
              <option value="all">All Time</option>
              <option value="today">Today</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
            </select>

            <button
              type="button"
              onClick={handleExportAdminCsv}
              className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 py-2 text-xs font-semibold text-white hover:bg-deep"
            >
              <Download className="h-3.5 w-3.5" />
              Export All CSV
            </button>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="mt-6 flex flex-wrap gap-2">
          {(
            [
              ["overview", "Overview & Model"],
              ["users", "Users"],
              ["records", "All Classifications"],
              ["recommendations", "Disposal Rules"],
              ["errors", "Errors & Audit Log"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                tab === key
                  ? "bg-deep text-white"
                  : "border border-borderwarm bg-white text-ink hover:bg-sand/50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {statusNotice && (
          <div className="mt-4 rounded-xl border border-forest/25 bg-forest/5 px-4 py-3 text-xs font-medium text-forest">
            {statusNotice}
          </div>
        )}

        <div className="mt-6">
          {loading && !analytics ? (
            <div className="h-64 animate-pulse rounded-2xl bg-sand" />
          ) : tab === "overview" && analytics ? (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-borderwarm bg-white p-5">
                  <span className="text-xs text-muted">Total Classifications</span>
                  <p className="mt-2 font-numeric text-3xl font-semibold text-deep">
                    {analytics.total_classifications}
                  </p>
                </div>
                <div className="rounded-2xl border border-borderwarm bg-white p-5">
                  <span className="text-xs text-muted">Registered / Active Users</span>
                  <p className="mt-2 font-numeric text-3xl font-semibold text-deep">
                    {analytics.total_users} / {analytics.active_users}
                  </p>
                </div>
                <div className="rounded-2xl border border-borderwarm bg-white p-5">
                  <span className="text-xs text-muted">Classification Errors</span>
                  <p className="mt-2 font-numeric text-3xl font-semibold text-amber-800">
                    {analytics.error_count}
                  </p>
                </div>
                <div className="rounded-2xl border border-borderwarm bg-white p-5">
                  <span className="text-xs text-muted">ML Model Status</span>
                  <p className="mt-2 flex items-center gap-2 text-sm font-bold text-deep">
                    {analytics.model_status.is_available ? (
                      <>
                        <CheckCircle2 className="h-4 w-4 text-forest" />
                        Online ({analytics.model_status.version})
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="h-4 w-4 text-amber-700" />
                        Unavailable
                      </>
                    )}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-borderwarm bg-white p-6">
                <h2 className="font-display text-base font-bold text-deep">
                  System-Wide Category Distribution
                </h2>
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.category_distribution}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2DFD3" />
                      <XAxis dataKey="category" tick={{ fontSize: 12 }} />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                        {analytics.category_distribution.map((c) => (
                          <Cell key={c.slug} fill={c.color_hex} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          ) : tab === "users" ? (
            <div className="rounded-2xl border border-borderwarm bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-forest" />
                  <h2 className="font-display text-base font-bold text-deep">
                    Registered Accounts
                  </h2>
                </div>
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search username or email..."
                  className="rounded-xl border border-borderwarm px-3 py-1.5 text-xs outline-none focus:border-forest"
                />
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-borderwarm text-muted uppercase">
                      <th className="py-2.5 pr-4">User</th>
                      <th className="py-2.5 px-4">Role</th>
                      <th className="py-2.5 px-4">Classifications</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 pl-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-borderwarm">
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td className="py-3 pr-4">
                          <p className="font-semibold text-deep">{u.username}</p>
                          <p className="text-muted">{u.email}</p>
                        </td>
                        <td className="py-3 px-4 capitalize">{u.role}</td>
                        <td className="py-3 px-4 font-numeric">{u.classification_count}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-semibold ${
                              u.is_active
                                ? "bg-forest/10 text-forest"
                                : "bg-red-100 text-red-800"
                            }`}
                          >
                            {u.is_active ? "Active" : "Disabled"}
                          </span>
                        </td>
                        <td className="py-3 pl-4 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => handleToggleActive(u)}
                            className="rounded-lg border border-borderwarm px-2.5 py-1 font-medium hover:bg-cream"
                          >
                            {u.is_active ? "Disable" : "Enable"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleRole(u)}
                            className="rounded-lg border border-borderwarm px-2.5 py-1 font-medium hover:bg-cream"
                          >
                            Make {u.role === "admin" ? "User" : "Admin"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(u)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 font-medium text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : tab === "records" ? (
            <div className="rounded-2xl border border-borderwarm bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-base font-bold text-deep">
                  Recent Classification Records (All Users)
                </h2>
                <select
                  aria-label="Filter by feedback status"
                  value={feedbackFilter}
                  onChange={(e) => setFeedbackFilter(e.target.value)}
                  className="rounded-xl border border-borderwarm bg-white px-3 py-1.5 text-xs font-medium outline-none focus:border-forest"
                >
                  <option value="all">All Feedback States</option>
                  <option value="incorrect">Flagged Misclassifications</option>
                  <option value="accurate">Confirmed Accurate</option>
                  <option value="unreviewed">Unreviewed</option>
                </select>
              </div>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-borderwarm text-muted uppercase">
                      <th className="py-2.5 pr-4">ID</th>
                      <th className="py-2.5 px-4">User</th>
                      <th className="py-2.5 px-4">Category</th>
                      <th className="py-2.5 px-4">Confidence</th>
                      <th className="py-2.5 px-4">Feedback</th>
                      <th className="py-2.5 px-4">Source</th>
                      <th className="py-2.5 pl-4">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-borderwarm">
                    {records.map((r) => (
                      <tr key={r.id}>
                        <td className="py-3 pr-4 font-numeric">#{r.id}</td>
                        <td className="py-3 px-4">{r.username}</td>
                        <td className="py-3 px-4 font-semibold text-deep">{r.predicted_label}</td>
                        <td className="py-3 px-4 font-numeric">
                          {r.confidence_percentage.toFixed(1)}%
                        </td>
                        <td className="py-3 px-4 capitalize">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              r.feedback_status === "incorrect"
                                ? "bg-amber-100 text-amber-900"
                                : r.feedback_status === "accurate"
                                ? "bg-forest/10 text-forest"
                                : "bg-sand text-muted"
                            }`}
                          >
                            {r.feedback_status || "unreviewed"}
                          </span>
                        </td>
                        <td className="py-3 px-4 capitalize">{r.capture_source}</td>
                        <td className="py-3 pl-4 text-muted">
                          {new Date(r.created_at).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : tab === "recommendations" ? (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="space-y-4">
                {recommendations.map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-2xl border border-borderwarm bg-white p-5"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-base font-bold text-deep">
                        {rec.category_name}
                      </h3>
                      <button
                        type="button"
                        onClick={() => openRecEditor(rec)}
                        className="inline-flex items-center gap-1 rounded-lg border border-borderwarm px-3 py-1.5 text-xs font-semibold text-forest hover:bg-cream"
                      >
                        <FileEdit className="h-3.5 w-3.5" />
                        Edit
                      </button>
                    </div>
                    <p className="mt-2 text-xs text-muted">{rec.summary}</p>
                  </div>
                ))}
              </div>

              {editingRec && (
                <form
                  onSubmit={saveRecommendation}
                  className="rounded-2xl border border-borderwarm bg-white p-6 space-y-4 self-start"
                >
                  <h3 className="font-display text-lg font-bold text-deep">
                    Edit {editingRec.category_name} Guidance
                  </h3>
                  <div>
                    <label className="block text-xs font-semibold text-deep">Summary</label>
                    <textarea
                      rows={2}
                      value={recSummary}
                      onChange={(e) => setRecSummary(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-borderwarm p-2.5 text-xs outline-none focus:border-forest"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-deep">
                      Step-by-step Instructions (one per line)
                    </label>
                    <textarea
                      rows={5}
                      value={recInstructionsText}
                      onChange={(e) => setRecInstructionsText(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-borderwarm p-2.5 text-xs outline-none focus:border-forest"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-deep">
                      Safety Precautions
                    </label>
                    <textarea
                      rows={2}
                      value={recSafety}
                      onChange={(e) => setRecSafety(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-borderwarm p-2.5 text-xs outline-none focus:border-forest"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="rounded-xl bg-forest px-4 py-2 text-xs font-semibold text-white hover:bg-deep"
                    >
                      Save Recommendation
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingRec(null)}
                      className="rounded-xl border border-borderwarm px-4 py-2 text-xs font-medium"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-borderwarm bg-white p-6">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-deep">
                    Classification Error Logs
                  </h2>
                  <button
                    type="button"
                    onClick={handleExportErrorLogsCsv}
                    className="inline-flex items-center gap-1 rounded-lg border border-borderwarm px-2.5 py-1 text-xs font-semibold text-forest hover:bg-cream"
                  >
                    <Download className="h-3.5 w-3.5" />
                    CSV
                  </button>
                </div>
                <div className="mt-4 space-y-3">
                  {analytics?.recent_errors.length ? (
                    analytics.recent_errors.map((err) => (
                      <div
                        key={err.id}
                        className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs"
                      >
                        <div className="flex justify-between font-semibold text-amber-950">
                          <span>{err.error_code}</span>
                          <span>{new Date(err.created_at).toLocaleString()}</span>
                        </div>
                        <p className="mt-1 text-amber-900">{err.error_message}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-muted">No classification errors logged.</p>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-borderwarm bg-white p-6">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-deep">
                    Admin Activity Trail
                  </h2>
                  <button
                    type="button"
                    onClick={handleExportAuditLogsCsv}
                    className="inline-flex items-center gap-1 rounded-lg border border-borderwarm px-2.5 py-1 text-xs font-semibold text-forest hover:bg-cream"
                  >
                    <Download className="h-3.5 w-3.5" />
                    CSV
                  </button>
                </div>
                <div className="mt-4 space-y-3">
                  {analytics?.recent_admin_logs.length ? (
                    analytics.recent_admin_logs.map((log) => (
                      <div
                        key={log.id}
                        className="rounded-xl border border-borderwarm bg-cream/60 p-3 text-xs"
                      >
                        <div className="flex justify-between font-semibold text-deep">
                          <span>
                            {log.admin_user__username || "system"} &middot; {log.action}
                          </span>
                          <span className="text-muted">
                            {new Date(log.created_at).toLocaleString()}
                          </span>
                        </div>
                        <p className="mt-1 text-muted">
                          {log.target_type} ({log.target_id})
                        </p>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-muted">No admin actions recorded yet.</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </MainLayout>
  );
};
