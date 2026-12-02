"use client";

import { useEffect, useLayoutEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const PHASE_STOPS = [0, 0.24, 0.55, 0.75, 0.92];

// Convert element screen coordinates into coordinates relative to .story-flight-layer.
function tokenPosition(element, layer, chip, alignLeft = false) {
  const box = element.getBoundingClientRect();
  const bounds = layer.getBoundingClientRect();
  const scaleX = bounds.width / (layer.offsetWidth || bounds.width) || 1;
  const scaleY = bounds.height / (layer.offsetHeight || bounds.height) || 1;
  const chipWidth = chip ? chip.offsetWidth : box.width / scaleX;
  const chipHeight = chip ? chip.offsetHeight : box.height / scaleY;

  const baseX = (box.left - bounds.left) / scaleX;
  const x = alignLeft ? baseX : baseX + (box.width / scaleX - chipWidth) / 2;
  const y = (box.top - bounds.top) / scaleY + (box.height / scaleY - chipHeight) / 2;

  return { x, y };
}

function getDemoScrollConfig() {
  const isStickyDesktop = window.matchMedia(
    "(min-width: 960px) and (min-height: 700px)"
  ).matches;

  return {
    start: isStickyDesktop ? "top 78%" : "top 85%",
    end: isStickyDesktop ? "bottom 85%" : "bottom 45%",
    scrub: isStickyDesktop ? 1.6 : 1.2,
  };
}

// Stage 1-4 scroll walkthrough for the conversation-to-complaint demonstration.
function setupDemoWalkthrough(root) {
  const demoSection = root.querySelector(".home-demo-section");
  const demo = root.querySelector(".home-demo");
  if (!demoSection || !demo) {
    return;
  }

  const spotlight = root.querySelector(".story-spotlight");
  const progressBar = root.querySelector(".story-progress span");
  const demoHeadingSpan = root.querySelector(".home-demo-header h2 > span");
  const tokens = Array.from(root.querySelectorAll(".story-token"));
  const draftParts = Array.from(
    root.querySelectorAll(".story-paper .story-draft-part:not(.assembly-controls)")
  );
  const { start, end, scrub } = getDemoScrollConfig();

  const storyTimeline = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: {
      id: "home-story-trigger",
      trigger: demoSection,
      start,
      end,
      scrub,
      invalidateOnRefresh: true,
      onUpdate(trigger) {
        const phase = PHASE_STOPS.findLastIndex((stop) => trigger.progress >= stop);
        demo.dataset.beat = phase;
      },
    },
  });

  // Progress bar, header entrance, and subtle ambient spotlight movement.
  storyTimeline.fromTo(progressBar, { scaleX: 0 }, { scaleX: 1, duration: 1 }, 0);
  storyTimeline.fromTo(
    demoHeadingSpan,
    { yPercent: 22 },
    { yPercent: 0, duration: 0.1, ease: "power2.out" },
    0
  );
  storyTimeline.fromTo(
    spotlight,
    { xPercent: -4, yPercent: 3, scale: 0.96, opacity: 0.72 },
    {
      xPercent: 4,
      yPercent: -3,
      scale: 1.03,
      opacity: 0.92,
      duration: 0.5,
      ease: "power1.inOut",
    },
    0
  );
  storyTimeline.to(
    spotlight,
    { xPercent: 0, yPercent: 2, scale: 1, opacity: 0.84, duration: 0.5, ease: "power1.inOut" },
    0.5
  );

  // Stage 1: Highlight incident facts inside the original message sequentially.
  storyTimeline.to(
    tokens,
    { backgroundColor: "#F5C565", color: "#211334", duration: 0.05, stagger: 0.035 },
    0.1
  );

  // Stage 2-3: Suggested category, follow-up question, user reply, and evidence with resting beats.
  storyTimeline.fromTo(
    root.querySelector(".story-category"),
    { autoAlpha: 0, y: 6 },
    { autoAlpha: 1, y: 0, duration: 0.05, ease: "power1.out" },
    0.49
  );
  storyTimeline.fromTo(
    root.querySelector(".story-followup > p:first-child"),
    { autoAlpha: 0, y: 8 },
    { autoAlpha: 1, y: 0, duration: 0.06, ease: "power1.out" },
    0.56
  );
  storyTimeline.fromTo(
    root.querySelector(".story-answer"),
    { autoAlpha: 0, y: 8 },
    { autoAlpha: 1, y: 0, duration: 0.05, ease: "power1.out" },
    0.64
  );
  storyTimeline.fromTo(
    root.querySelector(".story-evidence"),
    { autoAlpha: 0, y: 6 },
    { autoAlpha: 1, y: 0, duration: 0.05, ease: "power1.out" },
    0.68
  );

  // Stage 4: Reveal concise draft preview parts and final review controls.
  storyTimeline.fromTo(
    draftParts,
    { autoAlpha: 0, y: 8 },
    { autoAlpha: 1, y: 0, stagger: 0.028, duration: 0.045, ease: "power1.out" },
    0.8
  );
  storyTimeline.fromTo(
    root.querySelector(".story-paper .assembly-controls"),
    { autoAlpha: 0, y: 6 },
    { autoAlpha: 1, y: 0, duration: 0.05, ease: "power1.out" },
    0.92
  );
}

