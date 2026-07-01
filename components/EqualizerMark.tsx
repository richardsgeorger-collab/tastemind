// The signature glyph: a small equalizer. Animated by default (CSS keyframes in
// globals.css, which fall back to a static shape under prefers-reduced-motion).

interface Props {
  size?: number;
  color?: string;
  bars?: number;
  animated?: boolean;
  className?: string;
}

const HEIGHTS = [0.45, 1, 0.7, 0.9, 0.6, 0.8];

export function EqualizerMark({
  size = 20,
  color = "#1db954",
  bars = 4,
  animated = true,
  className = "",
}: Props) {
  const barWidth = Math.max(2, Math.round(size / (bars * 2)));
  const gap = Math.max(2, Math.round(size / 10));

  return (
    <span
      className={`inline-flex items-end ${className}`}
      style={{ height: size, gap }}
      aria-hidden="true"
    >
      {Array.from({ length: bars }).map((_, i) => (
        <span
          key={i}
          className={animated ? "eq-bar" : ""}
          style={{
            width: barWidth,
            height: Math.round(HEIGHTS[i % HEIGHTS.length] * size),
            background: color,
            borderRadius: 1,
            animationDelay: `${i * 0.15}s`,
          }}
        />
      ))}
    </span>
  );
}
