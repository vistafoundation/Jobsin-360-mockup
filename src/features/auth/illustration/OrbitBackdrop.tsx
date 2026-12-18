import React from "react";
import { STAGE } from "./ShowcaseCards";

const CX = STAGE.width / 2;
const CY = STAGE.centerY;
const LEFT_EDGE = 208;
const RIGHT_EDGE = STAGE.width - 208;

/** Orbit rings, glow and dashed connectors from the emblem to each card. */
export function OrbitBackdrop() {
  return (
    <svg
      viewBox={`0 0 ${STAGE.width} ${STAGE.height}`}
      className="absolute inset-0 h-full w-full overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="authOrbitGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#8FD3B4" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#8FD3B4" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={CX} cy={CY} r="190" fill="url(#authOrbitGlow)" />
      <circle cx={CX} cy={CY} r="118" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="1.5" strokeDasharray="3 7" />
      <circle cx={CX} cy={CY} r="178" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1.5" />
      <circle cx={CX} cy={CY} r="236" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="1.5" strokeDasharray="3 7" />

      <g fill="none" stroke="rgba(143,211,180,0.55)" strokeWidth="1.5" strokeDasharray="4 5">
        <path d={`M${CX - 58} ${CY - 56} Q${CX - 84} ${CY - 120} ${LEFT_EDGE} ${CY - 150}`} />
        <path d={`M${CX + 58} ${CY - 56} Q${CX + 84} ${CY - 120} ${RIGHT_EDGE} ${CY - 150}`} />
        <path d={`M${CX - 80} ${CY} L${LEFT_EDGE} ${CY}`} />
        <path d={`M${CX + 80} ${CY} L${RIGHT_EDGE} ${CY}`} />
      </g>
      <g fill="none" stroke="rgba(255,197,110,0.55)" strokeWidth="1.5" strokeDasharray="4 5">
        <path d={`M${CX - 58} ${CY + 56} Q${CX - 84} ${CY + 100} ${LEFT_EDGE} ${CY + 118}`} />
        <path d={`M${CX + 58} ${CY + 56} Q${CX + 84} ${CY + 100} ${RIGHT_EDGE} ${CY + 118}`} />
      </g>

      <circle cx={CX} cy={CY - 178} r="5" fill="#FFC56E" />
      <circle cx={CX} cy={CY + 178} r="4" fill="#8FD3B4" />
    </svg>
  );
}
