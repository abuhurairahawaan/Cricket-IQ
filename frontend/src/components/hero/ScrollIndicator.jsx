import { motion } from "framer-motion";

export default function ScrollIndicator({
  targetId = "search",
  label = "Scroll",
}) {
  const handleClick = () => {
    document
      .getElementById(targetId)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-10 z-20 hidden justify-center lg:flex [@media(max-height:780px)]:!hidden">
      <motion.button
        type="button"
        onClick={handleClick}
        aria-label={`Scroll to ${targetId}`}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.2, duration: 0.8 }}
        className="pointer-events-auto flex flex-col items-center gap-3 text-white/70 transition hover:text-white"
      >
        <span className="font-display text-sm font-bold uppercase tracking-[0.35em]">
          {label}
        </span>
        <span className="relative block h-12 w-0.5 overflow-hidden bg-white/25">
          <span className="absolute inset-x-0 top-0 h-5 animate-scroll-line bg-crimson" />
        </span>
      </motion.button>
    </div>
  );
}
