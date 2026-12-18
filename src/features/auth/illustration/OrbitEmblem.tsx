import React, { useId } from "react";
import styles from "./illustration.module.css";

/** Coloured segments of the 360° ring (green / mint / amber), evenly spaced. */
const RING_SEGMENTS = [
  { color: "#8FD3B4", offset: 0 },
  { color: "#5FB894", offset: -69.12 },
  { color: "#FFC56E", offset: -138.24 },
  { color: "#8FD3B4", offset: -207.36 },
  { color: "#5FB894", offset: -276.48 },
  { color: "#FFC56E", offset: -345.6 },
];

/** One wave period is 75 units; the path spans 4 periods so it can slide left seamlessly. */
function wavePath(baseline: number, amplitude: number) {
  let d = `M0 ${baseline}`;
  for (let x = 0; x < 300; x += 37.5) {
    const dir = (x / 37.5) % 2 === 0 ? -1 : 1;
    d += ` Q${x + 18.75} ${baseline + dir * amplitude} ${x + 37.5} ${baseline}`;
  }
  return `${d} V150 H0 Z`;
}

const FRONT_WAVE = wavePath(92, 4);
const BACK_WAVE = wavePath(88, 5);

/** Below this size the curved "JOBSIN" is too small to read, so only "360°" is shown. */
const CURVED_LABEL_MIN_SIZE = 120;

/**
 * The "360° JOBSIN" emblem: a flowing coloured ring around a white disc whose
 * lower half is filled with gently moving water. "JOBSIN" curves along the top
 * of the disc like a seal; "360°" sits in the middle above the water.
 */
export function OrbitEmblem({ size = 150 }: { size?: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const clipId = `emblem-clip-${uid}`;
  const arcId = `emblem-arc-${uid}`;
  const showCurvedLabel = size >= CURVED_LABEL_MIN_SIZE;

  return (
    <div
      className="relative shrink-0 rounded-full shadow-[0_0_0_14px_rgba(143,211,180,0.08),0_0_70px_rgba(143,211,180,0.35),0_24px_50px_rgba(0,0,0,0.35)]"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 150 150" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <clipPath id={clipId}>
            <circle cx="75" cy="75" r="54" />
          </clipPath>
          {/* Upper arc inside the white disc, left to right, for the curved label */}
          <path id={arcId} d="M35 75 A40 40 0 0 1 115 75" />
        </defs>
        <circle cx="75" cy="75" r="75" fill="#0F4A3A" />

        <g className={styles.ringFlow}>
          <g transform="rotate(-84 75 75)">
            {RING_SEGMENTS.map((segment) => (
              <circle
                key={segment.offset}
                cx="75"
                cy="75"
                r="66"
                fill="none"
                stroke={segment.color}
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray="58 356.7"
                strokeDashoffset={segment.offset}
              />
            ))}
          </g>
        </g>

        <circle cx="75" cy="75" r="54" fill="#ffffff" />
        <g clipPath={`url(#${clipId})`}>
          <g className={styles.waterLevel}>
            <path className={styles.waveBack} d={BACK_WAVE} fill="#E3F1EA" />
            <path className={styles.waveFront} d={FRONT_WAVE} fill="#CBE8DA" />
          </g>
        </g>
        {showCurvedLabel ? null : (
          <circle cx="75" cy="75" r="47" fill="none" stroke="#D5EADF" strokeWidth="1.5" strokeDasharray="2 5" />
        )}

        {showCurvedLabel ? (
          <text fill="#1F6F52" fontSize="12" fontWeight="800" letterSpacing="3.2" style={{ fontFamily: "var(--font-auth-body)" }}>
            <textPath href={`#${arcId}`} startOffset="50%" textAnchor="middle">
              JOBSIN
            </textPath>
          </text>
        ) : null}
        <text
          x="75"
          y={showCurvedLabel ? 88 : 86}
          textAnchor="middle"
          fill="#0C3A2E"
          fontSize={showCurvedLabel ? 36 : 40}
          fontWeight="800"
          letterSpacing="-1"
          style={{ fontFamily: "var(--font-auth-heading)" }}
        >
          360
          <tspan fill="#F2A93B" fontSize={showCurvedLabel ? 22 : 24} dy={showCurvedLabel ? -13 : -15}>
            °
          </tspan>
        </text>
      </svg>
    </div>
  );
}
