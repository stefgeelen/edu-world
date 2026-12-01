import { cn } from '@/lib/utils';
import {
  BUDDY_FEET_Y,
  BUDDY_SIZE,
  cropFor,
  GROUND_Y,
  PROP_WIDTH,
  SCENE_H,
  SCENE_W,
  type Distance,
  type Scene,
} from '@/lib/nearFarQuestions';

/*
 * One "photo" of Dichtbij of ver? (src/lib/nearFarQuestions.ts): the same
 * flat scene every time, cut out more or less tightly around the Buddy. A
 * white edge makes it look like a printed photo on the dark card.
 */

const SKY = '#bae6fd';
const GRASS = '#86efac';
const GRASS_DARK = '#4ade80';

export function NearFarPhoto({ scene, distance, buddyArt, className, label }: {
  scene: Scene;
  distance: Distance;
  buddyArt: string;
  className?: string;
  label?: string;
}) {
  const crop = cropFor(scene, distance);
  return (
    <div className={cn('overflow-hidden rounded-2xl bg-white p-1.5 shadow-lg', className)}>
      <svg
        viewBox={`${crop.x} ${crop.y} ${crop.w} ${crop.h}`}
        preserveAspectRatio="xMidYMid slice"
        className="block aspect-[3/2] h-auto w-full rounded-xl"
        role="img"
        aria-label={label}
        data-testid="near-far-photo"
        data-distance={distance}
      >
        <rect x={0} y={0} width={SCENE_W} height={SCENE_H} fill={SKY} />
        <circle cx={326} cy={34} r={17} fill="#fde047" />
        {scene.clouds.map(([x, y], i) => (
          <g key={i} fill="#ffffff">
            <ellipse cx={x} cy={y} rx={24} ry={10} />
            <ellipse cx={x - 12} cy={y + 3} rx={14} ry={8} />
            <ellipse cx={x + 13} cy={y + 2} rx={15} ry={8} />
          </g>
        ))}
        <rect x={0} y={GROUND_Y} width={SCENE_W} height={SCENE_H - GROUND_Y} fill={GRASS} />
        <rect x={0} y={GROUND_Y} width={SCENE_W} height={5} fill={GRASS_DARK} />
        <Prop scene={scene} />
        {scene.flowers.map((x, i) => {
          const y = GROUND_Y + 22 + ((i * 17) % 44);
          return (
            <g key={i}>
              <line x1={x} y1={y} x2={x} y2={y + 8} stroke="#15803d" strokeWidth={1.5} />
              <circle cx={x} cy={y} r={3.2} fill={i % 2 ? '#f472b6' : '#facc15'} />
            </g>
          );
        })}
        <ellipse cx={scene.buddyX} cy={BUDDY_FEET_Y - 2} rx={BUDDY_SIZE * 0.3} ry={5} fill="#166534" opacity={0.25} />
        <image
          href={buddyArt}
          x={scene.buddyX - BUDDY_SIZE / 2}
          y={BUDDY_FEET_Y - BUDDY_SIZE}
          width={BUDDY_SIZE}
          height={BUDDY_SIZE}
          preserveAspectRatio="xMidYMax meet"
        />
      </svg>
    </div>
  );
}

/** The goal, tree or house beside the Buddy: plain shapes. */
function Prop({ scene }: { scene: Scene }) {
  const x = scene.propX;
  const w = PROP_WIDTH[scene.prop];
  const foot = BUDDY_FEET_Y - 6;
  switch (scene.prop) {
    case 'goal': {
      const top = foot - 64;
      return (
        <g>
          <g stroke="#e2e8f0" strokeWidth={1.2}>
            {Array.from({ length: Math.floor(w / 12) }, (_, i) => <line key={`v${i}`} x1={x + 6 + i * 12} y1={top} x2={x + 6 + i * 12} y2={foot} />)}
            {Array.from({ length: 5 }, (_, i) => <line key={`h${i}`} x1={x} y1={top + 6 + i * 12} x2={x + w} y2={top + 6 + i * 12} />)}
          </g>
          <path d={`M ${x} ${foot} L ${x} ${top} L ${x + w} ${top} L ${x + w} ${foot}`} fill="none" stroke="#ffffff" strokeWidth={5} strokeLinejoin="round" />
        </g>
      );
    }
    case 'tree':
      return (
        <g>
          <rect x={x + w / 2 - 8} y={foot - 60} width={16} height={60} rx={3} fill="#92400e" />
          <circle cx={x + w / 2} cy={foot - 82} r={34} fill="#22c55e" />
          <circle cx={x + 16} cy={foot - 62} r={20} fill="#16a34a" />
          <circle cx={x + w - 16} cy={foot - 62} r={20} fill="#16a34a" />
        </g>
      );
    case 'house': {
      const top = foot - 64;
      return (
        <g>
          <rect x={x} y={top} width={w} height={64} fill="#fde68a" />
          <polygon points={`${x - 8},${top} ${x + w / 2},${top - 40} ${x + w + 8},${top}`} fill="#ef4444" />
          <rect x={x + w / 2 - 11} y={foot - 34} width={22} height={34} rx={2} fill="#b45309" />
          <rect x={x + 10} y={top + 14} width={22} height={20} fill="#7dd3fc" stroke="#ffffff" strokeWidth={2.5} />
          <rect x={x + w - 32} y={top + 14} width={22} height={20} fill="#7dd3fc" stroke="#ffffff" strokeWidth={2.5} />
        </g>
      );
    }
  }
}
