import React from "react";
import { motion } from "framer-motion";
import { pageTransition } from "../animations/variants";
import { Footer } from "../components/Footer";
import { Navbar } from "../components/Navbar";

interface MainLayoutProps {
  children: React.ReactNode;
  isLanding?: boolean;
}

export const MainLayout: React.FC<MainLayoutProps> = ({ children, isLanding = false }) => {
  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <Navbar />
      <motion.main
        initial={pageTransition.initial}
        animate={pageTransition.animate}
        exit={pageTransition.exit}
        className={`flex-1 ${isLanding ? "" : "pt-20"}`}
      >
        {children}
      </motion.main>
      <Footer />
    </div>
  );
};
