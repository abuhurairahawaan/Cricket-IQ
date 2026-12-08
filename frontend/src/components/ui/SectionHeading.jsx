import Reveal from "./Reveal";

export default function SectionHeading({
  eyebrow,
  title,
  highlight,
  subtitle,
  align = "left",
  tone = "light",
  className = "",
}) {
  const center = align === "center";
  const dark = tone === "dark";

  return (
    <div
      className={`flex flex-col gap-4 ${
        center ? "items-center text-center" : "items-start text-left"
      } ${className}`}
    >
      {eyebrow && (
        <Reveal y={16} scale={1} duration={0.5}>
          <p className="kicker">{eyebrow}</p>
        </Reveal>
      )}

      <Reveal y={32} scale={1} delay={0.06}>
        <h2
          className={`font-display text-5xl font-extrabold uppercase leading-[0.92] tracking-tight sm:text-6xl md:text-7xl ${
            dark ? "text-white" : "text-obsidian"
          }`}
        >
          {title}
          {highlight && (
            <>
              {" "}
              <span className="text-crimson">{highlight}</span>
            </>
          )}
        </h2>
      </Reveal>

      {subtitle && (
        <Reveal y={20} scale={1} delay={0.12}>
          <p
            className={`max-w-xl text-base leading-relaxed sm:text-lg ${
              dark ? "text-chrome-300" : "text-chrome-600"
            }`}
          >
            {subtitle}
          </p>
        </Reveal>
      )}
    </div>
  );
}
