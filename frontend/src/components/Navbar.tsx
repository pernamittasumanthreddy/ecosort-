import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Camera,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  X,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export const EcoSortLogo: React.FC<{ inverted?: boolean }> = ({ inverted = false }) => (
  <span className="inline-flex items-center gap-2.5">
    <span
      className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-colors ${
        inverted
          ? "border-white/25 bg-white/10 text-accent"
          : "border-forest/20 bg-forest text-cream"
      }`}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
        <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
      </svg>
    </span>
    <span
      className={`font-display text-xl font-bold tracking-tight ${
        inverted ? "text-white" : "text-deep"
      }`}
    >
      EcoSort
    </span>
  </span>
);

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isLanding = location.pathname === "/";
  const useLightHeader = isLanding && !scrolled && !mobileOpen;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  const handleAnchor = (hash: string) => {
    setMobileOpen(false);
    if (location.pathname !== "/") {
      navigate(`/${hash}`);
      return;
    }
    const id = hash.replace("#", "");
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const isActive = (path: string) => location.pathname === path;

  const navLinkClass = (active = false) =>
    `text-sm font-medium transition-colors ${
      useLightHeader
        ? active
          ? "text-white font-semibold"
          : "text-white/85 hover:text-white"
        : active
        ? "text-forest font-semibold"
        : "text-ink/75 hover:text-forest"
    }`;

  const initials = (
    (user?.first_name?.[0] || user?.username?.[0] || "E") +
    (user?.last_name?.[0] || "")
  ).toUpperCase();

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        useLightHeader
          ? "bg-gradient-to-b from-deep/80 via-deep/45 to-transparent py-4"
          : "border-b border-borderwarm bg-cream/95 py-3 shadow-[0_1px_12px_rgba(22,61,48,0.05)] backdrop-blur-md"
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" aria-label="EcoSort Home">
          <EcoSortLogo inverted={useLightHeader} />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-6 lg:flex">
          <Link to="/" className={navLinkClass(isActive("/"))}>
            Home
          </Link>
          <button type="button" onClick={() => handleAnchor("#how-it-works")} className={navLinkClass()}>
            How It Works
          </button>
          <button type="button" onClick={() => handleAnchor("#categories")} className={navLinkClass()}>
            Waste Categories
          </button>
          <button type="button" onClick={() => handleAnchor("#impact")} className={navLinkClass()}>
            Impact
          </button>
          <button type="button" onClick={() => handleAnchor("#about")} className={navLinkClass()}>
            About Us
          </button>
          <Link to="/guide" className={navLinkClass(isActive("/guide"))}>
            Guide
          </Link>
          <Link
            to="/classify"
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
              useLightHeader
                ? "bg-accent text-deep hover:bg-accent/90"
                : isActive("/classify")
                ? "bg-deep text-white"
                : "bg-forest text-white hover:bg-deep"
            }`}
          >
            <Camera className="h-4 w-4" />
            Sort Waste
          </Link>
        </nav>

        {/* Desktop Auth Actions */}
        <div className="hidden items-center gap-2.5 lg:flex">
          {isAuthenticated ? (
            <>
              <Link
                to="/dashboard"
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                  useLightHeader
                    ? "text-white hover:bg-white/10"
                    : isActive("/dashboard")
                    ? "bg-forest/10 font-semibold text-forest"
                    : "text-deep hover:bg-sand"
                }`}
              >
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </Link>
              <Link
                to="/history"
                className={`rounded-xl px-3 py-2 ${navLinkClass(isActive("/history"))} ${
                  !useLightHeader && isActive("/history") ? "bg-forest/10" : ""
                }`}
              >
                History
              </Link>
              {isAdmin && (
                <Link
                  to="/admin"
                  className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    useLightHeader
                      ? "border border-white/30 bg-white/10 text-white"
                      : isActive("/admin")
                      ? "bg-deep text-white"
                      : "border border-forest/25 bg-forest/10 text-forest hover:bg-forest hover:text-white"
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Admin
                </Link>
              )}
              <Link
                to="/profile"
                className={`inline-flex items-center gap-2 rounded-xl border py-1 pl-1.5 pr-3 text-sm font-medium transition-colors ${
                  useLightHeader
                    ? "border-white/25 text-white hover:bg-white/10"
                    : "border-borderwarm bg-white text-ink hover:border-forest/40"
                }`}
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-forest text-[11px] font-bold text-cream">
                  {initials}
                </span>
                <span>{user?.username}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title="Log out"
                aria-label="Log out"
                className={`inline-flex items-center rounded-xl p-2 transition-colors ${
                  useLightHeader
                    ? "text-white/80 hover:bg-white/10 hover:text-white"
                    : "text-muted hover:bg-sand hover:text-deep"
                }`}
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className={`px-2 py-1.5 ${navLinkClass(isActive("/login"))}`}>
                Login
              </Link>
              <Link
                to="/register"
                className={`rounded-xl border px-4 py-2 text-sm font-semibold transition-colors ${
                  useLightHeader
                    ? "border-white/35 bg-white/10 text-white hover:bg-white/20"
                    : "border-forest text-forest hover:bg-forest hover:text-white"
                }`}
              >
                Register
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          aria-label="Toggle navigation menu"
          onClick={() => setMobileOpen((prev) => !prev)}
          className={`rounded-xl p-2 lg:hidden ${
            useLightHeader ? "text-white hover:bg-white/10" : "text-deep hover:bg-sand"
          }`}
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden border-t border-borderwarm bg-cream px-4 pb-6 pt-4 lg:hidden"
          >
            <div className="flex flex-col gap-2.5">
              <Link to="/" className="rounded-lg px-2 py-1.5 text-sm font-medium text-ink">
                Home
              </Link>
              <button
                type="button"
                onClick={() => handleAnchor("#how-it-works")}
                className="rounded-lg px-2 py-1.5 text-left text-sm font-medium text-ink"
              >
                How It Works
              </button>
              <button
                type="button"
                onClick={() => handleAnchor("#categories")}
                className="rounded-lg px-2 py-1.5 text-left text-sm font-medium text-ink"
              >
                Waste Categories
              </button>
              <button
                type="button"
                onClick={() => handleAnchor("#impact")}
                className="rounded-lg px-2 py-1.5 text-left text-sm font-medium text-ink"
              >
                Impact
              </button>
              <button
                type="button"
                onClick={() => handleAnchor("#about")}
                className="rounded-lg px-2 py-1.5 text-left text-sm font-medium text-ink"
              >
                About Us
              </button>
              <Link to="/guide" className="rounded-lg px-2 py-1.5 text-sm font-medium text-ink">
                Segregation Guide
              </Link>
              <Link
                to="/classify"
                className="mt-1 inline-flex items-center justify-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-white"
              >
                <Camera className="h-4 w-4" />
                Start Sorting
              </Link>

              <div className="my-2 border-t border-borderwarm" />

              {isAuthenticated ? (
                <>
                  <Link to="/dashboard" className="px-2 py-1.5 text-sm font-semibold text-forest">
                    Dashboard
                  </Link>
                  <Link to="/history" className="px-2 py-1.5 text-sm font-medium text-ink">
                    Classification History
                  </Link>
                  {isAdmin && (
                    <Link to="/admin" className="px-2 py-1.5 text-sm font-semibold text-forest">
                      Admin Panel
                    </Link>
                  )}
                  <Link to="/profile" className="px-2 py-1.5 text-sm font-medium text-ink">
                    Profile ({user?.username})
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-1 inline-flex items-center gap-2 px-2 py-1.5 text-left text-sm font-medium text-red-700"
                  >
                    <LogOut className="h-4 w-4" />
                    Log Out
                  </button>
                </>
              ) : (
                <div className="flex gap-3 pt-1">
                  <Link
                    to="/login"
                    className="flex-1 rounded-xl border border-borderwarm bg-white py-2.5 text-center text-sm font-semibold text-ink"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    className="flex-1 rounded-xl bg-deep py-2.5 text-center text-sm font-semibold text-white"
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
