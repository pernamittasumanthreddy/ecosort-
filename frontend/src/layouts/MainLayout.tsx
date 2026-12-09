import React from "react";
import { motion } from "framer-motion";
import { pageTransition } from "../animations/variants";
import { Footer } from "../components/Footer";
import { Navbar } from "../components/Navbar";
import { SkipToContent } from "../components/SkipToContent";

interface MainLayoutProps {
  children: React.ReactNode;
  isLanding?: boolean;
}

export const MainLayout: React.FC<MainLayoutProps> = ({ children, isLanding = false }) => {
  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <SkipToContent />
      <Navbar />
      <motion.main
        id="main-content"
        tabIndex={-1}
        initial={pageTransition.initial}
        animate={pageTransition.animate}
        exit={pageTransition.exit}
        className={`flex-1 outline-none ${isLanding ? "" : "pt-20"}`}
      >
        {children}
      </motion.main>
      <Footer />
    </div>
  );
};
