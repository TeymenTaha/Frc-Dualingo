import {
  DndContext,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragMoveEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import {
  connectionKey,
  MISSING_CONNECTIONS,
  type WiringAnswer,
  type WiringComponentView,
  type WiringPortView,
  type WiringView,
} from '@frc/shared';
import { useRef, useState, type CSSProperties } from 'react';
import { Diagram, overlayPosition, toneColor } from '../../../components/content/Diagram.tsx';
import { useLocalized } from '../../../i18n/useLocalized.ts';
import { useTranslation } from '../../../i18n/useTranslation.ts';
import { verdictOf, type ExerciseRendererProps } from '../types.ts';
import styles from './exercise.module.css';
import visual from './visual.module.css';
import { useDndAccessibility } from '../useDndAccessibility.ts';

type Wire = [string, string];
interface Point {
  x: number;
  y: number;
}

const NORMALS = { left: { x: -1, y: 0 }, right: { x: 1, y: 0 }, top: { x: 0, y: -1 }, bottom: { x: 0, y: 1 } } as const;

function portPoint(component: WiringComponentView, port: WiringPortView): Point {
  switch (port.side) {
    case 'left':
      return { x: component.x, y: component.y + port.offset * component.height };
    case 'right':
      return { x: component.x + component.width, y: component.y + port.offset * component.height };
    case 'top':
      return { x: component.x + port.offset * component.width, y: component.y };
    case 'bottom':
      return { x: component.x + port.offset * component.width, y: component.y + component.height };
  }
}

/** Smooth wire leaving each port along its side's normal. */
function wirePath(a: Point, aSide: keyof typeof NORMALS, b: Point, bSide: keyof typeof NORMALS | null): string {
  const reach = Math.max(30, Math.hypot(b.x - a.x, b.y - a.y) / 3);
  const na = NORMALS[aSide];
  const nb = bSide ? NORMALS[bSide] : { x: 0, y: 0 };
  return `M ${a.x} ${a.y} C ${a.x + na.x * reach} ${a.y + na.y * reach}, ${b.x + nb.x * reach} ${b.y + nb.y * reach}, ${b.x} ${b.y}`;
}

export function Wiring({ exercise, onAnswerChange, checked }: ExerciseRendererProps<WiringView, WiringAnswer>) {
  const { t } = useTranslation();
  const localized = useLocalized();
  const [wires, setWires] = useState<Wire[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ from: string; to: Point } | null>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const accessibility = useDndAccessibility('tap');
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  const ports = new Map(
    exercise.components.flatMap((component) =>
      component.ports.map((port) => [port.id, { component, port, point: portPoint(component, port) }] as const),
    ),
  );
  const portName = (id: string) => {
    const entry = ports.get(id);
    return entry ? `${localized(entry.component.label)} ${localized(entry.port.label)}` : id;
  };
  const wireOf = (id: string) => wires.find((wire) => wire.includes(id));
  const locked = checked !== null;

  function commit(next: Wire[]) {
    setWires(next);
    onAnswerChange(next.length > 0 ? { connections: next } : null);
  }

  function connect(a: string, b: string) {
    if (a === b || ports.get(a)?.component.id === ports.get(b)?.component.id) return;
    commit([...wires.filter((wire) => !wire.includes(a) && !wire.includes(b)), [a, b]]);
  }

  function tapPort(id: string) {
    if (selected === null || ports.get(selected)?.component.id === ports.get(id)?.component.id) {
      setSelected(selected === id ? null : id);
      return;
    }
    connect(selected, id);
    setSelected(null);
  }

  function toDiagram(clientX: number, clientY: number): Point | null {
    const rect = layerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * exercise.board.width,
      y: ((clientY - rect.top) / rect.height) * exercise.board.height,
    };
  }

  function onDragStart({ active }: DragStartEvent) {
    const from = String(active.id);
    const entry = ports.get(from);
    if (entry) setDrag({ from, to: entry.point });
    setSelected(null);
  }

  function onDragMove({ active, activatorEvent, delta }: DragMoveEvent) {
    if (!(activatorEvent instanceof PointerEvent)) return;
    const to = toDiagram(activatorEvent.clientX + delta.x, activatorEvent.clientY + delta.y);
    if (to) setDrag({ from: String(active.id), to });
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    setDrag(null);
    if (over) connect(String(active.id), String(over.id));
  }

  const dragFrom = drag ? ports.get(drag.from) : undefined;
  const missing = checked?.mistakes.includes(MISSING_CONNECTIONS) ?? false;

  const svgOverlay = (
    <g>
      {exercise.components.map((component) => (
        <g key={component.id}>
          <rect
            x={component.x}
            y={component.y}
            width={component.width}
            height={component.height}
            rx={4}
            stroke={toneColor(component.tone)}
            strokeWidth={2}
            fill={`color-mix(in srgb, ${toneColor(component.tone)} 10%, var(--color-surface))`}
          />
          <text
            x={component.x + component.width / 2}
            y={component.y + component.height / 2}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize={14}
            fontWeight={600}
            fill="var(--color-text)"
          >
            {localized(component.label)}
          </text>
          {component.ports.map((port) => {
            const point = portPoint(component, port);
            const inset = 14;
            const normal = NORMALS[port.side];
            const anchor = port.side === 'left' ? 'start' : port.side === 'right' ? 'end' : 'middle';
            return (
              <text
                key={port.id}
                x={point.x - normal.x * inset}
                y={point.y - normal.y * inset}
                textAnchor={anchor}
                dominantBaseline="middle"
                fontSize={11}
                fill="var(--color-text-muted)"
              >
                {localized(port.label)}
              </text>
            );
          })}
        </g>
      ))}
      {wires.map((wire) => {
        const a = ports.get(wire[0]);
        const b = ports.get(wire[1]);
        if (!a || !b) return null;
        const verdict = verdictOf(checked, connectionKey(wire), true);
        const color =
          verdict === 'wrong' ? 'var(--color-danger)' : toneColor(a.port.tone ?? b.port.tone ?? (verdict ? 'success' : 'accent'));
        return (
          <path
            key={connectionKey(wire)}
            d={wirePath(a.point, a.port.side, b.point, b.port.side)}
            fill="none"
            stroke={color}
            strokeWidth={4}
            strokeLinecap="round"
            strokeDasharray={verdict === 'wrong' ? '8 5' : undefined}
          />
        );
      })}
      {dragFrom && drag && (
        <path
          d={wirePath(dragFrom.point, dragFrom.port.side, drag.to, null)}
          fill="none"
          stroke="var(--color-primary)"
          strokeWidth={3}
          strokeDasharray="6 4"
        />
      )}
    </g>
  );

  return (
    <div className={styles.stack}>
      <p className={styles.instruction} aria-live="polite">
        {selected ? t('exercise.wiringSelected', { port: portName(selected) }) : t('exercise.wiringHelp')}
      </p>
      <DndContext accessibility={accessibility} sensors={sensors} onDragStart={onDragStart} onDragMove={onDragMove} onDragEnd={onDragEnd} onDragCancel={() => setDrag(null)}>
        <Diagram
          diagram={exercise.board}
          svgOverlay={svgOverlay}
          overlay={
            <div ref={layerRef} className={visual.portLayer}>
              {[...ports.entries()].map(([id, { point, port }]) => (
                <PortButton
                  key={id}
                  id={id}
                  label={t('exercise.portLabel', {
                    port: portName(id),
                    state: wireOf(id) ? t('exercise.portConnected') : t('exercise.portFree'),
                  })}
                  style={{ ...overlayPosition(exercise.board, point.x, point.y), '--port-color': toneColor(port.tone ?? 'accent') } as CSSProperties}
                  selected={selected === id}
                  connected={wireOf(id) !== undefined}
                  disabled={locked}
                  onClick={() => tapPort(id)}
                />
              ))}
            </div>
          }
        />
      </DndContext>
      <div className={styles.field}>
        <p className={styles.instruction}>{t('exercise.wiringConnections')}</p>
        {wires.length === 0 ? (
          <p className={styles.help}>{t('exercise.wiringNone')}</p>
        ) : (
          <ul className={visual.wireList}>
            {wires.map((wire) => {
              const verdict = verdictOf(checked, connectionKey(wire), true);
              const text = `${portName(wire[0])} ↔ ${portName(wire[1])}`;
              return (
                <li key={connectionKey(wire)} className={visual.wireItem} data-verdict={verdict}>
                  <span>{text}</span>
                  {verdict && <span aria-hidden="true">{verdict === 'wrong' ? '✗' : '✓'}</span>}
                  {!locked && (
                    <button
                      type="button"
                      className={visual.wireRemove}
                      aria-label={t('exercise.wiringRemove', { wire: text })}
                      onClick={() => commit(wires.filter((candidate) => candidate !== wire))}
                    >
                      ✕
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {missing && <p className={visual.missing}>{t('exercise.wiringMissing')}</p>}
      </div>
    </div>
  );
}

interface PortButtonProps {
  id: string;
  label: string;
  style: CSSProperties;
  selected: boolean;
  connected: boolean;
  disabled: boolean;
  onClick: () => void;
}

function PortButton({ id, label, style, selected, connected, disabled, onClick }: PortButtonProps) {
  const draggable = useDraggable({ id, disabled });
  const droppable = useDroppable({ id, disabled });
  return (
    <button
      ref={(node) => {
        draggable.setNodeRef(node);
        droppable.setNodeRef(node);
      }}
      {...draggable.listeners}
      {...draggable.attributes}
      type="button"
      className={visual.port}
      style={style}
      aria-label={label}
      aria-pressed={selected}
      data-connected={connected || undefined}
      data-over={(droppable.isOver && !draggable.isDragging) || undefined}
      disabled={disabled}
      onClick={onClick}
    />
  );
}
