"use client";

import { useEffect, useLayoutEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger);

const phaseStops = [0, 0.24, 0.55, 0.75, 0.92];

// Convert element screen coordinates into coordinates relative to .story-flight-layer.
function tokenPosition(element, layer, chip, alignLeft = false) {
  const box = element.getBoundingClientRect();
  const bounds = layer.getBoundingClientRect();
  const scaleX = bounds.width / (layer.offsetWidth || bounds.width) || 1;
  const scaleY = bounds.height / (layer.offsetHeight || bounds.height) || 1;
  const chipWidth = chip ? chip.offsetWidth : box.width / scaleX;
  const chipHeight = chip ? chip.offsetHeight : box.height / scaleY;
  return {
    x: alignLeft
      ? (box.left - bounds.left) / scaleX
      : (box.left - bounds.left) / scaleX + (box.width / scaleX - chipWidth) / 2,
    y: (box.top - bounds.top) / scaleY + (box.height / scaleY - chipHeight) / 2,
  };
}

// Natural vertical scroll animations and scroll-driven transitions.
// The hero stays unpinned and scrolls away naturally; the walkthrough advances smoothly
// with ~1.6s scrub interpolation and clearly separated resting intervals.
export function useHomepageMotion(homeRef, lang) {
  useEffect(() => {
    if (!homeRef.current) return;
    const frame = requestAnimationFrame(() => ScrollTrigger.refresh());
    const settleTimer = window.setTimeout(() => ScrollTrigger.refresh(), 290);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(settleTimer);
    };
  }, [homeRef, lang]);

  useLayoutEffect(() => {
    const root = homeRef.current;
    if (!root) return;
    let media;
    let cancelled = false;

    function setup() {
      if (cancelled) return;
      media = gsap.matchMedia();

      media.add("(prefers-reduced-motion: no-preference)", () => {
        const find = (selector) => root.querySelector(selector);
        const all = (selector) => Array.from(root.querySelectorAll(selector));
        const demoSection = find(".home-demo-section");
        const demo = find(".home-demo");
        const spotlight = find(".story-spotlight");
        const process = find(".home-process");
        const band = find(".home-band");
        const awareness = find(".home-awareness-band");
        const assembly = find(".home-assembly");
        const stickyDesktop = window.matchMedia("(min-width: 960px) and (min-height: 700px)").matches;
        const triggerStart = stickyDesktop ? "top 78%" : "top 85%";
        const triggerEnd = stickyDesktop ? "bottom 85%" : "bottom 45%";
        const scrubDelay = stickyDesktop ? 1.6 : 1.2;

        root.dataset.demoMotion = "";

        if (demoSection && demo) {
          const story = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              id: "home-story-trigger",
              trigger: demoSection,
              start: triggerStart,
              end: triggerEnd,
              scrub: scrubDelay,
              invalidateOnRefresh: true,
              onUpdate(trigger) {
                const phase = phaseStops.findLastIndex((stop) => trigger.progress >= stop);
                demo.dataset.beat = phase;
              },
            },
          });

          story
            .fromTo(find(".story-progress span"), { scaleX: 0 }, { scaleX: 1, duration: 1 }, 0)
            .fromTo(
              find(".home-demo-header h2 > span"),
              { yPercent: 22 },
              { yPercent: 0, duration: 0.1, ease: "power2.out" },
              0,
            )
            .fromTo(
              spotlight,
              { xPercent: -4, yPercent: 3, scale: 0.96, opacity: 0.72 },
              { xPercent: 4, yPercent: -3, scale: 1.03, opacity: 0.92, duration: 0.5, ease: "power1.inOut" },
              0,
            )
            .to(spotlight, { xPercent: 0, yPercent: 2, scale: 1, opacity: 0.84, duration: 0.5, ease: "power1.inOut" }, 0.5)
            // Stage 1: Highlight incident facts inside the original message sequentially.
            .to(all(".story-token"), { backgroundColor: "#F5C565", color: "#211334", duration: 0.05, stagger: 0.035 }, 0.1)
            // Stage 2-3: Suggested category, follow-up question, user response, and evidence with resting beats.
            .fromTo(find(".story-category"), { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.05, ease: "power1.out" }, 0.49)
            .fromTo(find(".story-followup > p:first-child"), { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.06, ease: "power1.out" }, 0.56)
            .fromTo(find(".story-answer"), { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.05, ease: "power1.out" }, 0.64)
            .fromTo(find(".story-evidence"), { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.05, ease: "power1.out" }, 0.68)
            // Stage 4: Reveal concise draft preview parts and final review controls.
            .fromTo(
              all(".story-paper .story-draft-part:not(.assembly-controls)"),
              { autoAlpha: 0, y: 8 },
              { autoAlpha: 1, y: 0, stagger: 0.028, duration: 0.045, ease: "power1.out" },
              0.8,
            )
            .fromTo(
              find(".story-paper .assembly-controls"),
              { autoAlpha: 0, y: 6 },
              { autoAlpha: 1, y: 0, duration: 0.05, ease: "power1.out" },
              0.92,
            );
        }

        // Gentle, smoothed section transitions across the rest of the homepage.
        if (process) {
          gsap.fromTo(
            process,
            { backgroundColor: "#E5DCF9" },
            {
              backgroundColor: "#F4F0FC",
              ease: "none",
              scrollTrigger: { trigger: process, start: "top 85%", end: "bottom 25%", scrub: 1.4 },
            },
          );
          gsap.fromTo(
            all(".home-step-grid li"),
            { y: 14, opacity: 0.3 },
            {
              y: 0,
              opacity: 1,
              stagger: 0.08,
              duration: 0.28,
              ease: "power2.out",
              scrollTrigger: { trigger: process, start: "top 82%", end: "top 42%", scrub: 1.4 },
            },
          );
        }
        if (band) {
          gsap.fromTo(
            all(".home-assistant-editorial, .home-starters-panel"),
            { y: 14, opacity: 0.35 },
            {
              y: 0,
              opacity: 1,
              stagger: 0.12,
              duration: 0.32,
              ease: "power2.out",
              scrollTrigger: { trigger: band, start: "top 84%", end: "top 46%", scrub: 1.4 },
            },
          );
        }
        if (awareness) {
          gsap
            .timeline({
              scrollTrigger: { trigger: awareness, start: "top 85%", end: "bottom 20%", scrub: 1.4 },
            })
            .fromTo(awareness, { backgroundColor: "#064E3B" }, { backgroundColor: "#0B6658", duration: 0.5, ease: "none" })
            .to(awareness, { backgroundColor: "#064E3B", duration: 0.5, ease: "none" });
        }
        if (assembly) {
          gsap.fromTo(
            assembly,
            { backgroundColor: "#2D1658" },
            {
              backgroundColor: "#160C2D",
              ease: "none",
              scrollTrigger: { trigger: assembly, start: "top 85%", end: "bottom 35%", scrub: 1.4 },
            },
          );
        }

        let refreshFrame = 0;
        let lastSize = "";
        const scheduleRefresh = () => {
          if (cancelled || !demoSection) return;
          cancelAnimationFrame(refreshFrame);
          refreshFrame = requestAnimationFrame(() => ScrollTrigger.refresh());
        };
        const refreshOnResize = () => {
          if (cancelled || !demoSection) return;
          const nextSize = `${demoSection.offsetWidth}x${demoSection.offsetHeight}`;
          if (lastSize && nextSize === lastSize) return;
          lastSize = nextSize;
          scheduleRefresh();
        };
        const sizes = new ResizeObserver(refreshOnResize);
        if (demoSection) {
          lastSize = `${demoSection.offsetWidth}x${demoSection.offsetHeight}`;
          sizes.observe(demoSection);
        }

        return () => {
          sizes.disconnect();
          cancelAnimationFrame(refreshFrame);
          root.removeAttribute("data-demo-motion");
          if (demo) demo.dataset.beat = "0";
        };
      });

      // Two-pane sequential extraction and right-column summary-to-draft morph revert cleanly on mobile.
      media.add("(min-width: 721px) and (prefers-reduced-motion: no-preference)", () => {
        const find = (selector) => root.querySelector(selector);
        const all = (selector) => Array.from(root.querySelectorAll(selector));
        const demoSection = find(".home-demo-section");
        const layer = find(".story-flight-layer");
        const factsPane = find(".story-pane-facts");
        const draftPane = find(".story-pane-draft");
        if (!demoSection) return;

        const stickyDesktop = window.matchMedia("(min-width: 960px) and (min-height: 700px)").matches;
        const twoPane = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: demoSection,
            start: stickyDesktop ? "top 78%" : "top 85%",
            end: stickyDesktop ? "bottom 85%" : "bottom 45%",
            scrub: stickyDesktop ? 1.6 : 1.2,
            invalidateOnRefresh: true,
          },
        });

        twoPane.to({}, { duration: 1 }, 0);

        if (layer) {
          all(".story-flight-chip").forEach((chip, index) => {
            const key = chip.dataset.flightToken;
            const source = find(`[data-token="${key}"]`);
            const target = find(`[data-target-token="${key}"]`);
            if (!source || !target) return;

            // Each extracted token travels one at a time with clear separation (no simultaneous flight).
            const start = 0.25 + index * 0.08;
            const flightDuration = 0.065;
            const arrive = start + flightDuration;

            twoPane
              .set(target, { opacity: 0 }, 0)
              .fromTo(
                chip,
                {
                  x: () => tokenPosition(source, layer, chip, false).x,
                  y: () => tokenPosition(source, layer, chip, false).y,
                  opacity: 0,
                },
                {
                  x: () => tokenPosition(source, layer, chip, false).x,
                  y: () => tokenPosition(source, layer, chip, false).y,
                  opacity: 1,
                  duration: 0.008,
                },
                start,
              )
              .to(
                chip,
                {
                  x: () => tokenPosition(target, layer, chip, true).x,
                  y: () => tokenPosition(target, layer, chip, true).y,
                  duration: flightDuration,
                  ease: "power2.inOut",
                },
                start + 0.008,
              )
              .to(chip, { opacity: 0, duration: 0.008 }, arrive)
              .to(target, { opacity: 1, duration: 0.012 }, arrive);
          });
        }

        if (factsPane && draftPane) {
          twoPane
            .to(factsPane, { autoAlpha: 0, y: -8, duration: 0.05, ease: "power1.in" }, 0.75)
            .fromTo(draftPane, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.05, ease: "power1.out" }, 0.77);
        }
      });

      media.add("(min-width: 960px) and (prefers-reduced-motion: no-preference)", () => {
        const find = (selector) => root.querySelector(selector);
        const all = (selector) => Array.from(root.querySelectorAll(selector));
        const assembly = find(".home-assembly");

        const cards = all(".home-topic-grid .home-card");
        cards.slice(0, -1).forEach((card, index) => {
          gsap.to(card, {
            scale: 0.96,
            y: -10,
            ease: "none",
            scrollTrigger: { trigger: cards[index + 1], start: "top 60%", end: "top 26%", scrub: 1.4 },
          });
        });

        const lines = all(".lang-phrase-line");
        if (lines.length > 1) {
          gsap.set(lines.slice(1), { yPercent: 110 });
          const languages = gsap.timeline({
            scrollTrigger: { trigger: find(".home-language"), start: "top 68%", end: "bottom 40%", scrub: 1.4 },
          });
          lines.slice(0, -1).forEach((line, index) => {
            languages
              .to(line, { yPercent: -110, duration: 0.48, ease: "power1.inOut" }, index)
              .to(lines[index + 1], { yPercent: 0, duration: 0.48, ease: "power1.inOut" }, index);
          });
        }

        if (assembly) {
          const closing = gsap.timeline({
            scrollTrigger: { trigger: assembly, start: "top 84%", end: "bottom 72%", scrub: 1.4 },
          });
          all(".home-assembly .assembly-part").forEach((part, index) => {
            closing.fromTo(
              part,
              {
                x: index % 2 === 0 ? -18 : 18,
                y: index * 2 + 8,
                opacity: index === 5 ? 0.8 : 0.35,
              },
              { x: 0, y: 0, opacity: 1, duration: 0.34, ease: "power2.out" },
              index * 0.1,
            );
          });
        }
      });
    }

    if (document.readyState === "complete") {
      setup();
      return () => {
        cancelled = true;
        media?.revert();
      };
    }

    // Defer ScrollTrigger creation until load so reload scroll restoration completes cleanly.
    const onLoad = () => setup();
    window.addEventListener("load", onLoad, { once: true });
    return () => {
      cancelled = true;
      window.removeEventListener("load", onLoad);
      media?.revert();
    };
  }, [homeRef]);
}
