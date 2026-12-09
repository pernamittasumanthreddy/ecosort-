import React, { useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Layers, RefreshCw, Upload, X } from "lucide-react";
import { useToast } from "../context/ToastContext";
import { classifyApi, extractApiError } from "../services/api";
import type { BatchClassificationResponse } from "../types";

export const BatchClassifierPanel: React.FC = () => {
  const { showToast } = useToast();
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [response, setResponse] = useState<BatchClassificationResponse | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleSelect = (fileList: FileList | null) => {
    if (!fileList) return;
    const picked = Array.from(fileList).slice(0, 10);
    setFiles(picked);
    setErrorMsg(null);
    setResponse(null);
  };

  const removeFile = (idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleRunBatch = async () => {
    if (files.length === 0) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await classifyApi.classifyBatch(files);
      setResponse(res.data);
      showToast(`Classified ${res.data.processed_count} item(s) in batch.`, "success");
    } catch (err) {
      setErrorMsg(extractApiError(err, "Batch classification failed."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-borderwarm bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-deep">
              Batch Audit Upload (Up to 10 Images)
            </h2>
            <p className="mt-1 text-xs text-muted">
              Select multiple JPG, PNG, or WEBP waste images to classify a sorting batch in one
              pass.
            </p>
          </div>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-forest/30 bg-cream px-4 py-2 text-xs font-semibold text-forest hover:bg-forest hover:text-white"
          >
            <Upload className="h-4 w-4" />
            Choose Images
          </button>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => handleSelect(e.target.files)}
          />
        </div>

        {files.length > 0 && (
          <div className="mt-5 space-y-4">
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
              {files.map((f, idx) => (
                <div
                  key={`${f.name}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-borderwarm bg-cream/60 px-3 py-2 text-xs"
                >
                  <span className="truncate font-medium text-deep">{f.name}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${f.name}`}
                    onClick={() => removeFile(idx)}
                    className="text-muted hover:text-red-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={handleRunBatch}
              className="inline-flex items-center gap-2 rounded-xl bg-forest px-5 py-2.5 text-sm font-semibold text-white hover:bg-deep disabled:opacity-60"
            >
              {loading ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Running Batch Inference...
                </>
              ) : (
                <>
                  <Layers className="h-4 w-4" />
                  Classify {files.length} Image{files.length > 1 ? "s" : ""}
                </>
              )}
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {response && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-borderwarm bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest">
                <CheckCircle2 className="h-4 w-4" />
                Processed {response.processed_count} of {response.total_submitted} files
              </span>
              <div className="flex flex-wrap gap-2">
                {Object.entries(response.category_summary).map(([cat, cnt]) => (
                  <span
                    key={cat}
                    className="rounded-full border border-borderwarm bg-cream px-3 py-1 text-xs font-semibold text-deep"
                  >
                    {cat}: {cnt}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {response.results.map((item) => (
                <div
                  key={item.id}
                  className="overflow-hidden rounded-xl border border-borderwarm bg-cream/40"
                >
                  {item.image_url && (
                    <img
                      src={item.image_url}
                      alt={item.predicted_label}
                      className="h-36 w-full object-cover"
                    />
                  )}
                  <div className="p-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-base font-bold text-deep">
                        {item.predicted_label}
                      </h3>
                      <span className="font-numeric text-xs font-semibold text-forest">
                        {item.confidence_percentage.toFixed(1)}%
                      </span>
                    </div>
                    <p className="mt-1 truncate text-[11px] text-muted">{item.file_name}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
