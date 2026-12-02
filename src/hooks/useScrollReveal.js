"use client";

import { useEffect, useRef } from "react";

export function useScrollReveal(pageKey) {
  const region = useRef(null);

  useEffect(() => {
    const container = region.current;
    if (!container || !("IntersectionObserver" in window)) return;

    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    const observer = new IntersectionObserver(
      (entries) => {
        if (!motion.matches) return;
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.dataset.revealed = "";
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -36px 0px", threshold: 0.06 },
    );

    // Observe only unrevealed elements and reveal above-the-fold items immediately.
    function watchSections() {
      observer.disconnect();
      if (!motion.matches) {
        delete container.dataset.revealReady;
        return;
      }
      container.dataset.revealReady = "true";
      const thresholdY = window.innerHeight * 0.96;
      for (const section of container.querySelectorAll("[data-scroll-reveal]:not([data-revealed]), [data-stagger]:not([data-revealed])")) {
        if (section.getBoundingClientRect().top < thresholdY) {
          section.dataset.revealed = "";
        } else {
          observer.observe(section);
        }
      }
    }

    watchSections();
    motion.addEventListener?.("change", watchSections);
    return () => {
      motion.removeEventListener?.("change", watchSections);
      observer.disconnect();
      delete container.dataset.revealReady;
    };
  }, [pageKey]);

  return region;
}

// Updates CSS custom property --parallax-y on [data-parallax] elements on desktop only.
export function useParallax(containerRef, pageKey) {
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    const desktop = window.matchMedia("(min-width: 960px)");
    let frame = 0;

    function update() {
      frame = 0;
      const targets = root.querySelectorAll("[data-parallax]");
      if (!motion.matches || !desktop.matches) {
        for (const el of targets) el.style.removeProperty("--parallax-y");
        return;
      }
      const vh = window.innerHeight || 900;
      for (const el of targets) {
        const factor = Number(el.dataset.parallax || 10);
        const rect = el.getBoundingClientRect();
        const centerOffset = (rect.top + rect.height / 2 - vh / 2) / vh;
        const shift = Math.max(-factor, Math.min(factor, -centerOffset * factor * 1.4));
        el.style.setProperty("--parallax-y", `${shift.toFixed(1)}px`);
      }
    }

    function schedule() {
      if (!frame) frame = window.requestAnimationFrame(update);
    }

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    motion.addEventListener?.("change", update);
    desktop.addEventListener?.("change", update);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      motion.removeEventListener?.("change", update);
      desktop.removeEventListener?.("change", update);
    };
  }, [containerRef, pageKey]);
}
