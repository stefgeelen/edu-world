import { cn } from '@/lib/utils';
import {
  RAISE_PER_STEP,
  sideView,
  SPOTS,
  THING_NAMES,
  THING_SIZE,
  viewSignature,
  type Layout,
  type Spot,
  type ThingKind,
} from '@/lib/viewpointQuestions';

/*
 * The drawings of Wat zie je? (src/lib/viewpointQuestions.ts): the table seen
 * from above with the four numbered spots, and the table seen from one spot.
 * Flat colours, the same colour per thing in both drawings, so a child can
 * match them.
 */

const COLOURS: Record<ThingKind, { fill: string; dark: string }> = {
  bottle: { fill: '#34d399', dark: '#047857' },
  box: { fill: '#60a5fa', dark: '#1d4ed8' },
  apple: { fill: '#f87171', dark: '#b91c1c' },
  cup: { fill: '#fbbf24', dark: '#b45309' },
};
const WOOD = { top: '#c08457', edge: '#8b5a2b', leg: '#6b3f17' };
const RIGHT = '#34d399';
const WRONG = '#fb7185';
const GOLD = '#fbbf24';

// ── The plan (from above) ──────────────────────────────────────────────────

const PLAN = 360;
const MID = PLAN / 2;
const CELL = 58;
const TABLE_HALF = 94;
const SPOT_R = 126;
const SPOT_AT: Record<Spot, [number, number]> = { 1: [-1, 0], 2: [0, -1], 3: [1, 0], 4: [0, 1] };
const spotXY = (spot: Spot, r: number): [number, number] => [MID + SPOT_AT[spot][0] * r, MID + SPOT_AT[spot][1] * r];
/** The things on the plan: the same little drawings as in the side views, smaller. */
const PLAN_SCALE = 0.72;

export interface SpotTap {
  onTap: (spot: Spot) => void;
  tapped: Spot | null;
  status: 'idle' | 'correct' | 'incorrect';
}

/**
 * The table from above. `standOn` puts the Buddy at that spot, with a light
 * beam over the table to show which way it looks; `highlight` rings the
 * things a question names and writes their name; `tap` makes the four
 * numbers tappable (the "where do you stand?" questions).
 *
 * The things are drawn upright (as you know them), not as circles from
 * above: a child could not tell a beker from an appel that way.
 */
export function TablePlan({ layout, standOn, buddyArt, highlight = [], tap, className }: {
  layout: Layout;
  standOn?: Spot;
  buddyArt?: string;
  highlight?: ThingKind[];
  tap?: SpotTap;
  className?: string;
}) {
  return (
    <svg viewBox={`0 0 ${PLAN} ${PLAN}`} className={cn('h-auto w-full', className)} role="img" aria-label="De tafel van bovenaf" data-testid="table-plan">
      <rect x={MID - TABLE_HALF} y={MID - TABLE_HALF} width={TABLE_HALF * 2} height={TABLE_HALF * 2} rx={12} fill={WOOD.top} stroke={WOOD.edge} strokeWidth={5} />
      {standOn && <LookBeam spot={standOn} />}

      {layout.map((t) => {
        const cx = MID + t.x * CELL;
        const cy = MID + t.y * CELL;
        const named = highlight.includes(t.kind);
        return (
          <g key={t.kind} data-testid={`plan-thing-${t.kind}`} data-highlight={named || undefined}>
            {named && <circle cx={cx} cy={cy - 2} r={28} fill={GOLD} fillOpacity={0.22} stroke={GOLD} strokeWidth={3} />}
            <ellipse cx={cx} cy={cy + 17} rx={15} ry={4} fill="#3b2410" opacity={0.3} />
            <g transform={`translate(${cx} ${cy + 17}) scale(${PLAN_SCALE})`}>
              <SideThing kind={t.kind} cx={0} by={0} />
            </g>
            {named && <NameTag x={cx} y={cy + 34}>{THING_NAMES[t.kind]}</NameTag>}
          </g>
        );
      })}

      {SPOTS.map((spot) => {
        const [x, y] = spotXY(spot, SPOT_R);
        const here = standOn === spot;
        const tapped = tap?.tapped === spot;
        const ring = tapped ? (tap!.status === 'incorrect' ? WRONG : tap!.status === 'correct' ? RIGHT : GOLD) : here ? GOLD : '#a78bfa';
        return (
          <g
            key={spot}
            onClick={tap ? () => tap.onTap(spot) : undefined}
            style={tap ? { cursor: 'pointer' } : undefined}
            role={tap ? 'button' : undefined}
            aria-label={tap ? `Nummer ${spot}` : undefined}
            data-testid={`spot-${spot}`}
          >
            {/* A generous invisible tap area. */}
            {tap && <circle cx={x} cy={y} r={26} fill="transparent" />}
            <circle cx={x} cy={y} r={17} fill={tapped || here ? ring : '#2d1b54'} stroke={ring} strokeWidth={3} />
            <text x={x} y={y + 1} fill={tapped || here ? '#1c1134' : '#ede9fe'} fontSize={19} fontWeight={900} textAnchor="middle" dominantBaseline="middle">
              {spot}
            </text>
          </g>
        );
      })}

      {standOn && buddyArt && (() => {
        const [x, y] = spotXY(standOn, 158);
        return <image href={buddyArt} x={x - 19} y={y - 19} width={38} height={38} data-testid="plan-buddy" />;
      })()}
    </svg>
  );
}

