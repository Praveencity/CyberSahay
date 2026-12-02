"use client";

import { useEffect, useRef } from "react";

export function useScrollReveal(pageKey) {
  const regionRef = useRef(null);

  useEffect(() => {
    const container = regionRef.current;
    if (!container || !("IntersectionObserver" in window)) {
      return undefined;
    }

    const motionQuery = window.matchMedia("(prefers-reduced-motion: no-preference)");
    const observer = new IntersectionObserver(
      (entries) => {
        if (!motionQuery.matches) {
          return;
        }
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.dataset.revealed = "";
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -36px 0px", threshold: 0.06 }
    );

    // Observe only unrevealed elements and reveal above-the-fold items immediately.
    function watchSections() {
      observer.disconnect();
      if (!motionQuery.matches) {
        delete container.dataset.revealReady;
        return;
      }

      container.dataset.revealReady = "true";
      const thresholdY = window.innerHeight * 0.96;
      const targets = container.querySelectorAll(
        "[data-scroll-reveal]:not([data-revealed]), [data-stagger]:not([data-revealed])"
      );

      for (const section of targets) {
        if (section.getBoundingClientRect().top < thresholdY) {
          section.dataset.revealed = "";
        } else {
          observer.observe(section);
        }
      }
    }

    watchSections();
    motionQuery.addEventListener?.("change", watchSections);

    return () => {
      motionQuery.removeEventListener?.("change", watchSections);
      observer.disconnect();
      delete container.dataset.revealReady;
    };
  }, [pageKey]);

  return regionRef;
}

// Updates CSS custom property --parallax-y on [data-parallax] elements on desktop only.
export function useParallax(containerRef, pageKey) {
  useEffect(() => {
    const root = containerRef.current;
    if (!root) {
      return undefined;
    }

    const motionQuery = window.matchMedia("(prefers-reduced-motion: no-preference)");
    const desktopQuery = window.matchMedia("(min-width: 960px)");
    let frameId = 0;

    function updateParallax() {
      frameId = 0;
      const targets = root.querySelectorAll("[data-parallax]");

      if (!motionQuery.matches || !desktopQuery.matches) {
        for (const element of targets) {
          element.style.removeProperty("--parallax-y");
        }
        return;
      }

      const viewportHeight = window.innerHeight || 900;
      for (const element of targets) {
        const factor = Number(element.dataset.parallax || 10);
        const rect = element.getBoundingClientRect();
        const centerOffset = (rect.top + rect.height / 2 - viewportHeight / 2) / viewportHeight;
        const shift = Math.max(-factor, Math.min(factor, -centerOffset * factor * 1.4));
        element.style.setProperty("--parallax-y", `${shift.toFixed(1)}px`);
      }
    }

    function scheduleUpdate() {
      if (!frameId) {
        frameId = window.requestAnimationFrame(updateParallax);
      }
    }

    updateParallax();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });
    motionQuery.addEventListener?.("change", updateParallax);
    desktopQuery.addEventListener?.("change", updateParallax);

    return () => {
      if (frameId) {
        window.cancelAnimationFrame(frameId);
      }
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      motionQuery.removeEventListener?.("change", updateParallax);
      desktopQuery.removeEventListener?.("change", updateParallax);
    };
  }, [containerRef, pageKey]);
}
