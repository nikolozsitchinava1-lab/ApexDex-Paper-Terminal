import { useEffect, useRef, useState } from 'react';

interface AnimatedNumberProps {
  value: number;
  formatter: (val: number) => string;
  className?: string;
  durationMs?: number;
}

export function AnimatedNumber({
  value,
  formatter,
  className = '',
  durationMs = 420,
}: AnimatedNumberProps) {
  const [displayValue, setDisplayValue] = useState(value);
  const previousRef = useRef(value);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      previousRef.current = value;
      setDisplayValue(value);
      return;
    }

    const startVal = previousRef.current;
    const endVal = value;
    if (Math.abs(endVal - startVal) < 0.000001) {
      setDisplayValue(endVal);
      return;
    }

    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // Smooth easeOutExpo curve
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      const current = startVal + (endVal - startVal) * eased;
      setDisplayValue(current);

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        previousRef.current = endVal;
      }
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      previousRef.current = endVal;
    };
  }, [value, durationMs]);

  return <span className={`font-mono tabular-nums ${className}`}>{formatter(displayValue)}</span>;
}
