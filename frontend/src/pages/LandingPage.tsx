import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Camera,
  CheckCircle2,
  ChevronDown,
  Cpu,
  Layers,
  Leaf,
  Recycle,
  ShieldAlert,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { fadeUp, staggerContainer } from "../animations/variants";
import { AnimatedCounter } from "../components/AnimatedCounter";
import { useDialogA11y } from "../hooks/useDialogA11y";
import { MainLayout } from "../layouts/MainLayout";
import { analyticsApi, categoriesApi } from "../services/api";
import type { DisposalRecommendation, PublicImpactData, WasteCategory } from "../types";

const FALLBACK_CATEGORIES: Array<{
  name: string;
  slug: string;
  description: string;
  image_url: string;
  color_hex: string;
  recyclable: boolean;
}> = [
  {
    name: "Plastic",
    slug: "plastic",
    description: "Bottles, rigid containers, and clean household packaging.",
    image_url: "/images/category-plastic.jpg",
    color_hex: "#2B6CB0",
    recyclable: true,
  },
  {
    name: "Metal",
    slug: "metal",
    description: "Aluminum drink cans, steel food tins, and clean foil.",
    image_url: "/images/category-metal.jpg",
    color_hex: "#5C6B73",
    recyclable: true,
  },
  {
    name: "Paper",
    slug: "paper",
    description: "Cardboard boxes, office sheets, newspapers, and cartons.",
    image_url: "/images/category-paper.jpg",
    color_hex: "#A67C52",
    recyclable: true,
  },
  {
    name: "Glass",
    slug: "glass",
    description: "Clear, green, and amber glass bottles and food jars.",
    image_url: "/images/category-glass.jpg",
    color_hex: "#245B45",
    recyclable: true,
  },
  {
    name: "Organic Waste",
    slug: "organic-waste",
    description: "Fruit peels, vegetable scraps, coffee grounds, and leaves.",
    image_url: "/images/category-organic.jpg",
    color_hex: "#5E8B3D",
    recyclable: false,
  },
];

const BotanicalDriftBackground: React.FC<{ variant?: "light" | "dark" }> = ({
  variant = "light",
}) => {
  const stroke = variant === "dark" ? "rgba(167, 201, 87, 0.14)" : "rgba(36, 91, 69, 0.08)";
  const fill = variant === "dark" ? "rgba(167, 201, 87, 0.06)" : "rgba(167, 201, 87, 0.12)";

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <motion.svg
        viewBox="0 0 180 180"
        className="absolute -left-10 top-12 h-56 w-56"
        animate={{ y: [0, -14, 0], rotate: [-4, 4, -4] }}
        transition={{ duration: 11, repeat: Infinity, ease: "easeInOut" }}
        fill="none"
      >
        <path
          d="M32 142C32 76 78 30 144 30C144 96 98 142 32 142Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="1.5"
        />
        <path d="M32 142C68 106 104 70 144 30" stroke={stroke} strokeWidth="1.5" />
        <path d="M72 102L96 100M94 80L116 78M64 110L66 86" stroke={stroke} strokeWidth="1.2" />
      </motion.svg>

      <motion.svg
        viewBox="0 0 260 260"
        className="absolute -right-16 bottom-6 h-72 w-72"
        animate={{ y: [0, 12, 0], rotate: [0, 8, 0] }}
        transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
        fill="none"
      >
        <circle cx="130" cy="130" r="96" stroke={stroke} strokeWidth="1.4" strokeDasharray="8 10" />
        <circle cx="130" cy="130" r="68" stroke={stroke} strokeWidth="1.2" />
        <path
          d="M92 168C92 126 122 96 164 96C164 138 134 168 92 168Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="1.3"
        />
      </motion.svg>
    </div>
  );
};

