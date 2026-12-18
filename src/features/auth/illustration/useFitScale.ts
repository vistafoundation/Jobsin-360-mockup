"use client";

import { useLayoutEffect, useRef, useState } from "react";

/**
 * Measures a container and returns the scale at which a fixed-size stage
 * (width × height) fits inside it, so the illustration shrinks as one piece
 * instead of its parts drifting apart on smaller screens.
 */
export function useFitScale<T extends HTMLElement>(width: number, height: number, maxScale = 1.15) {
  const ref = useRef<T>(null);
  const [scale, setScale] = useState<number | null>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;

    const update = () => {
      const { width: w, height: h } = element.getBoundingClientRect();
      if (w === 0 || h === 0) return;
      setScale(Math.min(w / width, h / height, maxScale));
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [width, height, maxScale]);

  return { ref, scale };
}
