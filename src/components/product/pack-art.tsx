// A small drawn pack for products without a photo. `art` is "<id>:<shape>:<label style>:<accent colour>".
// Decorative: the product name is always written next to it.
const SHAPES = ["jar", "squat", "tin", "pouch"] as const;
type Shape = (typeof SHAPES)[number];

function parse(art: string): { shape: Shape; accent: string } {
  const [, shape = "", , accent = ""] = art.split(":");
  return {
    shape: (SHAPES as readonly string[]).includes(shape) ? (shape as Shape) : "jar",
    accent: /^#[0-9a-fA-F]{6}$/.test(accent) ? accent : "#4A1526",
  };
}

export function PackArt({ art, className = "" }: { art: string; className?: string }) {
  const { shape, accent } = parse(art);
  const label = (x: number, y: number, w: number, h: number) => (
    <>
      <rect x={x} y={y} width={w} height={h} fill="#fff" />
      <rect x={x + 5} y={y + 5} width={w - 10} height={h - 10} fill="none" stroke={accent} strokeWidth="1.4" />
      <rect x={x + w * 0.25} y={y + h * 0.4} width={w * 0.5} height="5" rx="2.5" fill={accent} />
      <rect x={x + w * 0.35} y={y + h * 0.4 + 12} width={w * 0.3} height="4" rx="2" fill={accent} opacity=".5" />
    </>
  );
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 200 280" className={className}>
      {(shape === "jar" || shape === "squat") && (
        <>
          <path
            d={shape === "jar" ? "M34 50 Q12 60 12 88 V252 Q12 274 34 274 H166 Q188 274 188 252 V88 Q188 60 166 50 Z" : "M34 100 Q12 110 12 138 V252 Q12 274 34 274 H166 Q188 274 188 252 V138 Q188 110 166 100 Z"}
            fill={accent}
            opacity=".85"
          />
          {shape === "jar" ? label(12, 112, 176, 122) : label(12, 138, 176, 100)}
          <rect x="28" y={shape === "jar" ? 10 : 60} width="144" height="36" rx="5" fill="#C9A45C" />
        </>
      )}
      {shape === "tin" && (
        <>
          <rect x="30" y="44" width="140" height="230" rx="6" fill={accent} />
          {label(30, 90, 140, 130)}
          <rect x="26" y="18" width="148" height="30" rx="5" fill="#C9A45C" />
        </>
      )}
      {shape === "pouch" && (
        <>
          <path d="M34 30 H166 L178 274 H22 Z" fill={accent} />
          {label(40, 100, 120, 120)}
          <rect x="34" y="30" width="132" height="8" fill="#000" opacity=".18" />
        </>
      )}
    </svg>
  );
}
