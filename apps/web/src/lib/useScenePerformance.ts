"use client";

import { useEffect, useRef, useState } from "react";

export function useScenePerformance() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(true);
  const [isTabActive, setIsTabActive] = useState(
    typeof document !== "undefined" ? !document.hidden : true
  );
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(max-width: 767px)").matches
      : false
  );
  const [degraded, setDegraded] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const onMq = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener("change", onMq);

    const onVis = () => setIsTabActive(!document.hidden);
    document.addEventListener("visibilitychange", onVis);

    const el = containerRef.current;
    let observer: IntersectionObserver | undefined;
    if (el && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry) setIsVisible(entry.isIntersecting);
        },
        { threshold: 0.05 }
      );
      observer.observe(el);
    }

    return () => {
      mq.removeEventListener("change", onMq);
      document.removeEventListener("visibilitychange", onVis);
      observer?.disconnect();
    };
  }, []);

  const isLite = isMobile || degraded;
  const isPaused = !isVisible || !isTabActive;

  return {
    containerRef,
    isMobile,
    isLite,
    isPaused,
    dpr: isLite ? ([1, 1] as [number, number]) : ([1, 1.5] as [number, number]),
    onDecline: () => setDegraded(true),
  };
}
