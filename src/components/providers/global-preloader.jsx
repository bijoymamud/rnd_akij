"use client";

import React, { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";

export function GlobalPreloader({ children }) {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Artificial delay to show the preloader on initial website load
    const timer = setTimeout(() => {
      setLoading(false);
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      <AnimatePresence mode="wait">
        {loading && (
          <motion.div
            key="global-preloader"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: "easeInOut" }}
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-background"
          >
            <div className="flex flex-col items-center gap-6">
              {/* Spinning Logo / Icon */}
              <div className="relative flex h-16 w-16 items-center justify-center">
                <div className="absolute h-full w-full animate-ping rounded-full bg-primary/20" />
                <div className="absolute h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                <div className="absolute h-8 w-8 rounded-full bg-primary" />
              </div>
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.5 }}
                className="text-center"
              >
                <h2 className="text-xl font-bold tracking-tighter text-foreground">Acme SaaS</h2>
                <p className="text-sm font-medium text-muted-foreground animate-pulse mt-1">
                  Loading Experience...
                </p>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {children}
    </>
  );
}