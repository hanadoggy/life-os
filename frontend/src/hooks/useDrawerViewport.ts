import { useCallback, useEffect, useRef, useState, type FocusEvent } from "react";

interface DrawerViewportResult {
  keyboardInset: number;
  onFormFocusCapture: (e: FocusEvent<HTMLFormElement>) => void;
}

/**
 * Locks background page scroll (including iOS Safari touch scroll chaining),
 * tracks virtual keyboard height via window.visualViewport, and ensures focused
 * form fields scroll into the visible area above the mobile keyboard.
 */
export function useDrawerViewport(open: boolean): DrawerViewportResult {
  const [keyboardInset, setKeyboardInset] = useState(0);
  const focusTimerRef = useRef<number | null>(null);

  // 1. iOS-safe body scroll lock
  useEffect(() => {
    if (!open) return;

    const scrollY = window.scrollY;
    const { body, documentElement } = document;
    const prevBodyStyle = {
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      width: body.style.width,
      overflow: body.style.overflow,
    };
    const prevHtmlOverscroll = documentElement.style.overscrollBehavior;

    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
    body.style.overflow = "hidden";
    documentElement.style.overscrollBehavior = "none";

    return () => {
      body.style.position = prevBodyStyle.position;
      body.style.top = prevBodyStyle.top;
      body.style.left = prevBodyStyle.left;
      body.style.right = prevBodyStyle.right;
      body.style.width = prevBodyStyle.width;
      body.style.overflow = prevBodyStyle.overflow;
      documentElement.style.overscrollBehavior = prevHtmlOverscroll;
      window.scrollTo(0, scrollY);
    };
  }, [open]);

  // 2. Track virtual keyboard inset using VisualViewport API
  useEffect(() => {
    if (!open) {
      setKeyboardInset(0);
      return;
    }

    const vv = window.visualViewport;
    if (!vv) return;

    function updateInset() {
      if (!vv) return;
      const rawInset = Math.round(window.innerHeight - vv.height - vv.offsetTop);
      // Ignore minor address-bar deltas (< 60px); treat larger deltas as software keyboard
      setKeyboardInset(rawInset > 60 ? rawInset : 0);
    }

    updateInset();
    vv.addEventListener("resize", updateInset);
    vv.addEventListener("scroll", updateInset);

    return () => {
      vv.removeEventListener("resize", updateInset);
      vv.removeEventListener("scroll", updateInset);
    };
  }, [open]);

  // Clean up any pending focus scroll timer
  useEffect(() => {
    return () => {
      if (focusTimerRef.current !== null) {
        window.clearTimeout(focusTimerRef.current);
      }
    };
  }, []);

  // 3. Keep focused input visible above the software keyboard
  const onFormFocusCapture = useCallback((e: FocusEvent<HTMLFormElement>) => {
    const target = e.target;
    if (
      !(
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement
      )
    ) {
      return;
    }

    if (focusTimerRef.current !== null) {
      window.clearTimeout(focusTimerRef.current);
    }

    focusTimerRef.current = window.setTimeout(() => {
      target.scrollIntoView({ block: "center", behavior: "smooth" });
      focusTimerRef.current = null;
    }, 180);
  }, []);

  return { keyboardInset, onFormFocusCapture };
}
