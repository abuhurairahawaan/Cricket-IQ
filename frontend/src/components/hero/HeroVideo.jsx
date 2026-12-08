import { useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowDown } from "lucide-react";
import ScrollIndicator from "./ScrollIndicator";
import { useSession } from "../../context/SessionContext";

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12, delayChildren: 0.2 } },
};

const item = {
  hidden: { opacity: 0, y: 36 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] },
  },
};

export default function HeroVideo() {
  const sectionRef = useRef(null);
  const [videoFailed, setVideoFailed] = useState(false);
  const { session, isAuthenticated, openGate } = useSession();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });

  const videoY = useTransform(scrollYProgress, [0, 1], ["0%", "8%"]);
  const contentY = useTransform(scrollYProgress, [0, 1], ["0%", "26%"]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  const scrollToSearch = () => {
    document
      .getElementById("search")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="carbon relative min-h-screen w-full overflow-hidden"
    >
      {videoFailed ? (
        <div
          aria-hidden="true"
          className="absolute -right-32 top-0 h-full w-1/3 -skew-x-[14deg] bg-crimson"
        />
      ) : (
        <motion.video
          aria-hidden="true"
          className="absolute inset-x-0 -top-[10%] h-[120%] w-full object-cover brightness-115 contrast-105"
          style={{ y: videoY }}
          src="/hero-cricket.mp4"
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          disablePictureInPicture
          onError={() => setVideoFailed(true)}
        />
      )}

      {/* Lightened Overlays so the video stays bright & vivid */}
      <div aria-hidden="true" className="absolute inset-0 bg-obsidian/10" />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-obsidian/70 via-obsidian/20 to-transparent"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-obsidian/90 to-transparent"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-1.5 bg-crimson"
      />

      <motion.div
        style={{ y: contentY, opacity: contentOpacity }}
        className="relative z-10 flex min-h-screen items-end pb-24 pt-32 sm:pb-28"
      >
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="mx-auto w-full max-w-7xl px-6 sm:px-10"
        >
          <div className="border-l-[6px] border-crimson pl-6 sm:pl-8">
            <motion.h1
              variants={item}
              className="font-display text-[clamp(3.5rem,min(11vw,15vh),9.5rem)] font-black uppercase leading-[0.88] tracking-tight text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.75)]"
            >
              Forecast the
              <br />
              <span className="text-crimson">next five years</span>
              <br />
              of any career
            </motion.h1>

            <motion.p
              variants={item}
              className="mt-6 max-w-lg text-base leading-relaxed text-chrome-200 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] sm:text-lg"
            >
              Search any cricketer. See projected runs, batting average and
              strike rate, and the past player whose career looked most like
              theirs.
            </motion.p>

            <motion.div
              variants={item}
              className="mt-8 flex flex-wrap items-center gap-4"
            >
              <button
                type="button"
                onClick={scrollToSearch}
                className="btn btn-crimson"
              >
                Find a player
                <ArrowDown size={18} strokeWidth={3} />
              </button>

              {isAuthenticated ? (
                <span className="inline-flex items-center gap-2 border border-white/30 bg-obsidian/50 backdrop-blur-sm px-5 py-3 text-sm font-semibold uppercase tracking-widest text-white">
                  <span className="h-2 w-2 bg-crimson" />
                  {session.name}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={openGate}
                  className="btn btn-outline-light"
                >
                  Sign in
                </button>
              )}
            </motion.div>
          </div>
        </motion.div>
      </motion.div>

      <ScrollIndicator targetId="search" label="Scroll" />
    </section>
  );
}