// Gentle, smoothed section transitions across the homepage bands.
function setupSectionTransitions(root) {
  const processBand = root.querySelector(".home-process");
  const starterBand = root.querySelector(".home-band");
  const awarenessBand = root.querySelector(".home-awareness-band");
  const assemblyBand = root.querySelector(".home-assembly");

  if (processBand) {
    gsap.fromTo(
      processBand,
      { backgroundColor: "#E5DCF9" },
      {
        backgroundColor: "#F4F0FC",
        ease: "none",
        scrollTrigger: {
          trigger: processBand,
          start: "top 85%",
          end: "bottom 25%",
          scrub: 1.4,
        },
      }
    );

    const stepItems = Array.from(root.querySelectorAll(".home-step-grid li"));
    gsap.fromTo(
      stepItems,
      { y: 14, opacity: 0.3 },
      {
        y: 0,
        opacity: 1,
        stagger: 0.08,
        duration: 0.28,
        ease: "power2.out",
        scrollTrigger: {
          trigger: processBand,
          start: "top 82%",
          end: "top 42%",
          scrub: 1.4,
        },
      }
    );
  }

  if (starterBand) {
    const starterPanels = Array.from(
      root.querySelectorAll(".home-assistant-editorial, .home-starters-panel")
    );
    gsap.fromTo(
      starterPanels,
      { y: 14, opacity: 0.35 },
      {
        y: 0,
        opacity: 1,
        stagger: 0.12,
        duration: 0.32,
        ease: "power2.out",
        scrollTrigger: {
          trigger: starterBand,
          start: "top 84%",
          end: "top 46%",
          scrub: 1.4,
        },
      }
    );
  }

  if (awarenessBand) {
    const awarenessTimeline = gsap.timeline({
      scrollTrigger: {
        trigger: awarenessBand,
        start: "top 85%",
        end: "bottom 20%",
        scrub: 1.4,
      },
    });
    awarenessTimeline.fromTo(
      awarenessBand,
      { backgroundColor: "#064E3B" },
      { backgroundColor: "#0B6658", duration: 0.5, ease: "none" }
    );
    awarenessTimeline.to(
      awarenessBand,
      { backgroundColor: "#064E3B", duration: 0.5, ease: "none" }
    );
  }

  if (assemblyBand) {
    gsap.fromTo(
      assemblyBand,
      { backgroundColor: "#2D1658" },
      {
        backgroundColor: "#160C2D",
        ease: "none",
        scrollTrigger: {
          trigger: assemblyBand,
          start: "top 85%",
          end: "bottom 35%",
          scrub: 1.4,
        },
      }
    );
  }
}

