import React from "react";
import { Github, Globe, Mail } from "lucide-react";
import { Link } from "react-router-dom";
import { EcoSortLogo } from "./Navbar";

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-deep/10 bg-deep text-cream">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <EcoSortLogo inverted />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-cream/75">
              Practical computer-vision waste segregation for households, campuses, and municipal
              material recovery facilities. Built on transparent open-source deep learning without
              external cloud dependencies.
            </p>
            <div className="mt-5 flex items-center gap-3">
              <a
                href="mailto:support@ecosort.local"
                aria-label="Email EcoSort"
                className="rounded-lg border border-white/15 p-2 text-cream/80 transition-colors hover:border-accent hover:text-accent"
              >
                <Mail className="h-4 w-4" />
              </a>
              <a
                href="https://github.com"
                target="_blank"
                rel="noreferrer"
                aria-label="GitHub"
                className="rounded-lg border border-white/15 p-2 text-cream/80 transition-colors hover:border-accent hover:text-accent"
              >
                <Github className="h-4 w-4" />
              </a>
              <Link
                to="/model-info"
                aria-label="Model Transparency"
                className="rounded-lg border border-white/15 p-2 text-cream/80 transition-colors hover:border-accent hover:text-accent"
              >
                <Globe className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-accent">
              Platform
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-cream/80">
              <li>
                <Link to="/classify" className="hover:text-white">
                  Classify Waste
                </Link>
              </li>
              <li>
                <Link to="/guide" className="hover:text-white">
                  Segregation Guide
                </Link>
              </li>
              <li>
                <Link to="/model-info" className="hover:text-white">
                  Model &amp; Evaluation
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-white">
                  Dashboard
                </Link>
              </li>
              <li>
                <Link to="/history" className="hover:text-white">
                  Classification History
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-accent">
              Organization
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-cream/80">
              <li>
                <Link to="/#about" className="hover:text-white">
                  About Us
                </Link>
              </li>
              <li>
                <a href="mailto:support@ecosort.local" className="hover:text-white">
                  Contact
                </a>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-white">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-white">
                  Terms of Use
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 text-xs text-cream/60 sm:flex-row sm:items-center">
          <p>&copy; {new Date().getFullYear()} EcoSort Environmental Systems. Local MobileNetV2 inference.</p>
          <p>Plastic &middot; Metal &middot; Paper &middot; Glass &middot; Organic Waste</p>
        </div>
      </div>
    </footer>
  );
};
