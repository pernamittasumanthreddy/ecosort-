import React, { useState } from "react";
import { Info, Layers, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { BatchClassifierPanel } from "../components/BatchClassifierPanel";
import { WasteClassifierWidget } from "../components/WasteClassifierWidget";
import { MainLayout } from "../layouts/MainLayout";

export const ClassifyPage: React.FC = () => {
  const [tab, setTab] = useState<"single" | "batch">("single");

  return (
    <MainLayout>
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-borderwarm pb-6 md:flex-row md:items-end">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-forest">
              Waste Classification Studio
            </span>
            <h1 className="mt-1.5 font-display text-3xl font-bold text-deep sm:text-4xl">
              Identify &amp; Segregate Waste
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-muted">
              Upload a photograph, capture with your camera, or run a multi-image batch audit
              using EcoSort&apos;s local MobileNetV2 classifier.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-xl border border-borderwarm bg-white p-1">
              <button
                type="button"
                onClick={() => setTab("single")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                  tab === "single" ? "bg-forest text-white" : "text-muted hover:text-deep"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Single Item
              </button>
              <button
                type="button"
                onClick={() => setTab("batch")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                  tab === "batch" ? "bg-forest text-white" : "text-muted hover:text-deep"
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                Batch Audit
              </button>
            </div>

            <Link
              to="/model-info"
              className="inline-flex items-center gap-1.5 rounded-xl border border-borderwarm bg-white px-3.5 py-2 text-xs font-medium text-ink hover:border-forest/40"
            >
              <Info className="h-3.5 w-3.5 text-forest" />
              Model Metrics
            </Link>
          </div>
        </div>

        <div className="mt-8">
          {tab === "single" ? <WasteClassifierWidget /> : <BatchClassifierPanel />}
        </div>
      </section>
    </MainLayout>
  );
};