// Two-pane sequential token flight and summary-to-draft morph (desktop/tablet >= 721px).
function setupTokenFlightMorph(root) {
  const demoSection = root.querySelector(".home-demo-section");
  if (!demoSection) {
    return;
  }

  const layer = root.querySelector(".story-flight-layer");
  const factsPane = root.querySelector(".story-pane-facts");
  const draftPane = root.querySelector(".story-pane-draft");
  const chips = Array.from(root.querySelectorAll(".story-flight-chip"));
  const { start, end, scrub } = getDemoScrollConfig();

  const twoPaneTimeline = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: {
      trigger: demoSection,
      start,
      end,
      scrub,
      invalidateOnRefresh: true,
    },
  });

  // Hold the timeline span to match the main walkthrough duration.
  twoPaneTimeline.to({}, { duration: 1 }, 0);

  if (layer) {
    chips.forEach((chip, index) => {
      const key = chip.dataset.flightToken;
      const source = root.querySelector(`[data-token="${key}"]`);
      const target = root.querySelector(`[data-target-token="${key}"]`);
      if (!source || !target) {
        return;
      }

      // Each extracted token travels one at a time with clear separation (no simultaneous flight).
      const startTime = 0.25 + index * 0.08;
      const flightDuration = 0.065;
      const arriveTime = startTime + flightDuration;

      twoPaneTimeline.set(target, { opacity: 0 }, 0);
      twoPaneTimeline.fromTo(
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
        startTime
      );
      twoPaneTimeline.to(
        chip,
        {
          x: () => tokenPosition(target, layer, chip, true).x,
          y: () => tokenPosition(target, layer, chip, true).y,
          duration: flightDuration,
          ease: "power2.inOut",
        },
        startTime + 0.008
      );
      twoPaneTimeline.to(chip, { opacity: 0, duration: 0.008 }, arriveTime);
      twoPaneTimeline.to(target, { opacity: 1, duration: 0.012 }, arriveTime);
    });
  }

  if (factsPane && draftPane) {
    twoPaneTimeline.to(
      factsPane,
      { autoAlpha: 0, y: -8, duration: 0.05, ease: "power1.in" },
      0.75
    );
    twoPaneTimeline.fromTo(
      draftPane,
      { autoAlpha: 0, y: 10 },
      { autoAlpha: 1, y: 0, duration: 0.05, ease: "power1.out" },
      0.77
    );
  }
}

// Desktop-only stacking cards, masked language showcase, and closing document assembly.
function setupDesktopShowcases(root) {
  const topicCards = Array.from(root.querySelectorAll(".home-topic-grid .home-card"));
  topicCards.slice(0, -1).forEach((card, index) => {
    gsap.to(card, {
      scale: 0.96,
      y: -10,
      ease: "none",
      scrollTrigger: {
        trigger: topicCards[index + 1],
        start: "top 60%",
        end: "top 26%",
        scrub: 1.4,
      },
    });
  });

  const phraseLines = Array.from(root.querySelectorAll(".lang-phrase-line"));
  const languageSection = root.querySelector(".home-language");
  if (phraseLines.length > 1 && languageSection) {
    gsap.set(phraseLines.slice(1), { yPercent: 110 });
    const languageTimeline = gsap.timeline({
      scrollTrigger: {
        trigger: languageSection,
        start: "top 68%",
        end: "bottom 40%",
        scrub: 1.4,
      },
    });

    phraseLines.slice(0, -1).forEach((line, index) => {
      languageTimeline.to(
        line,
        { yPercent: -110, duration: 0.48, ease: "power1.inOut" },
        index
      );
      languageTimeline.to(
        phraseLines[index + 1],
        { yPercent: 0, duration: 0.48, ease: "power1.inOut" },
        index
      );
    });
  }

  const assemblyBand = root.querySelector(".home-assembly");
  if (assemblyBand) {
    const closingTimeline = gsap.timeline({
      scrollTrigger: {
        trigger: assemblyBand,
        start: "top 84%",
        end: "bottom 72%",
        scrub: 1.4,
      },
    });

    const assemblyParts = Array.from(root.querySelectorAll(".home-assembly .assembly-part"));
    assemblyParts.forEach((part, index) => {
      closingTimeline.fromTo(
        part,
        {
          x: index % 2 === 0 ? -18 : 18,
          y: index * 2 + 8,
          opacity: index === 5 ? 0.8 : 0.35,
        },
        { x: 0, y: 0, opacity: 1, duration: 0.34, ease: "power2.out" },
        index * 0.1
      );
    });
  }
}

