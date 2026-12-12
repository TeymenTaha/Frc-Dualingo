import type { Diagram as DiagramData, DiagramElement, DiagramTone } from '@frc/shared';
import type { CSSProperties, ReactNode } from 'react';
import { useLocalized } from '../../i18n/useLocalized.ts';
import styles from './Diagram.module.css';

const TONE_COLORS: Record<DiagramTone, string> = {
  default: 'var(--color-text)',
  muted: 'var(--color-text-muted)',
  accent: 'var(--color-primary)',
  success: 'var(--color-success)',
  warning: 'var(--color-warning)',
  danger: 'var(--color-danger)',
  metal: 'var(--diagram-metal)',
  red: 'var(--diagram-red)',
  black: 'var(--diagram-black)',
  yellow: 'var(--diagram-yellow)',
  green: 'var(--diagram-green)',
};

export function toneColor(tone: DiagramTone | null | undefined): string {
  return TONE_COLORS[tone ?? 'default'];
}

const FONT_SIZES = { sm: 12, md: 14, lg: 18 } as const;

function fillFor(color: string, fill: 'outline' | 'soft' | 'solid' | undefined): string {
  if (fill === 'solid') return color;
  if (fill === 'soft') return `color-mix(in srgb, ${color} 14%, transparent)`;
  return 'none';
}

/** Arrowhead drawn as a polygon so it inherits the line's color in every browser. */
function arrowHead(x1: number, y1: number, x2: number, y2: number, size: number): string {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const point = (offset: number) =>
    `${x2 - size * Math.cos(angle + offset)},${y2 - size * Math.sin(angle + offset)}`;
  return `${x2},${y2} ${point(0.45)} ${point(-0.45)}`;
}

function DiagramShape({ element }: { element: DiagramElement }) {
  const localized = useLocalized();
  switch (element.kind) {
    case 'rect':
    case 'circle':
    case 'path': {
      const color = toneColor(element.tone);
      const common = {
        stroke: color,
        strokeWidth: 2,
        fill: fillFor(color, element.fill),
        strokeDasharray: element.dashed ? '6 4' : undefined,
      };
      if (element.kind === 'rect') {
        return <rect x={element.x} y={element.y} width={element.width} height={element.height} rx={4} {...common} />;
      }
      if (element.kind === 'circle') return <circle cx={element.cx} cy={element.cy} r={element.r} {...common} />;
      return <path d={element.d} {...common} />;
    }
    case 'line': {
      const color = toneColor(element.tone);
      const width = element.width ?? 2;
      return (
        <g>
          <line
            x1={element.x1}
            y1={element.y1}
            x2={element.x2}
            y2={element.y2}
            stroke={color}
            strokeWidth={width}
            strokeLinecap="round"
            strokeDasharray={element.dashed ? '6 4' : undefined}
          />
          {element.arrow && (
            <polygon points={arrowHead(element.x1, element.y1, element.x2, element.y2, 6 + width * 2)} fill={color} />
          )}
        </g>
      );
    }
    case 'text':
      return (
        <text
          x={element.x}
          y={element.y}
          fill={toneColor(element.tone)}
          fontSize={FONT_SIZES[element.size ?? 'md']}
          fontWeight={element.bold ? 600 : 400}
          textAnchor={element.anchor ?? 'start'}
          dominantBaseline="middle"
        >
          {localized(element.text)}
        </text>
      );
  }
}

interface DiagramProps {
  diagram: DiagramData;
  /** Extra SVG drawn above the authored elements (wires, highlights). */
  svgOverlay?: ReactNode;
  /** HTML drawn above the picture (interactive buttons), positioned in percent of the diagram. */
  overlay?: ReactNode;
}

/** Renders an authored diagram; scales to the available width and keeps its aspect ratio. */
export function Diagram({ diagram, svgOverlay, overlay }: DiagramProps) {
  const localized = useLocalized();
  const description = localized(diagram.description);
  return (
    <div className={styles.frame} style={{ aspectRatio: `${diagram.width} / ${diagram.height}` }}>
      <svg
        className={styles.svg}
        viewBox={`0 0 ${diagram.width} ${diagram.height}`}
        role="img"
        aria-label={description}
        preserveAspectRatio="xMidYMid meet"
      >
        {diagram.elements.map((element, index) => (
          <DiagramShape key={index} element={element} />
        ))}
        {svgOverlay}
      </svg>
      {overlay && <div className={styles.overlay}>{overlay}</div>}
    </div>
  );
}

/** Positions an overlay element at diagram coordinates (center point). */
export function overlayPosition(diagram: DiagramData, x: number, y: number): CSSProperties {
  return { left: `${(x / diagram.width) * 100}%`, top: `${(y / diagram.height) * 100}%` };
}

/** Positions and sizes an overlay box in diagram coordinates. */
export function overlayBox(diagram: DiagramData, x: number, y: number, width: number, height: number): CSSProperties {
  return {
    left: `${(x / diagram.width) * 100}%`,
    top: `${(y / diagram.height) * 100}%`,
    width: `${(width / diagram.width) * 100}%`,
    height: `${(height / diagram.height) * 100}%`,
  };
}