/** A light beam from the spot over the whole table: "from here I look that way". */
function LookBeam({ spot }: { spot: Spot }) {
  const [dx, dy] = SPOT_AT[spot];
  const apex: [number, number] = [MID + dx * (SPOT_R - 20), MID + dy * (SPOT_R - 20)];
  const base: [number, number] = [MID - dx * TABLE_HALF, MID - dy * TABLE_HALF];
  const side: [number, number] = [-dy * TABLE_HALF, dx * TABLE_HALF];
  const points = [apex, [base[0] + side[0], base[1] + side[1]], [base[0] - side[0], base[1] - side[1]]]
    .map(([x, y]) => `${x},${y}`).join(' ');
  return <polygon points={points} fill={GOLD} opacity={0.3} data-testid="look-beam" />;
}

function NameTag({ x, y, children }: { x: number; y: number; children: string }) {
  const w = children.length * 9 + 14;
  return (
    <g>
      <rect x={x - w / 2} y={y - 10} width={w} height={20} rx={10} fill="#1c1134" stroke={GOLD} strokeWidth={1.5} />
      <text x={x} y={y + 1} fill={GOLD} fontSize={13} fontWeight={900} textAnchor="middle" dominantBaseline="middle">{children}</text>
    </g>
  );
}

// ── The side view (from one spot) ──────────────────────────────────────────

const SIDE_W = 200;
const SIDE_H = 132;
const FRONT_Y = 96;
const COL_GAP = 52;

/** The table as you see it from a spot: left to right, near things in front of far ones. */
export function TableSideView({ layout, spot, className, label }: {
  layout: Layout;
  spot: Spot;
  className?: string;
  label?: string;
}) {
  // Far things first, so the near ones are drawn over them. Hidden things are left out altogether.
  const things = sideView(layout, spot).filter((s) => s.visible).sort((a, b) => b.dist - a.dist);
  return (
    <svg
      viewBox={`0 0 ${SIDE_W} ${SIDE_H}`}
      className={cn('h-auto w-full', className)}
      role="img"
      aria-label={label}
      data-testid="table-side-view"
      data-view={viewSignature(layout, spot)}
    >
      {/* The table top, seen a little from above, then the front edge and the legs. */}
      <polygon points={`22,${FRONT_Y} 178,${FRONT_Y} 166,58 34,58`} fill={WOOD.top} />
      {[34, 158].map((x) => <rect key={x} x={x} y={FRONT_Y + 8} width={9} height={26} rx={2} fill={WOOD.leg} />)}
      <rect x={16} y={FRONT_Y} width={168} height={9} rx={3} fill={WOOD.edge} />
      {things.map((t) => (
        <SideThing key={t.kind} kind={t.kind} cx={SIDE_W / 2 + t.col * COL_GAP} by={FRONT_Y - 2 - (t.dist + 1) * RAISE_PER_STEP} />
      ))}
    </svg>
  );
}

function SideThing({ kind, cx, by }: { kind: ThingKind; cx: number; by: number }) {
  const { fill, dark } = COLOURS[kind];
  const { w, h } = THING_SIZE[kind];
  switch (kind) {
    case 'bottle':
      return (
        <g data-thing={kind}>
          <rect x={cx - w / 2} y={by - 44} width={w} height={44} rx={5} fill={fill} stroke={dark} strokeWidth={2} />
          <path d={`M ${cx - w / 2 + 2} ${by - 42} Q ${cx - 5} ${by - 52} ${cx - 5} ${by - 58} L ${cx + 5} ${by - 58} Q ${cx + 5} ${by - 52} ${cx + w / 2 - 2} ${by - 42} Z`} fill={fill} stroke={dark} strokeWidth={2} />
          <rect x={cx - 6} y={by - h} width={12} height={7} rx={2} fill={dark} />
          <rect x={cx - w / 2 + 2} y={by - 30} width={w - 4} height={12} fill="#ecfdf5" opacity={0.8} />
        </g>
      );
    case 'box':
      return (
        <g data-thing={kind}>
          <rect x={cx - w / 2} y={by - h} width={w} height={h} rx={2} fill={fill} stroke={dark} strokeWidth={2} />
          <rect x={cx - w / 2 - 2} y={by - h} width={w + 4} height={8} rx={2} fill={dark} />
        </g>
      );
    case 'apple':
      return (
        <g data-thing={kind}>
          <circle cx={cx} cy={by - h / 2} r={h / 2} fill={fill} stroke={dark} strokeWidth={2} />
          <line x1={cx} y1={by - h + 2} x2={cx + 2} y2={by - h - 5} stroke="#78350f" strokeWidth={2.5} strokeLinecap="round" />
          <ellipse cx={cx + 7} cy={by - h - 2} rx={5} ry={2.5} fill="#16a34a" transform={`rotate(-25 ${cx + 7} ${by - h - 2})`} />
        </g>
      );
    case 'cup':
      return (
        <g data-thing={kind}>
          <path d={`M ${cx - w / 2} ${by - h} L ${cx + w / 2} ${by - h} L ${cx + w / 2 - 4} ${by} L ${cx - w / 2 + 4} ${by} Z`} fill={fill} stroke={dark} strokeWidth={2} strokeLinejoin="round" />
          <ellipse cx={cx} cy={by - h} rx={w / 2} ry={3.5} fill={dark} />
        </g>
      );
  }
}
