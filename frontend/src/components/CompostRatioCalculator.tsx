import React, { useMemo, useState } from "react";
import { Droplets, Leaf, Scale } from "lucide-react";

export const CompostRatioCalculator: React.FC = () => {
  const [greenBuckets, setGreenBuckets] = useState(2);
  const [brownBuckets, setBrownBuckets] = useState(4);

  const assessment = useMemo(() => {
    const total = greenBuckets + brownBuckets;
    if (total === 0) {
      return {
        ratioLabel: "0 : 0",
        status: "Add materials",
        tone: "border-borderwarm bg-cream text-muted",
        advice: "Adjust kitchen greens and dry brown materials to preview pile balance.",
      };
    }
    const brownToGreen = greenBuckets > 0 ? brownBuckets / greenBuckets : brownBuckets * 10;
    const ratioLabel = `${brownBuckets} brown : ${greenBuckets} green (${brownToGreen.toFixed(1)}:1)`;

    if (brownToGreen < 1.5) {
      return {
        ratioLabel,
        status: "Too Nitrogen-Rich (Risk of Odor)",
        tone: "border-amber-300 bg-amber-50 text-amber-950",
        advice:
          "Add dry carbon-rich browns such as shredded cardboard, dry leaves, or sawdust to absorb excess moisture and prevent anaerobic smells.",
      };
    }
    if (brownToGreen > 3.5) {
      return {
        ratioLabel,
        status: "Too Carbon-Rich (Slow Breakdown)",
        tone: "border-sky-200 bg-sky-50 text-sky-950",
        advice:
          "Mix in fresh vegetable peels, coffee grounds, and a light splash of water so microbes stay active.",
      };
    }
    return {
      ratioLabel,
      status: "Balanced Compost Mix",
      tone: "border-forest/30 bg-forest/10 text-deep",
      advice:
        "Ideal 2:1 to 3:1 brown-to-green balance. Keep moisture like a wrung-out sponge and aerate every 1-2 weeks.",
    };
  }, [greenBuckets, brownBuckets]);

  return (
    <div className="rounded-2xl border border-borderwarm bg-white p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-forest">
            <Scale className="h-3.5 w-3.5" />
            Interactive Composting Aid
          </span>
          <h3 className="mt-1 font-display text-xl font-bold text-deep">
            Brown-to-Green Ratio Planner
          </h3>
          <p className="mt-1 text-xs text-muted">
            Balance nitrogen-rich kitchen scraps with dry carbon-rich yard waste.
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <div className="rounded-xl border border-borderwarm bg-cream/60 p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-deep">
            <span className="inline-flex items-center gap-1.5">
              <Leaf className="h-3.5 w-3.5 text-forest" />
              Greens (Kitchen Scraps, Coffee)
            </span>
            <span className="font-numeric text-sm text-forest">{greenBuckets} parts</span>
          </div>
          <input
            aria-label="Green nitrogen parts"
            type="range"
            min={0}
            max={10}
            value={greenBuckets}
            onChange={(e) => setGreenBuckets(Number(e.target.value))}
            className="mt-3 w-full accent-forest"
          />
        </div>

        <div className="rounded-xl border border-borderwarm bg-cream/60 p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-deep">
            <span className="inline-flex items-center gap-1.5">
              <Droplets className="h-3.5 w-3.5 text-amber-800" />
              Browns (Dry Leaves, Cardboard)
            </span>
            <span className="font-numeric text-sm text-deep">{brownBuckets} parts</span>
          </div>
          <input
            aria-label="Brown carbon parts"
            type="range"
            min={0}
            max={15}
            value={brownBuckets}
            onChange={(e) => setBrownBuckets(Number(e.target.value))}
            className="mt-3 w-full accent-deep"
          />
        </div>
      </div>

      <div className={`mt-5 rounded-xl border p-4 ${assessment.tone}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-bold">{assessment.status}</span>
          <span className="font-numeric text-xs font-semibold">{assessment.ratioLabel}</span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed opacity-90">{assessment.advice}</p>
      </div>
    </div>
  );
};
