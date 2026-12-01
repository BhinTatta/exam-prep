import { cn } from "@/lib/utils";
import { RANK_YEARS } from "@/lib/rank-predictor/data";
import { estimateForYear } from "@/lib/rank-predictor/predict";

// The hero's three illustrations. Each one is a plot or an instrument a
// physics student would actually meet — a filtered signal, the exam palette,
// a marks-vs-rank curve, a vernier scale — instead of the atoms and rockets
// every "science" landing page reaches for.
//
// All geometry is computed here, deterministically, on the server: no random
// numbers (they would differ between the prerender and hydration) and no
// client JavaScript. Every SVG is decorative (aria-hidden); the panel that
// holds it states the same thing in text.

const round = (n: number) => Math.round(n * 10) / 10;

/* -------------------------------------------------------------------------- */
/* Fig. 1 — a noisy signal that resolves into a clean wave past t = 30 min.   */
/* -------------------------------------------------------------------------- */

const SIG_W = 320;
const SIG_H = 76;
const SIG_SPLIT = 0.46;

function smoothstep(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function signalPath() {
  const pts: string[] = [];
  const N = 220;
  for (let i = 0; i <= N; i++) {
    const x = i / N;
    // Phased to cross zero, rising, at the split, so the clean wave grows out
    // of the noise instead of appearing from a flat line.
    const clean = Math.sin(2 * Math.PI * 3.25 * (x - SIG_SPLIT));
    // Incommensurate frequencies read as noise without needing a PRNG.
    const noise =
      0.55 * Math.sin(2 * Math.PI * 11.3 * x + 1.1) +
      0.4 * Math.sin(2 * Math.PI * 23.7 * x + 0.4) +
      0.3 * Math.sin(2 * Math.PI * 41.9 * x + 2.3) +
      0.2 * Math.sin(2 * Math.PI * 67.1 * x + 0.7);
    const settled = smoothstep(SIG_SPLIT - 0.06, SIG_SPLIT + 0.12, x);
    const y = 0.85 * clean * (0.35 + 0.65 * settled) + (1 - settled) * 0.6 * noise;
    pts.push(`${i ? "L" : "M"}${round(x * SIG_W)} ${round(SIG_H / 2 - y * SIG_H * 0.4)}`);
  }
  return pts.join(" ");
}

const SIGNAL = signalPath();

export function SignalFigure({ className }: { className?: string }) {
  const split = SIG_SPLIT * 100;
  return (
    <div className={cn("flex flex-col gap-1.5", className)} aria-hidden>
      {/* Stretched to the panel's width at a fixed height; non-scaling
          strokes keep the line weights honest at any aspect ratio. */}
      <svg viewBox={`0 0 ${SIG_W} ${SIG_H}`} preserveAspectRatio="none" className="h-20 w-full overflow-visible" fill="none">
        <line x1="0" x2={SIG_W} y1={SIG_H / 2} y2={SIG_H / 2} className="stroke-foreground/15" strokeDasharray="2 3" vectorEffect="non-scaling-stroke" />
        <line x1={SIG_SPLIT * SIG_W} x2={SIG_SPLIT * SIG_W} y1="0" y2={SIG_H} className="stroke-foreground/30" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
        <path
          d={SIGNAL}
          className="animate-reveal stroke-primary"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className="relative h-3.5 font-mono text-[10px] text-muted-foreground">
        <span className="absolute left-0">
          <span className="hidden sm:inline">months of </span>guesswork
        </span>
        <span className="absolute -translate-x-1/2 text-foreground" style={{ left: `${split}%` }}>
          t = 30 min
        </span>
        <span className="absolute right-0">a plan</span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Fig. 2 — the question palette, in the real exam's shapes and colours.      */
/* -------------------------------------------------------------------------- */

// Same shape-and-colour language as components/mock-tests/palette.tsx, at
// thumbnail size, so the hero shows the screen the student will actually get.
const TILE = {
  a: "bg-green-600 [clip-path:polygon(50%_0,100%_32%,100%_100%,0_100%,0_32%)]",
  n: "bg-red-600 [clip-path:polygon(0_0,100%_0,100%_68%,50%_100%,0_68%)]",
  m: "rounded-full bg-violet-600",
  v: "rounded-[3px] border border-foreground/25 bg-muted",
} as const;

// Thirty questions, about two-thirds of the way through a sitting.
const PALETTE = "aaanaamaaa" + "anaaamaana" + "aamvvvvvvv";

export function PaletteFigure({ className }: { className?: string }) {
  return (
    <div className={cn("grid grid-cols-10 gap-1.5", className)} aria-hidden>
      {PALETTE.split("").map((s, i) => (
        <span key={i} className={cn("aspect-square w-full", TILE[s as keyof typeof TILE])} />
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Fig. 3 — marks vs AIR on a log axis, one curve per year.                   */
/* -------------------------------------------------------------------------- */

// Drawn near the size it renders at, so the axis labels stay legible.
const PLOT_W = 260;
const PLOT_H = 132;
const PAD = { l: 26, r: 6, t: 6, b: 18 };
const MARKS = [10, 70] as const;
const LOG_RANK = [0, Math.log10(5000)] as const;

const px = (marks: number) => PAD.l + ((marks - MARKS[0]) / (MARKS[1] - MARKS[0])) * (PLOT_W - PAD.l - PAD.r);
// Rank 1 at the top: a better rank is higher up, as a student reads it.
const py = (rank: number) =>
  PAD.t + ((Math.log10(rank) - LOG_RANK[0]) / (LOG_RANK[1] - LOG_RANK[0])) * (PLOT_H - PAD.t - PAD.b);

// The predictor interpolates linearly in log-rank between anchors, so a
// polyline on a log axis is exactly the model, not an approximation of it.
const curve = (anchors: { marks: number; rank: number }[]) =>
  anchors
    .filter((a) => a.marks <= MARKS[1])
    .map((a, i) => `${i ? "L" : "M"}${round(px(a.marks))} ${round(py(a.rank))}`)
    .join(" ");

export function RankCurveFigure({ marks, className }: { marks: number; className?: string }) {
  const [latest, ...older] = RANK_YEARS;
  const estimate = estimateForYear(latest, marks);
  const x = px(marks);
  const y = estimate.rank ? py(estimate.rank) : null;
  const floor = PLOT_H - PAD.b;

  return (
    <svg viewBox={`0 0 ${PLOT_W} ${PLOT_H}`} className={cn("w-full overflow-visible", className)} aria-hidden fill="none">
      {/* Decade gridlines and axis labels. */}
      <g className="font-mono" fontSize="9">
        {[1, 10, 100, 1000].map((r) => (
          <g key={r}>
            <line x1={PAD.l} x2={PLOT_W - PAD.r} y1={py(r)} y2={py(r)} className="stroke-foreground/10" />
            <text x={PAD.l - 5} y={py(r) + 3} textAnchor="end" className="fill-muted-foreground">
              {r === 1 ? "1" : `10${"⁰¹²³"[Math.log10(r)]}`}
            </text>
          </g>
        ))}
        {[20, 30, 40, 50, 60, 70].map((m) => (
          <g key={m}>
            <line x1={px(m)} x2={px(m)} y1={floor} y2={floor + 3} className="stroke-foreground/40" />
            <text x={px(m)} y={floor + 12} textAnchor="middle" className="fill-muted-foreground">
              {m}
            </text>
          </g>
        ))}
      </g>
      <line x1={PAD.l} x2={PLOT_W - PAD.r} y1={floor} y2={floor} className="stroke-foreground/40" />
      <line x1={PAD.l} x2={PAD.l} y1={PAD.t} y2={floor} className="stroke-foreground/40" />

      {older.map((y) => (
        <path key={y.year} d={curve(y.anchors)} className="stroke-foreground/20" strokeWidth="1" />
      ))}
      <path
        d={curve(latest.anchors)}
        pathLength={1}
        className="animate-trace stroke-primary"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />

      {y !== null && (
        <g>
          <line x1={x} x2={x} y1={y} y2={floor} className="stroke-highlight" strokeDasharray="2 2" />
          <line x1={PAD.l} x2={x} y1={y} y2={y} className="stroke-highlight" strokeDasharray="2 2" />
          <circle cx={x} cy={y} r="7" className="animate-ping-slow fill-highlight/30" />
          <circle cx={x} cy={y} r="3.25" className="fill-highlight stroke-background" strokeWidth="1.5" />
        </g>
      )}
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* A vernier scale, used as the hero's bottom edge.                           */
/* -------------------------------------------------------------------------- */

// Main scale: a tick every 8px, a longer one every 40px. Under it, a vernier
// — ten divisions in the space of nine — whose zero sits 0.3 of a division
// past a main tick, so its third division is the one that lines up. Drawn to
// scale: it genuinely reads 30.3 (the aligned tick is the coloured one).
export function VernierRule({ className }: { className?: string }) {
  const unit = 8;
  const zero = 30 * unit + 0.3 * unit;
  return (
    <svg className={cn("h-6 w-full", className)} aria-hidden>
      <defs>
        <pattern id="vernier-main" width={unit * 10} height="24" patternUnits="userSpaceOnUse">
          {Array.from({ length: 10 }, (_, i) => (
            <line
              key={i}
              x1={i * unit + 0.5}
              x2={i * unit + 0.5}
              y1="0"
              y2={i === 0 ? 11 : i === 5 ? 8 : 5}
              stroke="currentColor"
            />
          ))}
        </pattern>
      </defs>
      <rect width="100%" height="12" fill="url(#vernier-main)" />
      {Array.from({ length: 11 }, (_, i) => {
        const x = zero + i * unit * 0.9 + 0.5;
        return (
          <line
            key={i}
            x1={x}
            x2={x}
            y1="13"
            y2={i === 0 || i === 10 ? 23 : i === 5 ? 21 : 18}
            stroke="currentColor"
            className={i === 3 ? "text-primary" : undefined}
          />
        );
      })}
    </svg>
  );
}
