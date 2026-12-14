"use client";

import { useCallback, useEffect, useState } from "react";

export function useCooldown(initial = 0) {
  const [left, setLeft] = useState(initial);
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  const start = useCallback((s = 60) => setLeft(s), []);
  return { left, start, active: left > 0 };
}
