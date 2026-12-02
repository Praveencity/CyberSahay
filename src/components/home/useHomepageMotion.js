"use client";

import { useLayoutEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger);

const phaseStops = [0, .19, .44, .62, .84];

// Convert screen coordinates to coordinates inside the demo, even while its parent scales.
function tokenPosition(element, layer) {
  const box = element.getBoundingClientRect();
  const bounds = layer.getBoundingClientRect();
  const scale = bounds.width / layer.offsetWidth || 1;
  return {
    x: (box.left - bounds.left) / scale + (box.width / scale - element.offsetWidth) / 2,
    y: (box.top - bounds.top) / scale,
  };
}

// The sticky runway is only space for native scrolling. ScrollTrigger maps it to a timeline
// from 0 to 1. All transforms reverse with scroll, and GSAP reverts them on layout changes.
export function useHomepageMotion(homeRef) {
  useLayoutEffect(() => {
    const root = homeRef.current;
    if (!root) return;
    const media = gsap.matchMedia();

    media.add("(min-width: 1100px) and (min-height: 720px) and (prefers-reduced-motion: no-preference)", () => {
      const find = (selector) => root.querySelector(selector);
      const all = (selector) => Array.from(root.querySelectorAll(selector));
      const mast = document.querySelector(".mast");
      const hero = find(".home-hero");
      const copy = find(".home-hero-copy");
      const demo = find(".home-demo");
      const runway = find(".story-runway");
      const layer = find(".story-flight-layer");
      let refreshFrame = 0;
      let active = true;
      const headerHeight = () => mast?.offsetHeight || 68;
      root.style.setProperty("--story-top", headerHeight() + "px");
      root.dataset.storyMotion = "";

      // One scene carries the same demo from the hero through the conversation and draft.
      const story = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: find(".home-journey"),
          start: () => "top " + headerHeight() + "px",
          end: () => "+=" + runway.offsetHeight,
          scrub: true,
          invalidateOnRefresh: true,
          onUpdate(trigger) {
            const phase = phaseStops.findLastIndex((stop) => trigger.progress >= stop);
            demo.dataset.beat = phase;
          },
        },
      });
      story
        .fromTo(find(".story-progress span"), { scaleX: 0 }, { scaleX: 1, duration: 1 }, 0)
        .to(copy, { x: -54, y: -24, autoAlpha: 0, duration: .22 }, .01)
        .to(find(".home-feature"), { backgroundColor: "#eeebf5", duration: .37 }, 0)
        .to(demo, {
          x: () => (hero.clientWidth - demo.offsetWidth) / 2 - demo.offsetLeft,
          scale: () => Math.min(1.24, (hero.clientHeight - 36) / demo.offsetHeight),
          duration: .30, ease: "power2.inOut",
        }, .035)
        .to(all(".story-token"), { backgroundColor: "#ffda8d", color: "#231334", duration: .083, stagger: .026 }, .13)
        .fromTo(find(".story-category"), { opacity: 0 }, { opacity: 1, duration: .06 }, .39)
        .fromTo(find(".story-followup > p:first-child"), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .08 }, .43)
        .fromTo(find(".story-answer"), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .07 }, .51)
        .fromTo(find(".story-evidence"), { opacity: 0 }, { opacity: 1, duration: .06 }, .54)
        .to(find(".story-canvas"), { scale: .96, opacity: 0, duration: .19 }, .62)
        .fromTo(find(".story-pane-draft"), { clipPath: "inset(0 0 0 100%)", x: 24 }, {
          clipPath: "inset(0 0 0 0%)", x: 0, duration: .20, ease: "power2.inOut",
        }, .62)
        .fromTo(all(".story-paper .assembly-part"), { opacity: 0, y: 16 }, {
          opacity: 1, y: 0, stagger: .026, duration: .075,
        }, .72);

      // The real message and fact slots remain readable. Their aria-hidden twins only fly
      // between those exact positions and are measured again when typography or size changes.
      all(".story-flight-chip").forEach((chip, index) => {
        const key = chip.dataset.flightToken;
        const source = find(`[data-token="${key}"]`);
        const target = find(`[data-target-token="${key}"]`);
        if (!source || !target) return;
        const start = .21 + index * .04;
        story
          .fromTo(chip, {
            x: () => tokenPosition(source, layer).x,
            y: () => tokenPosition(source, layer).y,
            opacity: 0,
          }, {
            x: () => tokenPosition(target, layer).x,
            y: () => tokenPosition(target, layer).y,
            opacity: 1, duration: .14, ease: "power1.inOut",
          }, start)
          .to(chip, { opacity: 0, duration: .025 }, start + .14)
          .fromTo(target, { opacity: 0 }, { opacity: 1, duration: .04 }, start + .127);
      });

      const cards = all(".home-topic-grid .home-card");
      cards.slice(0, -1).forEach((card, index) => {
        gsap.to(card, {
          scale: .94, y: -16, ease: "none",
          scrollTrigger: { trigger: cards[index + 1], start: "top 54%", end: "top 22%", scrub: true },
        });
      });

      const lines = all(".lang-phrase-line");
      gsap.set(lines.slice(1), { yPercent: 110 });
      const languages = gsap.timeline({
        scrollTrigger: { trigger: find(".home-language"), start: "top 65%", end: "bottom 39%", scrub: true },
      });
      lines.slice(0, -1).forEach((line, index) => {
        languages
          .to(line, { yPercent: -110, duration: .48, ease: "power1.inOut" }, index)
          .to(lines[index + 1], { yPercent: 0, duration: .48, ease: "power1.inOut" }, index);
      });

      const closing = gsap.timeline({
        scrollTrigger: { trigger: find(".home-assembly"), start: "top 83%", end: "bottom 74%", scrub: true },
      });
      all(".home-assembly .assembly-part").forEach((part, index) => {
        closing.fromTo(part, {
          x: index % 2 === 0 ? -48 : 48,
          y: index * 3 + 12,
          scale: .96,
          opacity: index === 5 ? .72 : .24,
        }, { x: 0, y: 0, scale: 1, opacity: 1, duration: .34, ease: "power2.out" }, index * .11);
      });

      function refresh() {
        if (!active) return;
        cancelAnimationFrame(refreshFrame);
        refreshFrame = requestAnimationFrame(() => {
          root.style.setProperty("--story-top", headerHeight() + "px");
          ScrollTrigger.refresh();
        });
      }
      const sizes = new ResizeObserver(refresh);
      [mast, copy, demo].filter(Boolean).forEach((element) => sizes.observe(element));
      document.fonts?.ready.then(refresh);

      return () => {
        active = false;
        sizes.disconnect();
        cancelAnimationFrame(refreshFrame);
        root.removeAttribute("data-story-motion");
        root.style.removeProperty("--story-top");
        demo.dataset.beat = "0";
      };
    });

    return () => media.revert();
  }, [homeRef]);
}
