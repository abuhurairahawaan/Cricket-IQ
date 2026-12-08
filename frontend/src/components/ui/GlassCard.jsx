export default function GlassCard({
  className = "",
  tone = "light",
  accent = false,
  hover = false,
  children,
  ...rest
}) {
  const base = tone === "dark" ? "panel-dark" : "panel";
  const accentClass = accent ? "border-t-[3px] border-t-crimson" : "";
  const hoverClass = hover
    ? "transition duration-200 hover:-translate-y-0.5 hover:border-crimson"
    : "";

  return (
    <div
      className={`${base} relative ${accentClass} ${hoverClass} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