// Natural vertical scroll animations and scroll-driven transitions.
// The hero stays unpinned and scrolls away naturally; the walkthrough advances smoothly
// with ~1.6s scrub interpolation and clearly separated resting intervals.
export function useHomepageMotion(homeRef, lang) {
  useEffect(() => {
    if (!homeRef.current) {
      return undefined;
    }
    const frame = requestAnimationFrame(() => ScrollTrigger.refresh());
    const settleTimer = window.setTimeout(() => ScrollTrigger.refresh(), 290);

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(settleTimer);
    };
  }, [homeRef, lang]);

  useLayoutEffect(() => {
    const root = homeRef.current;
    if (!root) {
      return undefined;
    }

    let media;
    let isCancelled = false;

    function setupMotion() {
      if (isCancelled) {
        return;
      }

      media = gsap.matchMedia();

      media.add("(prefers-reduced-motion: no-preference)", () => {
        const demoSection = root.querySelector(".home-demo-section");
        const demo = root.querySelector(".home-demo");

        root.dataset.demoMotion = "";
        setupDemoWalkthrough(root);
        setupSectionTransitions(root);

        let refreshFrame = 0;
        let lastSize = "";

        function scheduleRefresh() {
          if (isCancelled || !demoSection) {
            return;
          }
          cancelAnimationFrame(refreshFrame);
          refreshFrame = requestAnimationFrame(() => ScrollTrigger.refresh());
        }

        function handleResize() {
          if (isCancelled || !demoSection) {
            return;
          }
          const nextSize = `${demoSection.offsetWidth}x${demoSection.offsetHeight}`;
          if (lastSize && nextSize === lastSize) {
            return;
          }
          lastSize = nextSize;
          scheduleRefresh();
        }

        const sizeObserver = new ResizeObserver(handleResize);
        if (demoSection) {
          lastSize = `${demoSection.offsetWidth}x${demoSection.offsetHeight}`;
          sizeObserver.observe(demoSection);
        }

        return () => {
          sizeObserver.disconnect();
          cancelAnimationFrame(refreshFrame);
          root.removeAttribute("data-demo-motion");
          if (demo) {
            demo.dataset.beat = "0";
          }
        };
      });

      // Two-pane sequential extraction and right-column morph revert cleanly on mobile.
      media.add("(min-width: 721px) and (prefers-reduced-motion: no-preference)", () => {
        setupTokenFlightMorph(root);
      });

      media.add("(min-width: 960px) and (prefers-reduced-motion: no-preference)", () => {
        setupDesktopShowcases(root);
      });
    }

    if (document.readyState === "complete") {
      setupMotion();
      return () => {
        isCancelled = true;
        media?.revert();
      };
    }

    // Defer ScrollTrigger creation until load so reload scroll restoration completes cleanly.
    const handleWindowLoad = () => setupMotion();
    window.addEventListener("load", handleWindowLoad, { once: true });

    return () => {
      isCancelled = true;
      window.removeEventListener("load", handleWindowLoad);
      media?.revert();
    };
  }, [homeRef]);
}