export const LandingPage: React.FC = () => {
  const [categories, setCategories] = useState<WasteCategory[]>([]);
  const [recommendations, setRecommendations] = useState<DisposalRecommendation[]>([]);
  const [activeCategoryRec, setActiveCategoryRec] = useState<DisposalRecommendation | null>(null);
  const [impact, setImpact] = useState<PublicImpactData | null>(null);
  const heroRef = useRef<HTMLElement | null>(null);
  const categoryDialogRef = useDialogA11y(Boolean(activeCategoryRec), () =>
    setActiveCategoryRec(null)
  );

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroImageY = useTransform(heroScroll, [0, 1], ["0%", "14%"]);
  const heroContentY = useTransform(heroScroll, [0, 1], ["0%", "18%"]);
  const heroOpacity = useTransform(heroScroll, [0, 0.85], [1, 0.25]);

  useEffect(() => {
    categoriesApi
      .list()
      .then((res) => {
        if (Array.isArray(res.data) && res.data.length > 0) {
          setCategories(res.data);
        }
      })
      .catch(() => {});

    categoriesApi
      .recommendations()
      .then((res) => {
        if (Array.isArray(res.data)) {
          setRecommendations(res.data);
        }
      })
      .catch(() => {});

    analyticsApi
      .publicImpact()
      .then((res) => setImpact(res.data))
      .catch(() => {});
  }, []);

  const displayedCategories =
    categories.length > 0 ? categories : (FALLBACK_CATEGORIES as WasteCategory[]);

  const openCategoryDetails = (slug: string) => {
    const found = recommendations.find((r) => r.category_slug === slug);
    if (found) {
      setActiveCategoryRec(found);
    }
  };

  return (
    <MainLayout isLanding>
      {/* SECTION 1: HERO WITH PARALLAX PHOTO & EDITORIAL BOTTOM STRIP */}
      <section
        ref={heroRef}
        className="relative flex min-h-[94vh] flex-col justify-between overflow-hidden bg-deep text-white"
      >
        <motion.div
          style={{ y: heroImageY }}
          initial={{ scale: 1.09 }}
          animate={{ scale: [1.02, 1.07, 1.02] }}
          transition={{
            scale: { duration: 22, repeat: Infinity, ease: "easeInOut" },
          }}
          className="absolute inset-0"
        >
          <img
            src="/images/hero-recycling.jpg"
            alt="People sorting waste into colorful recycling containers outdoors"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-deep/92 via-deep/75 to-deep/45" />
          <div className="absolute inset-0 bg-gradient-to-t from-deep/85 via-transparent to-deep/35" />
        </motion.div>

        {/* Gentle floating botanical line-art layer */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <motion.div
            animate={{ y: [0, -16, 0], x: [0, 8, 0], rotate: [-3, 3, -3] }}
            transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
            className="absolute right-[8%] top-[22%] hidden lg:block"
          >
            <svg width="210" height="210" viewBox="0 0 210 210" fill="none">
              <circle
                cx="105"
                cy="105"
                r="88"
                stroke="rgba(247,246,239,0.16)"
                strokeWidth="1.2"
                strokeDasharray="6 8"
              />
              <path
                d="M66 144C66 96 100 62 148 62C148 110 114 144 66 144Z"
                fill="rgba(167,201,87,0.12)"
                stroke="rgba(167,201,87,0.45)"
                strokeWidth="1.6"
              />
              <path d="M66 144C94 116 120 90 148 62" stroke="rgba(247,246,239,0.5)" strokeWidth="1.4" />
            </svg>
          </motion.div>

          <motion.div
            animate={{ y: [0, 12, 0], rotate: [2, -5, 2] }}
            transition={{ duration: 7.5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
            className="absolute bottom-[18%] right-[22%] hidden text-accent/35 lg:block"
          >
            <Leaf className="h-9 w-9" />
          </motion.div>

          <motion.div
            animate={{ y: [0, -10, 0], x: [0, -6, 0] }}
            transition={{ duration: 8.5, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
            className="absolute left-[48%] top-[15%] hidden text-cream/25 md:block"
          >
            <Recycle className="h-7 w-7" />
          </motion.div>
        </div>

        <motion.div
          style={{ y: heroContentY, opacity: heroOpacity }}
          className="relative z-10 mx-auto my-auto w-full max-w-7xl px-4 pb-10 pt-32 sm:px-6 lg:px-8"
        >
          <div className="max-w-2xl">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-medium tracking-wide text-accent backdrop-blur-sm"
            >
              <Leaf className="h-3.5 w-3.5" />
              Local Computer Vision Waste Segregation
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
              className="mt-6 font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-6xl"
            >
              Small Actions.
              <br />
              Cleaner Tomorrow.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.28 }}
              className="mt-5 max-w-xl text-base leading-relaxed text-cream/90 sm:text-lg"
            >
              Give every piece of waste the right destination. Identify, segregate and recycle
              smarter with EcoSort.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.44 }}
              className="mt-8 flex flex-wrap items-center gap-4"
            >
              <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
                <Link
                  to="/classify"
                  className="group inline-flex items-center gap-2.5 rounded-xl bg-accent px-6 py-3.5 text-sm font-semibold text-deep shadow-sm transition-colors hover:bg-accent/95"
                >
                  <Camera className="h-4 w-4" />
                  Start Sorting
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </motion.div>
              <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
                <a
                  href="#how-it-works"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/35 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20"
                >
                  Explore How It Works
                  <ChevronDown className="h-4 w-4" />
                </a>
              </motion.div>
            </motion.div>
          </div>
        </motion.div>

        {/* Bottom Editorial Spec Strip */}
        <div className="relative z-10 border-t border-white/15 bg-deep/65 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 text-xs text-cream/85 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-accent">5 Supported Streams:</span>
              {["Plastic", "Metal", "Paper", "Glass", "Organic Waste"].map((label) => (
                <a
                  key={label}
                  href="#categories"
                  className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 transition-colors hover:border-accent/50 hover:text-white"
                >
                  {label}
                </a>
              ))}
            </div>
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className={`h-2 w-2 rounded-full ${
                    impact?.model_available ? "bg-accent" : "bg-amber-300"
                  }`}
                />
                {impact?.model_available ? "Local MobileNetV2 Ready" : "Model Loading"}
              </span>
              <Link to="/model-info" className="font-semibold text-accent hover:underline">
                View Metrics
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: HOW ECOSORT WORKS */}
      <section
        id="how-it-works"
        className="relative overflow-hidden border-b border-borderwarm bg-cream py-20 lg:py-24"
      >
        <BotanicalDriftBackground variant="light" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.25 }}
            className="flex flex-col justify-between gap-4 md:flex-row md:items-end"
          >
            <div className="max-w-2xl">
              <span className="text-xs font-semibold uppercase tracking-wider text-forest">
                Practical Workflow
              </span>
              <h2 className="mt-2 font-display text-3xl font-bold text-deep sm:text-4xl">
                How EcoSort Works
              </h2>
              <p className="mt-3 text-base text-muted">
                Designed for everyday kitchens, university campuses, and community collection
                points—no specialized hardware required.
              </p>
            </div>
            <Link
              to="/classify"
              className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-forest hover:text-deep"
            >
              Open classifier
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </motion.div>

          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="relative mt-12 grid gap-6 md:grid-cols-3"
          >
            <div
              className="pointer-events-none absolute left-[16%] right-[16%] top-12 hidden border-t-2 border-dashed border-forest/20 md:block"
              aria-hidden="true"
            />
            {[
              {
                step: "01",
                icon: Upload,
                title: "Capture or upload waste image",
                description:
                  "Take a quick photo with your phone or laptop camera, or upload an image file from your device.",
              },
              {
                step: "02",
                icon: Cpu,
                title: "AI identifies the waste category",
                description:
                  "Our locally hosted MobileNetV2 neural network classifies the item across five material streams with confidence scores.",
              },
              {
                step: "03",
                icon: CheckCircle2,
                title: "Follow the correct disposal instructions",
                description:
                  "Receive practical rinsing, separation, safety, and composting guidance tailored to that specific material.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.step}
                  variants={fadeUp}
                  whileHover={{ y: -4 }}
                  transition={{ duration: 0.22 }}
                  className="relative rounded-2xl border border-borderwarm bg-white p-7 shadow-[0_1px_2px_rgba(22,61,48,0.04)] transition-shadow hover:shadow-card"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest text-cream">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full border border-borderwarm bg-cream px-3 py-1 font-numeric text-xs font-semibold text-forest">
                      Step {item.step}
                    </span>
                  </div>
                  <h3 className="mt-6 font-display text-xl font-bold text-deep">{item.title}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-muted">{item.description}</p>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* SECTION 3: WASTE CATEGORIES (INTERACTIVE MATERIAL GUIDE) */}
      <section id="categories" className="bg-white py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.25 }}
            className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
          >
            <div className="max-w-2xl">
              <span className="text-xs font-semibold uppercase tracking-wider text-forest">
                Five Primary Streams
              </span>
              <h2 className="mt-2 font-display text-3xl font-bold text-deep sm:text-4xl">
                Waste Categories
              </h2>
              <p className="mt-3 text-base text-muted">
                Select any category card below to inspect preparation steps, safety precautions,
                and recovery guidelines.
              </p>
            </div>
            <Link
              to="/classify"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest hover:text-deep"
            >
              Classify an item now
              <ArrowRight className="h-4 w-4" />
            </Link>
          </motion.div>

          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-5"
          >
            {displayedCategories.map((cat) => {
              const hasGuidance = recommendations.some((r) => r.category_slug === cat.slug);
              return (
                <motion.button
                  type="button"
                  key={cat.slug}
                  variants={fadeUp}
                  whileHover={{ y: -5 }}
                  transition={{ duration: 0.22 }}
                  onClick={() => openCategoryDetails(cat.slug)}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-borderwarm bg-cream/40 text-left transition-shadow hover:border-forest/40 hover:shadow-card"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-sand">
                    <img
                      src={cat.image_url || "/images/category-plastic.jpg"}
                      alt={`${cat.name} waste stream`}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <span
                      className="absolute left-3 top-3 h-2.5 w-2.5 rounded-full ring-2 ring-white"
                      style={{ backgroundColor: cat.color_hex || "#245B45" }}
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-lg font-bold text-deep">{cat.name}</h3>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            cat.recyclable
                              ? "bg-forest/10 text-forest"
                              : "bg-accent/25 text-deep"
                          }`}
                        >
                          {cat.recyclable ? "Recyclable" : "Compostable"}
                        </span>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-muted">{cat.description}</p>
                    </div>
                    {hasGuidance && (
                      <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-forest group-hover:text-deep">
                        Disposal rules
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    )}
                  </div>
                </motion.button>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* SECTION 4: WHY WASTE SEGREGATION MATTERS */}
      <section
        id="about"
        className="relative overflow-hidden border-y border-borderwarm bg-cream py-20 lg:py-24"
      >
        <BotanicalDriftBackground variant="light" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6"
            >
              <div className="relative">
                <div className="photo-frame aspect-[4/3]">
                  <img
                    src="/images/workflow-segregation.jpg"
                    alt="Dedicated multi-stream recycling station outdoors"
                    className="h-full w-full object-cover transition-transform duration-700 hover:scale-[1.03]"
                  />
                </div>
                <div className="mt-3 flex items-center justify-between rounded-xl border border-borderwarm bg-white px-4 py-3 text-xs text-muted">
                  <span className="font-medium text-deep">
                    Source-separated collection streams
                  </span>
                  <span>Preserves dry fiber &amp; glass purity</span>
                </div>
              </div>
            </motion.div>

            <motion.div
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="lg:col-span-6"
            >
              <motion.span
                variants={fadeUp}
                className="text-xs font-semibold uppercase tracking-wider text-forest"
              >
                Why Segregation Matters
              </motion.span>
              <motion.h2
                variants={fadeUp}
                className="mt-2 font-display text-3xl font-bold text-deep sm:text-4xl"
              >
                Clean sorting keeps recoverable materials out of landfills
              </motion.h2>
              <motion.p
                variants={fadeUp}
                className="mt-4 text-base leading-relaxed text-muted"
              >
                When wet food scraps or liquids mix with clean paper and cardboard, entire batches
                of otherwise recoverable fiber lose value and end up landfilled or incinerated.
                Point-of-disposal guidance stops contamination before it reaches the collection
                truck.
              </motion.p>

              <div className="mt-8 space-y-4">
                {[
                  {
                    icon: Recycle,
                    title: "Higher material recovery quality",
                    text: "Keeping glass, aluminum, PET, and dry paper separated preserves material purity for remanufacturing.",
                  },
                  {
                    icon: Leaf,
                    title: "Organic diversion & soil health",
                    text: "Routing kitchen and yard organics to composting cuts landfill methane and produces useful soil amendment.",
                  },
                  {
                    icon: ShieldCheck,
                    title: "Safer handling for sanitation workers",
                    text: "Clear guidance around broken glass, sharp tins, and chemical residues reduces sorting injuries.",
                  },
                ].map((point) => {
                  const Icon = point.icon;
                  return (
                    <motion.div
                      key={point.title}
                      variants={fadeUp}
                      className="flex items-start gap-3.5 rounded-xl border border-borderwarm/70 bg-white/80 p-4"
                    >
                      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-forest/10 text-forest">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <h3 className="font-display text-base font-bold text-deep">
                          {point.title}
                        </h3>
                        <p className="mt-0.5 text-sm text-muted">{point.text}</p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* SECTION 5: HOW CLASSIFICATION WORKS */}
      <section className="bg-white py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-start gap-12 lg:grid-cols-12">
            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.25 }}
              className="lg:col-span-5"
            >
              <span className="text-xs font-semibold uppercase tracking-wider text-forest">
                Under the Hood
              </span>
              <h2 className="mt-2 font-display text-3xl font-bold text-deep sm:text-4xl">
                How Classification Works
              </h2>
              <p className="mt-4 text-base leading-relaxed text-muted">
                EcoSort runs every prediction locally through a trained MobileNetV2 convolutional
                neural network—no paid third-party vision APIs or external cloud inference calls.
              </p>
              <Link
                to="/model-info"
                className="mt-6 inline-flex items-center gap-2 rounded-xl border border-forest/30 px-5 py-2.5 text-sm font-semibold text-forest transition-colors hover:bg-forest hover:text-white"
              >
                Inspect Model &amp; Test Metrics
                <ArrowRight className="h-4 w-4" />
              </Link>
            </motion.div>

            <motion.div
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="grid gap-4 sm:grid-cols-2 lg:col-span-7"
            >
              {[
                {
                  tag: "STEP 01",
                  title: "Format & Magic-Byte Validation",
                  text: "Every upload is verified for JPEG, PNG, or WEBP file headers, EXIF orientation, and safe file size before decoding.",
                },
                {
                  tag: "STEP 02",
                  title: "Standardized 224×224 Preprocessing",
                  text: "Images are converted to RGB, resized consistently, and normalized to [-1, 1] matching MobileNetV2 training inputs.",
                },
                {
                  tag: "STEP 03",
                  title: "Transfer Learning + Fine-Tuning",
                  text: "Trained on TrashNet (Plastic, Metal, Paper+Cardboard, Glass) paired with public Organic Waste imagery.",
                },
                {
                  tag: "STEP 04",
                  title: "Top-3 Confidence & Guidance",
                  text: "The classifier outputs the predicted category, top three probabilities, inference latency, and matching disposal rules.",
                },
              ].map((step) => (
                <motion.div
                  key={step.title}
                  variants={fadeUp}
                  whileHover={{ y: -3 }}
                  className="rounded-2xl border border-borderwarm bg-cream/55 p-6 transition-colors hover:border-forest/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-numeric text-[11px] font-semibold uppercase tracking-wider text-forest">
                      {step.tag}
                    </span>
                    <Layers className="h-4 w-4 text-forest/70" />
                  </div>
                  <h3 className="mt-3 font-display text-base font-bold text-deep">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{step.text}</p>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </div>
      </section>

      {/* SECTION 6: ENVIRONMENTAL IMPACT (REAL DB STATS) */}
      <section
        id="impact"
        className="relative overflow-hidden border-t border-borderwarm bg-deep py-20 text-white lg:py-24"
      >
        <BotanicalDriftBackground variant="dark" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.25 }}
            className="flex flex-col justify-between gap-6 md:flex-row md:items-end"
          >
            <div className="max-w-2xl">
              <span className="text-xs font-semibold uppercase tracking-wider text-accent">
                Live Database Metrics
              </span>
              <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
                Real Environmental Impact
              </h2>
              <p className="mt-3 text-base text-cream/80">
                Every counter below is queried directly from EcoSort&apos;s classification database—no
                simulated traffic or placeholder estimates.
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-2 self-start rounded-full border px-3.5 py-1.5 text-xs font-medium ${
                impact?.model_available
                  ? "border-accent/40 bg-accent/15 text-accent"
                  : "border-amber-300/40 bg-amber-400/10 text-amber-200"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  impact?.model_available ? "animate-pulse bg-accent" : "bg-amber-300"
                }`}
              />
              {impact?.model_available ? "ML Inference Model Online" : "Checking Model Status"}
            </span>
          </motion.div>

          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
          >
            {[
              {
                label: "Total Items Classified",
                value: impact?.total_classifications ?? 0,
              },
              {
                label: "Recyclable Items Identified",
                value: impact?.recyclable_items_identified ?? 0,
              },
              {
                label: "Organic Items Diverted",
                value: impact?.organic_items_identified ?? 0,
              },
              {
                label: "Registered Participants",
                value: impact?.registered_users ?? 0,
              },
            ].map((stat) => (
              <motion.div
                key={stat.label}
                variants={fadeUp}
                whileHover={{ y: -3 }}
                className="rounded-2xl border border-white/15 bg-white/5 p-6"
              >
                <p className="text-xs font-medium uppercase tracking-wider text-cream/70">
                  {stat.label}
                </p>
                <p className="mt-3 text-4xl font-semibold text-white">
                  <AnimatedCounter value={stat.value} />
                </p>
              </motion.div>
            ))}
          </motion.div>

          {impact && impact.category_distribution.length > 0 && (
            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="mt-8 rounded-2xl border border-white/15 bg-white/5 p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-cream/75">
                <span>Observed Waste Stream Breakdown</span>
                {impact.average_processing_ms !== null && (
                  <span>Avg inference latency: {impact.average_processing_ms} ms</span>
                )}
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-5">
                {impact.category_distribution.map((item, idx) => (
                  <div key={item.slug} className="rounded-xl border border-white/10 bg-white/5 p-3.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-white">{item.category}</span>
                      <span className="font-numeric text-accent">
                        {item.count} ({item.percentage}%)
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                      <motion.div
                        initial={{ width: 0 }}
                        whileInView={{ width: `${item.percentage}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.7, delay: idx * 0.08, ease: "easeOut" }}
                        className="h-full rounded-full bg-accent"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </div>
      </section>

      {/* SECTION 7: CALL TO ACTION (ASYMMETRIC EDITORIAL LAYOUT) */}
      <section className="relative overflow-hidden bg-cream py-20 lg:py-24">
        <BotanicalDriftBackground variant="light" />
        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.25 }}
            className="grid items-center gap-8 rounded-3xl border border-borderwarm bg-white p-8 shadow-soft sm:p-12 lg:grid-cols-12"
          >
            <div className="lg:col-span-7">
              <span className="text-xs font-semibold uppercase tracking-wider text-forest">
                Start Today
              </span>
              <h2 className="mt-2 font-display text-3xl font-bold text-deep sm:text-4xl">
                Make Waste Sorting a Daily Habit.
              </h2>
              <p className="mt-3 max-w-xl text-base text-muted">
                Classify items immediately from your camera or photo library, or sign in to track
                material breakdowns and download CSV reports.
              </p>
              <div className="mt-7 flex flex-wrap gap-4">
                <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
                  <Link
                    to="/classify"
                    className="inline-flex items-center gap-2 rounded-xl bg-forest px-7 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-deep"
                  >
                    Try EcoSort Now
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </motion.div>
                <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 rounded-xl border border-borderwarm bg-cream px-7 py-3.5 text-sm font-semibold text-deep hover:border-forest/40"
                  >
                    Create Free Account
                  </Link>
                </motion.div>
              </div>
            </div>

            <div className="space-y-3 rounded-2xl border border-borderwarm bg-cream/70 p-6 lg:col-span-5">
              {[
                "Works on desktop, Android, and iPhone cameras",
                "100% local MobileNetV2 inference—no external AI fees",
                "Category-specific disposal, safety & composting rules",
                "Private classification history & CSV exports",
              ].map((benefit) => (
                <div key={benefit} className="flex items-start gap-2.5 text-sm text-deep">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
                  <span>{benefit}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* INTERACTIVE CATEGORY DISPOSAL MODAL */}
      <AnimatePresence>
        {activeCategoryRec && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveCategoryRec(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-deep/60 p-4 backdrop-blur-sm"
          >
            <motion.div
              ref={categoryDialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="category-modal-title"
              tabIndex={-1}
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-borderwarm bg-white p-6 outline-none sm:p-7"
            >
              <div className="flex items-start justify-between gap-4 border-b border-borderwarm pb-4">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-forest">
                    Disposal &amp; Handling Guide
                  </span>
                  <h3 id="category-modal-title" className="mt-1 font-display text-2xl font-bold text-deep">
                    {activeCategoryRec.category_name}
                  </h3>
                </div>
                <button
                  type="button"
                  aria-label="Close category guide"
                  onClick={() => setActiveCategoryRec(null)}
                  className="rounded-lg p-1.5 text-muted hover:bg-cream"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-muted">
                {activeCategoryRec.summary}
              </p>

              <ol className="mt-5 space-y-2.5">
                {activeCategoryRec.instructions.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm text-ink">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-borderwarm bg-cream font-numeric text-xs font-semibold text-forest">
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-borderwarm bg-cream/60 p-3.5">
                  <p className="text-xs font-semibold text-forest">Recycling Info</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    {activeCategoryRec.recycling_info}
                  </p>
                </div>
                <div className="rounded-xl border border-borderwarm bg-cream/60 p-3.5">
                  <p className="flex items-center gap-1 text-xs font-semibold text-amber-800">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Safety Precautions
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    {activeCategoryRec.safety_precautions}
                  </p>
                </div>
              </div>

              {activeCategoryRec.composting_guide && (
                <div className="mt-3 rounded-xl border border-accent/40 bg-accent/15 p-3.5">
                  <p className="text-xs font-semibold text-deep">Composting Guide</p>
                  <p className="mt-1 text-xs leading-relaxed text-ink/90">
                    {activeCategoryRec.composting_guide}
                  </p>
                </div>
              )}

              <div className="mt-6 flex justify-end gap-3 border-t border-borderwarm pt-4">
                <button
                  type="button"
                  onClick={() => setActiveCategoryRec(null)}
                  className="rounded-xl border border-borderwarm px-4 py-2 text-xs font-medium text-ink"
                >
                  Close
                </button>
                <Link
                  to="/classify"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 py-2 text-xs font-semibold text-white hover:bg-deep"
                >
                  <Camera className="h-3.5 w-3.5" />
                  Classify an Item
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MainLayout>
  );
};
