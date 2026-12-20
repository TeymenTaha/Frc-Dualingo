import type { ProgressStatus } from '@frc/shared';
import styles from './StageRoute.module.css';

const WIDTH = 300;
const HEIGHT = 120;
const PAD_X = 22;
const HIGH = 34;
const LOW = 86;

interface Point {
  x: number;
  y: number;
}

/** Pointy-top hexagon centered on a point. */
function hexagon({ x, y }: Point, radius: number): string {
  const half = (radius * Math.sqrt(3)) / 2;
  return `M${x} ${y - radius}L${x + half} ${y - radius / 2}V${y + radius / 2}L${x} ${y + radius}L${x - half} ${y + radius / 2}V${y - radius / 2}Z`;
}

function curve(from: Point, to: Point): string {
  const dx = (to.x - from.x) / 2;
  return `M${from.x} ${from.y}C${from.x + dx} ${from.y} ${to.x - dx} ${to.y} ${to.x} ${to.y}`;
}

/** A small picture of one stage: its lessons as nuts on a wave, the next one highlighted. */
export function StageRoute({ lessons, current, label }: { lessons: ProgressStatus[]; current: number; label: string }) {
  const step = lessons.length > 1 ? (WIDTH - 2 * PAD_X) / (lessons.length - 1) : 0;
  const points = lessons.map(
    (_, index): Point => ({
      x: lessons.length > 1 ? PAD_X + index * step : WIDTH / 2,
      y: index % 2 === 0 ? LOW : HIGH,
    }),
  );
  return (
    <svg className={styles.route} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={label}>
      {points.slice(1).map((point, index) => {
        const from = points[index];
        if (!from) return null;
        const reached = index < current;
        return <path key={index} d={curve(from, point)} className={reached ? styles.lineDone : styles.line} />;
      })}
      {points.map((point, index) => {
        const status = index === current ? 'current' : lessons[index];
        return (
          <path
            key={index}
            d={hexagon(point, index === current ? 13 : 11)}
            className={styles.node}
            data-status={status}
          />
        );
      })}
    </svg>
  );
}
