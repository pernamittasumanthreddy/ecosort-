import React from "react";
import { Info } from "lucide-react";
import { Link } from "react-router-dom";
import { WasteClassifierWidget } from "../components/WasteClassifierWidget";
import { MainLayout } from "../layouts/MainLayout";

export const ClassifyPage: React.FC = () => {
  return (
    <MainLayout>
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-borderwarm pb-6 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-forest">
              Waste Classification Studio
            </span>
            <h1 className="mt-1.5 font-display text-3xl font-bold text-deep sm:text-4xl">
              Identify &amp; Segregate Waste
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-muted">
              Upload a photograph or capture an item with your camera to get a real MobileNetV2
              prediction and category-specific disposal instructions.
            </p>
          </div>
          <Link
            to="/model-info"
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-borderwarm bg-white px-3.5 py-2 text-xs font-medium text-ink hover:border-forest/40"
          >
            <Info className="h-3.5 w-3.5 text-forest" />
            Model Evaluation Metrics
          </Link>
        </div>

        <div className="mt-8">
          <WasteClassifierWidget />
        </div>
      </section>
    </MainLayout>
  );
};
