import React, { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Camera, CheckCircle2, Search } from "lucide-react";
import { Link } from "react-router-dom";
import { CompostRatioCalculator } from "../components/CompostRatioCalculator";
import { PLASTIC_RESIN_CODES, STREAM_DEEP_DIVES } from "../data/materialGuides";
import { MainLayout } from "../layouts/MainLayout";
import { categoriesApi } from "../services/api";
import type { DisposalRecommendation } from "../types";

export const GuidePage: React.FC = () => {
  const [selectedSlug, setSelectedSlug] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [recommendations, setRecommendations] = useState<DisposalRecommendation[]>([]);

  useEffect(() => {
    categoriesApi
      .recommendations()
      .then((res) => {
        if (Array.isArray(res.data)) setRecommendations(res.data);
      })
      .catch(() => {});
  }, []);

  const filteredStreams = useMemo(() => {
    const q = search.trim().toLowerCase();
    return STREAM_DEEP_DIVES.filter((stream) => {
      if (selectedSlug !== "all" && stream.slug !== selectedSlug) return false;
      if (!q) return true;
      return (
        stream.name.toLowerCase().includes(q) ||
        stream.acceptedItems.some((i) => i.toLowerCase().includes(q)) ||
        stream.avoidItems.some((i) => i.toLowerCase().includes(q)) ||
        stream.prepChecklist.some((i) => i.toLowerCase().includes(q))
      );
    });
  }, [selectedSlug, search]);

  const filteredResins = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return PLASTIC_RESIN_CODES;
    return PLASTIC_RESIN_CODES.filter(
      (r) =>
        r.code.toLowerCase().includes(q) ||
        r.polymer.toLowerCase().includes(q) ||
        r.examples.toLowerCase().includes(q)
    );
  }, [search]);

  return (
    <MainLayout>
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-borderwarm pb-6 md:flex-row md:items-end">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-forest">
              Material Reference
            </span>
            <h1 className="mt-1 font-display text-3xl font-bold text-deep sm:text-4xl">
              Waste Segregation Guide
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-muted">
              Practical preparation checklists, contamination alerts, resin codes, and composting
              ratios across all five EcoSort material streams.
            </p>
          </div>
          <Link
            to="/classify"
            className="inline-flex items-center gap-2 self-start rounded-xl bg-forest px-5 py-2.5 text-xs font-semibold text-white hover:bg-deep"
          >
            <Camera className="h-4 w-4" />
            Identify an Item
          </Link>
        </div>

        {/* Search & Stream Filter */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedSlug("all")}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                selectedSlug === "all"
                  ? "bg-deep text-white"
                  : "border border-borderwarm bg-white text-ink hover:bg-sand/50"
              }`}
            >
              All Streams
            </button>
            {STREAM_DEEP_DIVES.map((s) => (
              <button
                key={s.slug}
                type="button"
                onClick={() => setSelectedSlug(s.slug)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                  selectedSlug === s.slug
                    ? "bg-forest text-white"
                    : "border border-borderwarm bg-white text-ink hover:bg-sand/50"
                }`}
              >
                {s.name}
              </button>
            ))}
          </div>

          <div className="relative sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search items or resin code..."
              className="w-full rounded-xl border border-borderwarm bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-forest"
            />
          </div>
        </div>

        {/* Stream Deep Dives */}
        <div className="mt-8 space-y-6">
          {filteredStreams.length === 0 ? (
            <div className="rounded-2xl border border-borderwarm bg-white p-8 text-center text-sm text-muted">
              No segregation rules matched &ldquo;{search}&rdquo;.
            </div>
          ) : (
            filteredStreams.map((stream) => {
              const dbRec = recommendations.find((r) => r.category_slug === stream.slug);
              return (
                <article
                  key={stream.slug}
                  className="relative overflow-hidden rounded-2xl border border-borderwarm bg-white p-6"
                >
                  <div
                    className="absolute inset-x-0 top-0 h-1"
                    style={{ backgroundColor: stream.accentHex }}
                  />
                  <div className="flex flex-wrap items-baseline justify-between gap-2 pt-1">
                    <h2 className="font-display text-2xl font-bold text-deep">{stream.name}</h2>
                    {dbRec && <p className="text-xs text-muted">{dbRec.summary}</p>}
                  </div>

                  <div className="mt-5 grid gap-5 md:grid-cols-3">
                    <div className="rounded-xl border border-borderwarm bg-cream/50 p-4">
                      <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-forest">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Accepted Items
                      </h3>
                      <ul className="mt-2.5 space-y-1.5 text-xs text-ink/90">
                        {stream.acceptedItems.map((item) => (
                          <li key={item}>&bull; {item}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
                      <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-amber-900">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Keep Out (Contaminants)
                      </h3>
                      <ul className="mt-2.5 space-y-1.5 text-xs text-amber-950/90">
                        {stream.avoidItems.map((item) => (
                          <li key={item}>&bull; {item}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl border border-borderwarm bg-cream/50 p-4">
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-deep">
                        Preparation Checklist
                      </h3>
                      <ol className="mt-2.5 space-y-1.5 text-xs text-ink/90">
                        {stream.prepChecklist.map((step, i) => (
                          <li key={step}>
                            {i + 1}. {step}
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* Plastic Resin Reference Table */}
        <div className="mt-10 rounded-2xl border border-borderwarm bg-white p-6">
          <h2 className="font-display text-xl font-bold text-deep">
            Plastic Resin Identification Reference (#1 – #7)
          </h2>
          <p className="mt-1 text-xs text-muted">
            Check the triangular resin code stamped on the bottom of rigid plastic packaging.
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-borderwarm text-muted uppercase">
                  <th className="py-2.5 pr-4">Code</th>
                  <th className="py-2.5 px-4">Polymer</th>
                  <th className="py-2.5 px-4">Common Items</th>
                  <th className="py-2.5 px-4">Recyclability</th>
                  <th className="py-2.5 pl-4">Preparation Tip</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borderwarm">
                {filteredResins.map((r) => (
                  <tr key={r.code}>
                    <td className="py-3 pr-4 font-numeric font-bold text-deep">{r.code}</td>
                    <td className="py-3 px-4 font-medium">{r.polymer}</td>
                    <td className="py-3 px-4 text-muted">{r.examples}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          r.recyclability === "Widely Recycled"
                            ? "bg-forest/10 text-forest"
                            : r.recyclability === "Check Local Program"
                            ? "bg-amber-100 text-amber-900"
                            : "bg-sand text-muted"
                        }`}
                      >
                        {r.recyclability}
                      </span>
                    </td>
                    <td className="py-3 pl-4 text-ink/85">{r.prepTip}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Interactive Compost Ratio Planner */}
        <div className="mt-10">
          <CompostRatioCalculator />
        </div>
      </section>
    </MainLayout>
  );
};
