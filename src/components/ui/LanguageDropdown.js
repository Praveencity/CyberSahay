"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";

const CLOSE_ANIMATION_MS = 140;

export default function LanguageDropdown({
  options,
  value,
  onChange,
  ariaLabel,
  title,
  disabled = false,
  variant = "mast",
  showGlobe = false,
  menuAlign = variant === "mast" ? "end" : "start",
  menuPlacement = "down",
}) {
  const [menuState, setMenuState] = useState("closed"); // "closed" | "open" | "closing"
  const wrapRef = useRef(null);
  const selectRef = useRef(null);
  const closeTimerRef = useRef(null);
  const menuId = useId();

  const isOpen = menuState === "open";
  // Keep the options mounted during the close animation.
  const isMounted = menuState !== "closed";

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const closeMenu = useCallback(
    (restoreFocus = false) => {
      clearCloseTimer();
      setMenuState((prev) => {
        if (prev === "closed") {
          return prev;
        }
        const reduced =
          typeof window !== "undefined" &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduced) {
          return "closed";
        }
        closeTimerRef.current = window.setTimeout(() => {
          closeTimerRef.current = null;
          setMenuState("closed");
        }, CLOSE_ANIMATION_MS);
        return "closing";
      });
      if (restoreFocus) {
        requestAnimationFrame(() => selectRef.current?.focus());
      }
    },
    [clearCloseTimer],
  );

  const openMenu = useCallback(() => {
    if (disabled) {
      return;
    }
    clearCloseTimer();
    setMenuState("open");
  }, [clearCloseTimer, disabled]);

  useEffect(() => clearCloseTimer, [clearCloseTimer]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    function handlePointerDown(event) {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) {
        closeMenu(false);
      }
    }

    function handleFocusOut(event) {
      if (
        wrapRef.current &&
        event.relatedTarget &&
        !wrapRef.current.contains(event.relatedTarget)
      ) {
        closeMenu(false);
      }
    }

    const node = wrapRef.current;
    document.addEventListener("pointerdown", handlePointerDown);
    node?.addEventListener("focusout", handleFocusOut);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      node?.removeEventListener("focusout", handleFocusOut);
    };
  }, [closeMenu, isOpen]);

  // Focus the currently selected option smoothly when menu opens via keyboard.
  function focusMenuOption(index = -1) {
    requestAnimationFrame(() => {
      const items = Array.from(wrapRef.current?.querySelectorAll(".lang-option") || []);
      if (items.length === 0) {
        return;
      }
      if (index >= 0) {
        items[index]?.focus();
        return;
      }
      const selectedItem = items.find((el) => el.dataset.selected === "true");
      (selectedItem || items[0]).focus();
    });
  }

  function handleSelectMouseDown(event) {
    if (disabled) {
      return;
    }
    // Open our animated dropdown instead of the unstyled native OS popup on pointer click.
    event.preventDefault();
    selectRef.current?.focus();
    if (isOpen) {
      closeMenu(false);
    } else {
      openMenu();
    }
  }

  function handleSelectKeyDown(event) {
    if (disabled) {
      return;
    }
    if (event.key === "Enter" || event.key === " " || event.key === "ArrowDown") {
      event.preventDefault();
      if (!isOpen) {
        openMenu();
      }
      focusMenuOption();
    } else if (event.key === "Escape" && isOpen) {
      event.preventDefault();
      event.stopPropagation();
      closeMenu(true);
    }
  }

  function handleMenuKeyDown(event) {
    const items = Array.from(wrapRef.current?.querySelectorAll(".lang-option") || []);
    if (items.length === 0) {
      return;
    }
    const currentIndex = items.indexOf(document.activeElement);

    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      closeMenu(true);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      items[(currentIndex + 1) % items.length]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      items[(currentIndex - 1 + items.length) % items.length]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      items[items.length - 1]?.focus();
    }
  }

  function handlePick(code) {
    closeMenu(true);
    if (code !== value) {
      onChange?.(code);
    }
  }

  const rootClass = variant === "mast" ? "lang" : "lang-control";
  const currentLabel = options[value] || Object.values(options)[0] || "";

  return (
    <div
      ref={wrapRef}
      className={rootClass}
      data-open={isOpen ? "true" : "false"}
      data-disabled={disabled ? "true" : "false"}
    >
      {showGlobe && <Globe size={15} className="lang-globe" aria-hidden="true" />}

      <span className="lang-display" aria-hidden="true">
        <span key={value} className="lang-display-text">
          {currentLabel}
        </span>
      </span>

      <select
        ref={selectRef}
        disabled={disabled}
        aria-label={ariaLabel}
        title={title}
        aria-expanded={isOpen}
        aria-controls={menuId}
        value={value}
        onMouseDown={handleSelectMouseDown}
        onKeyDown={handleSelectKeyDown}
        onChange={(event) => {
          closeMenu(false);
          onChange?.(event.target.value);
        }}
      >
        {Object.entries(options).map(([id, name]) => (
          <option key={id} value={id} lang={id}>
            {name}
          </option>
        ))}
      </select>

      <ChevronDown className="lang-chevron" size={14} aria-hidden="true" />

      {isMounted && (
        <ul
          id={menuId}
          className="lang-menu"
          role="menu"
          aria-label={ariaLabel}
          data-state={menuState}
          data-align={menuAlign}
          data-placement={menuPlacement}
          onKeyDown={handleMenuKeyDown}
        >
          {Object.entries(options).map(([id, name]) => {
            const selected = id === value;
            return (
              <li key={id} role="none">
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  lang={id}
                  className="lang-option"
                  data-selected={selected ? "true" : "false"}
                  onClick={() => handlePick(id)}
                >
                  <span className="lang-option-label">{name}</span>
                  <span className="lang-option-indicator" aria-hidden="true">
                    {selected && <Check size={14} strokeWidth={2.4} />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
