import React, { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Database, Layers } from "lucide-react";
import { MainLayout } from "../layouts/MainLayout";
import { analyticsApi } from "../services/api";
import type { ModelInfo } from "../types";

export const ModelInfoPage: React.FC = () => {
  const [info, setInfo] = useState<ModelInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyticsApi
      .modelInfo()
      .then((res) => setInfo(res.data))
      .catch(() => setInfo(null))
      .finally(() => setLoading(false));
  }, []);

  const metrics = info?.evaluation_metrics;

  return (
    <MainLayout>
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="border-b border-borderwarm pb-6">
          <span className="text-xs font-semibold uppercase tracking-wider text-forest">
            Transparency &amp; Evaluation
          </span>
          <h1 className="mt-1 font-display text-3xl font-bold text-deep">
            ML Model &amp; Dataset Information
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            Live status, dataset composition audit, and held-out test set metrics generated directly
            from EcoSort&apos;s evaluation pipeline.
          </p>
        </div>

        {loading ? (
          <div className="mt-8 space-y-4">
            <div className="h-32 animate-pulse rounded-2xl bg-sand" />
            <div className="h-64 animate-pulse rounded-2xl bg-sand" />
          </div>
        ) : !info ? (
          <div className="mt-8 rounded-2xl border border-borderwarm bg-white p-8 text-sm text-muted">
            Unable to retrieve model metadata from the API.
          </div>
        ) : (
          <div className="mt-8 space-y-8">
            {/* Model Status */}
            <div className="rounded-2xl border border-borderwarm bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                      info.model_available
                        ? "bg-forest/10 text-forest"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {info.model_available ? (
                      <CheckCircle2 className="h-5 w-5" />
                    ) : (
                      <AlertTriangle className="h-5 w-5" />
                    )}
                  </div>
                  <div>
                    <h2 className="font-display text-lg font-bold text-deep">
                      {info.model_available
                        ? "Trained MobileNetV2 Model Active"
                        : "Trained Model Weights Not Loaded"}
                    </h2>
                    <p className="text-xs text-muted">
                      Version: {info.model_version} &middot; Classes:{" "}
                      {info.classes.join(", ")}
                    </p>
                  </div>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    info.model_available
                      ? "bg-forest/10 text-forest"
                      : "bg-amber-100 text-amber-900"
                  }`}
                >
                  {info.model_available ? "Ready for Inference" : "Unavailable"}
                </span>
              </div>
              {info.load_error && (
                <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
                  {info.load_error}
                </p>
              )}
            </div>

            {/* Evaluation Metrics */}
            {metrics ? (
              <>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    { label: "Test Accuracy", val: `${(metrics.accuracy * 100).toFixed(2)}%` },
                    {
                      label: "Macro Precision",
                      val: `${(metrics.precision_macro * 100).toFixed(2)}%`,
                    },
                    { label: "Macro Recall", val: `${(metrics.recall_macro * 100).toFixed(2)}%` },
                    { label: "Macro F1-Score", val: `${(metrics.f1_macro * 100).toFixed(2)}%` },
                  ].map((m) => (
                    <div
                      key={m.label}
                      className="rounded-2xl border border-borderwarm bg-white p-5"
                    >
                      <span className="text-xs font-medium text-muted">{m.label}</span>
                      <p className="mt-2 font-numeric text-3xl font-semibold text-forest">
                        {m.val}
                      </p>
                      <span className="mt-1 block text-[11px] text-muted">
                        Held-out test set ({metrics.test_samples} images)
                      </span>
                    </div>
                  ))}
                </div>

                {/* Per-class performance */}
                <div className="rounded-2xl border border-borderwarm bg-white p-6">
                  <div className="flex items-center gap-2">
                    <Layers className="h-4 w-4 text-forest" />
                    <h2 className="font-display text-lg font-bold text-deep">
                      Per-Class Performance
                    </h2>
                  </div>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-borderwarm text-xs uppercase text-muted">
                          <th className="py-2.5 pr-4">Category</th>
                          <th className="py-2.5 px-4">Precision</th>
                          <th className="py-2.5 px-4">Recall</th>
                          <th className="py-2.5 px-4">F1-Score</th>
                          <th className="py-2.5 pl-4">Test Support</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-borderwarm">
                        {Object.entries(metrics.per_class).map(([cls, row]) => (
                          <tr key={cls}>
                            <td className="py-3 pr-4 font-semibold text-deep">{cls}</td>
                            <td className="py-3 px-4 font-numeric">
                              {(row.precision * 100).toFixed(1)}%
                            </td>
                            <td className="py-3 px-4 font-numeric">
                              {(row.recall * 100).toFixed(1)}%
                            </td>
                            <td className="py-3 px-4 font-numeric">
                              {(row.f1_score * 100).toFixed(1)}%
                            </td>
                            <td className="py-3 pl-4 font-numeric text-muted">{row.support}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Confusion Matrix */}
                <div className="rounded-2xl border border-borderwarm bg-white p-6">
                  <h2 className="font-display text-lg font-bold text-deep">
                    Test Confusion Matrix
                  </h2>
                  <p className="mt-1 text-xs text-muted">
                    Rows represent true labels; columns represent predicted labels.
                  </p>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full border-collapse text-center text-xs">
                      <thead>
                        <tr>
                          <th className="border border-borderwarm bg-cream px-3 py-2 text-left text-muted">
                            True \ Pred
                          </th>
                          {metrics.classes.map((c) => (
                            <th
                              key={c}
                              className="border border-borderwarm bg-cream px-3 py-2 font-semibold text-deep"
                            >
                              {c}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {metrics.confusion_matrix.map((row, rIdx) => (
                          <tr key={metrics.classes[rIdx]}>
                            <th className="border border-borderwarm bg-cream px-3 py-2 text-left font-semibold text-deep">
                              {metrics.classes[rIdx]}
                            </th>
                            {row.map((val, cIdx) => (
                              <td
                                key={cIdx}
                                className={`border border-borderwarm px-3 py-2 font-numeric ${
                                  rIdx === cIdx
                                    ? "bg-forest/15 font-bold text-forest"
                                    : val > 0
                                    ? "bg-amber-50 text-amber-900"
                                    : "text-muted"
                                }`}
                              >
                                {val}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            ) : (
              <div className="rounded-2xl border border-borderwarm bg-white p-6 text-sm text-muted">
                Evaluation metrics file has not been generated yet. Run{" "}
                <code>python -m ml.evaluation.evaluate_model</code> after training.
              </div>
            )}

            {/* Dataset Audit */}
            {info.dataset_audit && (
              <div className="rounded-2xl border border-borderwarm bg-white p-6">
                <div className="flex items-center gap-2">
                  <Database className="h-4 w-4 text-forest" />
                  <h2 className="font-display text-lg font-bold text-deep">
                    Dataset Composition &amp; Audit
                  </h2>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted">
                  {info.dataset_audit.sources?.trashnet?.notes}
                </p>
                {info.dataset_audit.balanced_total_per_class && (
                  <div className="mt-4 grid gap-3 sm:grid-cols-5">
                    {Object.entries(info.dataset_audit.balanced_total_per_class).map(
                      ([cls, total]) => (
                        <div key={cls} className="rounded-xl bg-cream p-3.5">
                          <span className="text-xs font-medium text-muted">{cls}</span>
                          <p className="mt-1 font-numeric text-xl font-semibold text-deep">
                            {total}
                          </p>
                        </div>
                      )
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>
    </MainLayout>
  );
};
