import React, { useEffect, useRef, useState } from 'react';

interface SmoothedNumberProps {
  value: number;
  decimals?: number;
  className?: string;
  /** Ease duration for each telemetry step (ms) */
  durationMs?: number;
}

/**
 * Eases displayed numbers between socket samples so live stats do not “snap” every tick.
 */
export function SmoothedNumber({
  value,
  decimals = 0,
  className,
  durationMs = 400,
}: SmoothedNumberProps) {
  const [display, setDisplay] = useState(value);
  const displayRef = useRef(value);
  const rafRef = useRef(0);

  useEffect(() => {
    const from = displayRef.current;
    const to = value;

    const start = performance.now();
    cancelAnimationFrame(rafRef.current);

    const ease = (t: number) => 1 - (1 - t) * (1 - t);

    const step = () => {
      const t = Math.min(1, (performance.now() - start) / durationMs);
      const next = from + (to - from) * ease(t);
      displayRef.current = next;
      setDisplay(next);
      if (t < 1) {
        rafRef.current = requestAnimationFrame(step);
      }
    };

    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  }, [value, durationMs]);

  const text =
    decimals > 0
      ? (Number.isFinite(display) ? display : 0).toFixed(decimals)
      : String(Math.round(Number.isFinite(display) ? display : 0));

  return <span className={className}>{text}</span>;
}
