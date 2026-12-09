import React, { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, ChevronLeft, ChevronRight, Eye, Flag, Search, Trash2, X } from "lucide-react";
import { HistorySkeleton } from "../components/SkeletonLoader";
import { useToast } from "../context/ToastContext";
import { useDialogA11y } from "../hooks/useDialogA11y";
import { MainLayout } from "../layouts/MainLayout";
import { historyApi } from "../services/api";
import type { ClassificationRecord } from "../types";

const CATEGORIES = ["all", "plastic", "metal", "paper", "glass", "organic-waste"];

export const HistoryPage: React.FC = () => {
  const { showToast } = useToast();
  const [records, setRecords] = useState<ClassificationRecord[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrev, setHasPrev] = useState(false);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [dateRange, setDateRange] = useState("all");
  const [loading, setLoading] = useState(true);
  const [selectedRecord, setSelectedRecord] = useState<ClassificationRecord | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const detailDialogRef = useDialogA11y(Boolean(selectedRecord), () => setSelectedRecord(null));

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await historyApi.list({
        page,
        search: search.trim() || undefined,
        category: category !== "all" ? category : undefined,
        date_range: dateRange !== "all" ? dateRange : undefined,
      });
      setRecords(res.data.results);
      setCount(res.data.count);
      setHasNext(Boolean(res.data.next));
      setHasPrev(Boolean(res.data.previous));
    } catch {
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, category, dateRange]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleDelete = async (id: number) => {
    setDeletingId(id);
    try {
      await historyApi.remove(id);
      if (selectedRecord?.id === id) setSelectedRecord(null);
      showToast("Classification record deleted.", "info");
      await fetchHistory();
    } finally {
      setDeletingId(null);
    }
  };

  const handleFeedback = async (
    id: number,
    feedback_status: "accurate" | "incorrect",
    user_corrected_label = ""
  ) => {
    const res = await historyApi.submitFeedback(id, {
      feedback_status,
      user_corrected_label,
    });
    setSelectedRecord(res.data);
    showToast(
      feedback_status === "accurate"
        ? "Marked prediction as accurate."
        : "Flagged prediction for review.",
      "success"
    );
    await fetchHistory();
  };

  return (
    <MainLayout>
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="border-b border-borderwarm pb-6">
          <span className="text-xs font-semibold uppercase tracking-wider text-forest">
            Private Records
          </span>
          <h1 className="mt-1 font-display text-3xl font-bold text-deep">
            Classification History
          </h1>
          <p className="mt-1 text-sm text-muted">
            Search, filter, inspect disposal recommendations, or delete your stored records ({count}{" "}
            total).
          </p>
        </div>

        {/* Filters */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Search category..."
              className="w-full rounded-xl border border-borderwarm bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-forest"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Filter by category"
              value={category}
              onChange={(e) => {
                setPage(1);
                setCategory(e.target.value);
              }}
              className="rounded-xl border border-borderwarm bg-white px-3 py-2 text-xs font-medium text-ink outline-none focus:border-forest"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c === "all" ? "All Categories" : c.replace("-", " ").toUpperCase()}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by date range"
              value={dateRange}
              onChange={(e) => {
                setPage(1);
                setDateRange(e.target.value);
              }}
              className="rounded-xl border border-borderwarm bg-white px-3 py-2 text-xs font-medium text-ink outline-none focus:border-forest"
            >
              <option value="all">All Time</option>
              <option value="today">Today</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
            </select>
          </div>
        </div>

        <div className="mt-8">
          {loading ? (
            <HistorySkeleton />
          ) : records.length === 0 ? (
            <div className="rounded-2xl border border-borderwarm bg-white p-12 text-center text-sm text-muted">
              No classification records match your current filters.
            </div>
          ) : (
            <>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {records.map((rec) => (
                  <div
                    key={rec.id}
                    className="overflow-hidden rounded-2xl border border-borderwarm bg-white transition-shadow hover:shadow-card"
                  >
                    <div className="aspect-[16/10] overflow-hidden bg-sand">
                      {rec.image_url && (
                        <img
                          src={rec.image_url}
                          alt={rec.predicted_label}
                          className="h-full w-full object-cover"
                        />
                      )}
                    </div>
                    <div className="p-5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-lg font-bold text-deep">
                          {rec.predicted_label}
                        </h3>
                        <span className="rounded-full bg-forest/10 px-2.5 py-0.5 font-numeric text-xs font-semibold text-forest">
                          {rec.confidence_percentage.toFixed(1)}%
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted">
                        {new Date(rec.created_at).toLocaleString()} &middot;{" "}
                        {rec.capture_source === "camera" ? "Camera" : "Upload"}
                      </p>
                      <div className="mt-4 flex items-center justify-between border-t border-borderwarm pt-3">
                        <button
                          type="button"
                          onClick={() => setSelectedRecord(rec)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest hover:text-deep"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View Details
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === rec.id}
                          onClick={() => handleDelete(rec.id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:text-red-900 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-8 flex items-center justify-between border-t border-borderwarm pt-5">
                <p className="text-xs text-muted">Page {page}</p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={!hasPrev}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 rounded-lg border border-borderwarm bg-white px-3 py-1.5 text-xs font-medium disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={!hasNext}
                    onClick={() => setPage((p) => p + 1)}
                    className="inline-flex items-center gap-1 rounded-lg border border-borderwarm bg-white px-3 py-1.5 text-xs font-medium disabled:opacity-40"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Detail Modal */}
      <AnimatePresence>
        {selectedRecord && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-deep/60 p-4 backdrop-blur-sm"
            onClick={() => setSelectedRecord(null)}
          >
            <motion.div
              ref={detailDialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="history-modal-title"
              tabIndex={-1}
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-borderwarm bg-white p-6 outline-none"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wide text-forest">
                    Classification Record #{selectedRecord.id}
                  </span>
                  <h2 id="history-modal-title" className="mt-1 font-display text-2xl font-bold text-deep">
                    {selectedRecord.predicted_label} ({selectedRecord.confidence_percentage.toFixed(1)}%)
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedRecord(null)}
                  className="rounded-lg p-1.5 text-muted hover:bg-cream"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {selectedRecord.image_url && (
                <img
                  src={selectedRecord.image_url}
                  alt={selectedRecord.predicted_label}
                  className="mt-4 max-h-64 w-full rounded-xl border border-borderwarm object-cover"
                />
              )}

              <div className="mt-5 grid gap-3 sm:grid-cols-3 text-xs">
                <div className="rounded-xl bg-cream p-3">
                  <span className="text-muted">Recorded At</span>
                  <p className="mt-0.5 font-semibold text-ink">
                    {new Date(selectedRecord.created_at).toLocaleString()}
                  </p>
                </div>
                <div className="rounded-xl bg-cream p-3">
                  <span className="text-muted">Inference Speed</span>
                  <p className="mt-0.5 font-semibold text-ink">
                    {selectedRecord.processing_time_ms} ms
                  </p>
                </div>
                <div className="rounded-xl bg-cream p-3">
                  <span className="text-muted">Model Version</span>
                  <p className="mt-0.5 font-semibold text-ink">
                    {selectedRecord.model_version_name}
                  </p>
                </div>
              </div>

              {selectedRecord.recommendation && (
                <div className="mt-5 rounded-xl border border-borderwarm bg-cream/50 p-4">
                  <h3 className="font-display text-sm font-bold text-deep">
                    Disposal Guidance
                  </h3>
                  <p className="mt-1 text-xs text-muted">{selectedRecord.recommendation.summary}</p>
                  <ul className="mt-3 list-disc space-y-1 pl-4 text-xs text-ink/90">
                    {selectedRecord.recommendation.instructions.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-borderwarm pt-4">
                <span className="text-xs text-muted">
                  Prediction review:{" "}
                  <strong className="text-deep capitalize">
                    {selectedRecord.feedback_status || "unreviewed"}
                  </strong>
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleFeedback(selectedRecord.id, "accurate")}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-forest/30 bg-forest/10 px-3 py-1.5 text-xs font-semibold text-forest hover:bg-forest hover:text-white"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Confirm Accurate
                  </button>
                  <button
                    type="button"
                    onClick={() => handleFeedback(selectedRecord.id, "incorrect")}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                  >
                    <Flag className="h-3.5 w-3.5" />
                    Flag Misclassification
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MainLayout>
  );
};
