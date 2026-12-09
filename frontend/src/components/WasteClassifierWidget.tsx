import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  Leaf,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { classifyApi, extractApiError } from "../services/api";
import type { ClassificationRecord } from "../types";

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

interface Props {
  onClassified?: (record: ClassificationRecord) => void;
}

export const WasteClassifierWidget: React.FC<Props> = ({ onClassified }) => {
  const { isAuthenticated } = useAuth();
  const [mode, setMode] = useState<"upload" | "camera">("upload");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [captureSource, setCaptureSource] = useState<"upload" | "camera">("upload");

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [modelUnavailableMsg, setModelUnavailableMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ClassificationRecord | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileSelection = (file: File | undefined | null, source: "upload" | "camera") => {
    setErrorMsg(null);
    setModelUnavailableMsg(null);
    setResult(null);
    if (!file) return;

    if (!ALLOWED_TYPES.has(file.type)) {
      setErrorMsg("Unsupported file type. Please choose a JPG, PNG, or WEBP image.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setErrorMsg("Image exceeds the 10 MB size limit. Please pick a smaller image.");
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const objUrl = URL.createObjectURL(file);
    setSelectedFile(file);
    setPreviewUrl(objUrl);
    setCaptureSource(source);
  };

  const startCamera = async () => {
    setCameraError(null);
    setErrorMsg(null);
    setModelUnavailableMsg(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        "Camera access is not supported in this browser or context. Please use image upload instead."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch (err) {
      const name = err instanceof DOMException ? err.name : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setCameraError(
          "Camera permission was denied. Enable camera access in your browser site settings to take a photo, or switch to Upload Image."
        );
      } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        setCameraError(
          "No camera device was detected on this machine. Please upload an image from your device instead."
        );
      } else {
        setCameraError("Unable to open camera right now. Please upload an image instead.");
      }
    }
  };

  const captureFromCamera = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setCameraError("Camera stream is still initializing. Please wait a moment and try again.");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setCameraError("Failed to capture image from camera.");
          return;
        }
        const capturedFile = new File([blob], `camera-capture-${Date.now()}.jpg`, {
          type: "image/jpeg",
        });
        stopCamera();
        handleFileSelection(capturedFile, "camera");
      },
      "image/jpeg",
      0.92
    );
  };

  const handleClassify = async () => {
    if (!selectedFile) return;
    setLoading(true);
    setErrorMsg(null);
    setModelUnavailableMsg(null);

    try {
      const res = await classifyApi.classifyImage(selectedFile, selectedFile.name, captureSource);
      setResult(res.data);
      onClassified?.(res.data);
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number; data?: { code?: string; reason?: string } } })
        ?.response?.status;
      const code = (err as { response?: { data?: { code?: string } } })?.response?.data?.code;
      const reason = (err as { response?: { data?: { reason?: string } } })?.response?.data?.reason;

      if (status === 503 || code === "model_unavailable") {
        setModelUnavailableMsg(
          reason ||
            "The local MobileNetV2 classification model is currently unavailable. Please train or verify the model weights."
        );
      } else {
        setErrorMsg(extractApiError(err, "Classification failed. Please verify the image and try again."));
      }
    } finally {
      setLoading(false);
    }
  };

  const resetAll = () => {
    stopCamera();
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setResult(null);
    setErrorMsg(null);
    setModelUnavailableMsg(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const rec = result?.recommendation;

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Left column: Input & Preview */}
      <div className="lg:col-span-5">
        <div className="rounded-2xl border border-borderwarm bg-white p-5 sm:p-6">
          <div className="flex rounded-xl bg-cream p-1">
            <button
              type="button"
              onClick={() => {
                stopCamera();
                setMode("upload");
                setCameraError(null);
              }}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium transition-colors ${
                mode === "upload" ? "bg-white text-deep shadow-sm" : "text-muted hover:text-ink"
              }`}
            >
              <Upload className="h-4 w-4" />
              Upload Image
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("camera");
                setResult(null);
              }}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium transition-colors ${
                mode === "camera" ? "bg-white text-deep shadow-sm" : "text-muted hover:text-ink"
              }`}
            >
              <Camera className="h-4 w-4" />
              Use Camera
            </button>
          </div>

          <div className="mt-5">
            {mode === "camera" && !previewUrl ? (
              <div className="space-y-4">
                {cameraActive ? (
                  <div className="relative overflow-hidden rounded-xl border border-borderwarm bg-ink">
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      className="aspect-[4/3] w-full object-cover"
                    />
                    <div className="flex items-center justify-between bg-deep/90 px-4 py-3">
                      <button
                        type="button"
                        onClick={stopCamera}
                        className="rounded-lg border border-white/20 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={captureFromCamera}
                        className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-deep hover:bg-accent/90"
                      >
                        <Camera className="h-4 w-4" />
                        Capture Photo
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-borderwarm bg-cream/60 px-6 py-12 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-forest/10 text-forest">
                      <Camera className="h-6 w-6" />
                    </div>
                    <h3 className="mt-4 font-display text-base font-semibold text-deep">
                      Camera Capture
                    </h3>
                    <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-muted">
                      Point your camera at a single waste item in good lighting. We ask permission only
                      while capturing.
                    </p>
                    <button
                      type="button"
                      onClick={startCamera}
                      className="mt-5 inline-flex items-center gap-2 rounded-lg bg-forest px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-deep"
                    >
                      <Camera className="h-4 w-4" />
                      Allow &amp; Open Camera
                    </button>
                    {cameraError && (
                      <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-left text-xs text-amber-900">
                        <p className="font-semibold">Camera unavailable</p>
                        <p className="mt-1">{cameraError}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : !previewUrl ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  handleFileSelection(e.dataTransfer.files?.[0], "upload");
                }}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") fileInputRef.current?.click();
                }}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-14 text-center transition-colors ${
                  dragOver
                    ? "border-forest bg-forest/5"
                    : "border-borderwarm bg-cream/60 hover:border-forest/50"
                }`}
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-forest/10 text-forest">
                  <Upload className="h-5 w-5" />
                </div>
                <p className="mt-4 font-display text-base font-semibold text-deep">
                  Drop a waste photo here, or browse
                </p>
                <p className="mt-1.5 text-xs text-muted">
                  Supports JPG, PNG, and WEBP up to 10 MB
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => handleFileSelection(e.target.files?.[0], "upload")}
                />
              </div>
            ) : (
              <div className="space-y-4">
                <div className="relative overflow-hidden rounded-xl border border-borderwarm bg-sand">
                  <img
                    src={previewUrl}
                    alt="Selected waste preview"
                    className="aspect-[4/3] w-full object-cover"
                  />
                  {loading && (
                    <motion.div
                      initial={{ top: "0%" }}
                      animate={{ top: ["0%", "92%", "0%"] }}
                      transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
                      className="absolute inset-x-0 h-1 bg-accent shadow-[0_0_12px_rgba(167,201,87,0.9)]"
                    />
                  )}
                  {!loading && (
                    <button
                      type="button"
                      onClick={resetAll}
                      aria-label="Remove selected image"
                      className="absolute right-3 top-3 rounded-full bg-deep/80 p-1.5 text-white hover:bg-deep"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between text-xs text-muted">
                  <span className="truncate font-medium text-ink">{selectedFile?.name}</span>
                  <span>
                    {selectedFile ? `${(selectedFile.size / 1024).toFixed(0)} KB` : ""}
                  </span>
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleClassify}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-forest px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-deep disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        Classifying Image...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        Identify Waste
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={resetAll}
                    className="rounded-xl border border-borderwarm bg-white px-4 py-3 text-sm font-medium text-ink hover:bg-cream"
                  >
                    Reset
                  </button>
                </div>
              </div>
            )}
          </div>

          {errorMsg && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <p>{errorMsg}</p>
            </div>
          )}

          {modelUnavailableMsg && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <div>
                <p className="font-semibold">Classification Model Unavailable</p>
                <p className="mt-1 leading-relaxed">{modelUnavailableMsg}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right column: Classification Result & Disposal Guidance */}
      <div className="lg:col-span-7">
        <AnimatePresence mode="wait">
          {result ? (
            <motion.div
              key={result.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3 }}
              className="space-y-6"
            >
              <div className="relative overflow-hidden rounded-2xl border border-borderwarm bg-white p-6 shadow-soft">
                <div
                  className="absolute inset-x-0 top-0 h-1.5"
                  style={{ backgroundColor: result.predicted_category?.color_hex || "#245B45" }}
                />
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-borderwarm pb-5 pt-1">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-forest/10 px-3 py-1 text-xs font-semibold text-forest">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Classification Complete
                    </span>
                    <h2 className="mt-2.5 font-display text-3xl font-bold text-deep">
                      {result.predicted_label}
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                      {result.predicted_category?.description}
                    </p>
                  </div>

                  <div className="rounded-xl border border-borderwarm bg-cream px-5 py-3 text-right">
                    <span className="text-xs font-medium uppercase tracking-wide text-muted">
                      Confidence
                    </span>
                    <p className="font-numeric text-2xl font-semibold text-forest">
                      {result.confidence_percentage.toFixed(1)}%
                    </p>
                  </div>
                </div>

                {/* Top 3 predictions */}
                <div className="mt-5">
                  <div className="flex items-center justify-between text-xs font-medium text-muted">
                    <span>Top Model Predictions</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {result.processing_time_ms.toFixed(0)} ms &middot; {result.model_version_name}
                    </span>
                  </div>
                  <div className="mt-3 space-y-2.5">
                    {result.top_predictions.map((item, idx) => (
                      <div key={item.category}>
                        <div className="flex justify-between text-xs font-medium">
                          <span className={idx === 0 ? "font-semibold text-deep" : "text-ink/80"}>
                            {item.category}
                          </span>
                          <span className="font-numeric text-ink/80">
                            {item.percentage.toFixed(1)}%
                          </span>
                        </div>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-sand">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.min(100, item.percentage)}%` }}
                            transition={{ duration: 0.5, delay: idx * 0.08 }}
                            className={`h-full rounded-full ${
                              idx === 0 ? "bg-forest" : "bg-accent/70"
                            }`}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-borderwarm pt-4 text-xs">
                  {isAuthenticated ? (
                    <span className="text-forest font-medium">
                      Saved to your personal classification history.
                    </span>
                  ) : (
                    <span className="text-muted">
                      <Link to="/login" className="font-semibold text-forest underline">
                        Log in
                      </Link>{" "}
                      or{" "}
                      <Link to="/register" className="font-semibold text-forest underline">
                        register
                      </Link>{" "}
                      to save classification history &amp; view analytics.
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={resetAll}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-forest/30 px-3.5 py-2 text-xs font-semibold text-forest hover:bg-forest hover:text-white"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Classify Another Image
                  </button>
                </div>
              </div>

              {/* Disposal Recommendation Card */}
              {rec && (
                <div className="rounded-2xl border border-borderwarm bg-white p-6">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-forest/10 text-forest">
                      <Leaf className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-lg font-bold text-deep">
                        Disposal &amp; Segregation Guidance
                      </h3>
                      <p className="text-xs text-muted">{rec.summary}</p>
                    </div>
                  </div>

                  <ol className="mt-5 space-y-2.5">
                    {rec.instructions.map((step, i) => (
                      <li key={i} className="flex items-start gap-3 text-sm text-ink/90">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cream font-numeric text-xs font-semibold text-forest border border-borderwarm">
                          {i + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>

                  <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-borderwarm bg-cream/60 p-4">
                      <h4 className="text-xs font-semibold uppercase tracking-wide text-forest">
                        Recycling &amp; Recovery
                      </h4>
                      <p className="mt-1.5 text-xs leading-relaxed text-ink/80">
                        {rec.recycling_info}
                      </p>
                    </div>
                    <div className="rounded-xl border border-borderwarm bg-cream/60 p-4">
                      <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-amber-800">
                        <ShieldAlert className="h-3.5 w-3.5" />
                        Safety Precautions
                      </h4>
                      <p className="mt-1.5 text-xs leading-relaxed text-ink/80">
                        {rec.safety_precautions}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 rounded-xl border border-forest/20 bg-forest/5 p-4">
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-forest">
                      Environmental Benefit
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-ink/85">
                      {rec.environmental_benefits}
                    </p>
                  </div>

                  {rec.composting_guide && (
                    <div className="mt-4 rounded-xl border border-accent/40 bg-accent/15 p-4">
                      <h4 className="text-xs font-semibold uppercase tracking-wide text-deep">
                        Composting Instructions
                      </h4>
                      <p className="mt-1 text-xs leading-relaxed text-ink/90">
                        {rec.composting_guide}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="placeholder"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex h-full min-h-[420px] flex-col justify-center rounded-2xl border border-borderwarm bg-white p-8"
            >
              <span className="text-xs font-semibold uppercase tracking-wider text-forest">
                Local MobileNetV2 Vision Engine
              </span>
              <h3 className="mt-2 font-display text-2xl font-bold text-deep">
                Ready to inspect your item
              </h3>
              <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted">
                Upload a photograph or capture an item with your device camera. EcoSort runs
                inference directly on our locally hosted neural network across five material
                streams:
              </p>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {[
                  { name: "Plastic", note: "Bottles, rigid containers, packaging" },
                  { name: "Metal", note: "Aluminum cans, steel tins, clean foil" },
                  { name: "Paper", note: "Cardboard, office paper, newsprint" },
                  { name: "Glass", note: "Clear, green, and amber jars & bottles" },
                  { name: "Organic Waste", note: "Food peels, coffee grounds, trimmings" },
                ].map((cat) => (
                  <div
                    key={cat.name}
                    className="rounded-xl border border-borderwarm bg-cream/60 px-4 py-3"
                  >
                    <p className="text-sm font-semibold text-deep">{cat.name}</p>
                    <p className="mt-0.5 text-xs text-muted">{cat.note}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
