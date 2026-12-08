import { useRef } from "react";
import { useInView } from "framer-motion";
import useCountUp from "../../hooks/useCountUp";

export default function AnimatedNumber({
  value = 0,
  decimals = 0,
  duration = 1600,
  prefix = "",
  suffix = "",
  className = "",
}) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const current = useCountUp(value, { duration, decimals, enabled: inView });

  const formatted = current.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
