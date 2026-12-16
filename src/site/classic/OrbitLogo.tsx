import { BACK, FRONT, SATELLITE, svgPath } from "../../shared/brand/logo";

/** le logo de la marque Enzo Dylan, en blanc sur le bleu Klein */
export function OrbitLogo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true">
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={svgPath(BACK)} stroke="#fff" strokeWidth="3" />
        <circle cx="50" cy="50" r="21" fill="#fff" />
        <path d={svgPath(FRONT)} stroke="var(--klein)" strokeWidth="8" />
        <path d={svgPath(FRONT)} stroke="#fff" strokeWidth="3" />
        <circle cx={SATELLITE[0]} cy={SATELLITE[1]} r="6" fill="#fff" stroke="var(--klein)" strokeWidth="3" />
      </g>
    </svg>
  );
}
