import React, { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Camera, Download, FileJson, Plus, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import { DashboardSkeleton } from "../components/SkeletonLoader";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { MainLayout } from "../layouts/MainLayout";
import { analyticsApi, reportsApi } from "../services/api";
import type { DashboardAnalytics } from "../types";

const DATE_FILTERS = [
  { key: "today", label: "Today" },
  { key: "7d", label: "Last 7 Days" },
  { key: "30d", label: "Last 30 Days" },
  { key: "all", label: "All Time" },
];

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [dateRange, setDateRange] = useState("all");
  const [trendMode, setTrendMode] = useState<"daily" | "weekly" | "monthly">("daily");
  const [data, setData] = useState<DashboardAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    setLoading(true);
    analyticsApi
      .userDashboard(dateRange)
      .then((res) => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [dateRange]);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const res = await reportsApi.downloadUserCsv({ date_range: dateRange });
      const blob = new Blob([res.data], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ecosort-report-${dateRange}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("Exported classification report as CSV.", "success");
    } finally {
      setExporting(false);
    }
  };

  const handleExportJson = async () => {
    setExporting(true);
    try {
      const res = await reportsApi.downloadUserJson({ date_range: dateRange });
      const blob = new Blob([res.data], { type: "application/json;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ecosort-report-${dateRange}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("Exported classification report as JSON.", "success");
    } finally {
      setExporting(false);
    }
  };

  const trendData =
    trendMode === "daily"
      ? (data?.trends.daily ?? []).map((d) => ({ label: d.date, count: d.count }))
      : trendMode === "weekly"
      ? (data?.trends.weekly ?? []).map((w) => ({ label: w.week, count: w.count }))
      : (data?.trends.monthly ?? []).map((m) => ({ label: m.month, count: m.count }));

  return (
    <MainLayout>
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-borderwarm pb-6 md:flex-row md:items-end">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-forest">
              Personal Workspace
            </span>
            <h1 className="mt-1 font-display text-3xl font-bold text-deep">
              Welcome, {user?.first_name || user?.username}
            </h1>
            <p className="mt-1 text-sm text-muted">
              Track your sorted waste streams and download personal classification reports.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-xl border border-borderwarm bg-white p-1">
              {DATE_FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setDateRange(f.key)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    dateRange === f.key
                      ? "bg-forest text-white"
                      : "text-muted hover:text-deep"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 rounded-xl border border-borderwarm bg-white px-4 py-2 text-xs font-semibold text-deep hover:border-forest/40 disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5 text-forest" />
              {exporting ? "Exporting..." : "Export CSV"}
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 rounded-xl border border-borderwarm bg-white px-3.5 py-2 text-xs font-semibold text-deep hover:border-forest/40 disabled:opacity-60"
            >
              <FileJson className="h-3.5 w-3.5 text-forest" />
              JSON
            </button>

            <Link
              to="/classify"
              className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 py-2 text-xs font-semibold text-white hover:bg-deep"
            >
              <Plus className="h-3.5 w-3.5" />
              Classify Waste
            </Link>
          </div>
        </div>

        <div className="mt-8">
          {loading ? (
            <DashboardSkeleton />
          ) : !data ? (
            <div className="rounded-2xl border border-borderwarm bg-white p-8 text-center text-sm text-muted">
              Unable to load dashboard statistics right now.
            </div>
          ) : (
            <div className="space-y-8">
              {/* 6 Summary Cards */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
                {[
                  { label: "Total Classified", value: data.total_classifications, accent: "#163D30" },
                  { label: "Plastic", value: data.plastic_count, accent: "#2B6CB0" },
                  { label: "Metal", value: data.metal_count, accent: "#5C6B73" },
                  { label: "Paper", value: data.paper_count, accent: "#A67C52" },
                  { label: "Glass", value: data.glass_count, accent: "#245B45" },
                  { label: "Organic Waste", value: data.organic_count, accent: "#5E8B3D" },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="relative overflow-hidden rounded-2xl border border-borderwarm bg-white p-5 shadow-[0_1px_2px_rgba(22,61,48,0.03)] transition-shadow hover:shadow-card"
                  >
                    <div
                      className="absolute inset-x-0 top-0 h-1"
                      style={{ backgroundColor: stat.accent }}
                    />
                    <div className="flex items-center justify-between pt-0.5">
                      <span className="text-xs font-medium text-muted">{stat.label}</span>
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: stat.accent }}
                      />
                    </div>
                    <p className="mt-3 font-numeric text-3xl font-semibold text-deep">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>

              {data.total_classifications === 0 ? (
                <div className="rounded-2xl border border-borderwarm bg-white p-12 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-forest/10 text-forest">
                    <Camera className="h-6 w-6" />
                  </div>
                  <h2 className="mt-4 font-display text-xl font-bold text-deep">
                    No classifications recorded for this period
                  </h2>
                  <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                    Upload or capture an image of any waste item to start building your segregation
                    records and analytics.
                  </p>
                  <Link
                    to="/classify"
                    className="mt-6 inline-flex items-center gap-2 rounded-xl bg-forest px-6 py-3 text-sm font-semibold text-white hover:bg-deep"
                  >
                    Classify First Item
                  </Link>
                </div>
              ) : (
                <>
                  {/* Charts Row */}
                  <div className="grid gap-6 lg:grid-cols-12">
                    <div className="rounded-2xl border border-borderwarm bg-white p-6 lg:col-span-5">
                      <div className="flex items-center justify-between">
                        <div>
                          <h2 className="font-display text-base font-bold text-deep">
                            Category Distribution
                          </h2>
                          <p className="text-xs text-muted">
                            Most frequent: {data.most_frequent_category || "—"} &middot; Avg
                            confidence {data.average_confidence}%
                          </p>
                        </div>
                      </div>
                      <div className="mt-4 h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={data.category_distribution.filter((d) => d.count > 0)}
                              dataKey="count"
                              nameKey="category"
                              cx="50%"
                              cy="50%"
                              innerRadius={52}
                              outerRadius={88}
                              paddingAngle={3}
                            >
                              {data.category_distribution
                                .filter((d) => d.count > 0)
                                .map((entry) => (
                                  <Cell key={entry.slug} fill={entry.color_hex} />
                                ))}
                            </Pie>
                            <Tooltip />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-borderwarm bg-white p-6 lg:col-span-7">
                      <h2 className="font-display text-base font-bold text-deep">
                        Items Identified per Category
                      </h2>
                      <p className="text-xs text-muted">
                        Direct count from saved classification records
                      </p>
                      <div className="mt-4 h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={data.category_distribution}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#E2DFD3" />
                            <XAxis dataKey="category" tick={{ fontSize: 12, fill: "#1E2521" }} />
                            <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#777D77" }} />
                            <Tooltip />
                            <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                              {data.category_distribution.map((entry) => (
                                <Cell key={entry.slug} fill={entry.color_hex} />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>

                  {/* Activity Trend Line Chart */}
                  <div className="rounded-2xl border border-borderwarm bg-white p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <TrendingUp className="h-4 w-4 text-forest" />
                        <h2 className="font-display text-base font-bold text-deep">
                          Classification Activity Trends
                        </h2>
                      </div>
                      <div className="inline-flex rounded-lg border border-borderwarm bg-cream p-0.5 text-xs">
                        {(["daily", "weekly", "monthly"] as const).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setTrendMode(m)}
                            className={`rounded-md px-3 py-1 font-medium capitalize ${
                              trendMode === m ? "bg-white text-deep shadow-sm" : "text-muted"
                            }`}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 h-60">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={trendData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E2DFD3" />
                          <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#1E2521" }} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#777D77" }} />
                          <Tooltip />
                          <Line
                            type="monotone"
                            dataKey="count"
                            stroke="#245B45"
                            strokeWidth={2.5}
                            dot={{ r: 4, fill: "#245B45" }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Recent Activity */}
                  <div className="rounded-2xl border border-borderwarm bg-white p-6">
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-base font-bold text-deep">
                        Recent Classification Activity
                      </h2>
                      <Link to="/history" className="text-xs font-semibold text-forest hover:underline">
                        View full history
                      </Link>
                    </div>
                    <div className="mt-4 divide-y divide-borderwarm">
                      {data.recent_activity.map((rec) => (
                        <div
                          key={rec.id}
                          className="flex flex-wrap items-center justify-between gap-4 py-3.5"
                        >
                          <div className="flex items-center gap-3.5">
                            {rec.image_url && (
                              <img
                                src={rec.image_url}
                                alt={rec.predicted_label}
                                className="h-12 w-12 rounded-lg border border-borderwarm object-cover"
                              />
                            )}
                            <div>
                              <p className="text-sm font-semibold text-deep">
                                {rec.predicted_label}
                              </p>
                              <p className="text-xs text-muted">
                                {new Date(rec.created_at).toLocaleString()} &middot;{" "}
                                {rec.capture_source === "camera" ? "Camera" : "Upload"}
                              </p>
                            </div>
                          </div>
                          <span className="rounded-full bg-cream px-3 py-1 font-numeric text-xs font-semibold text-forest border border-borderwarm">
                            {rec.confidence_percentage.toFixed(1)}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </section>
    </MainLayout>
  );
};
