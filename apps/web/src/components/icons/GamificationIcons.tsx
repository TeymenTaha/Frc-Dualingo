import type { SVGProps } from 'react';

type IconProps = Omit<SVGProps<SVGSVGElement>, 'children'>;

const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: false,
} as const;

export function FlameIcon(props: IconProps) {
  return (
    <svg width="24" height="24" {...base} {...props}>
      <path d="M12 21c-3.9 0-7-2.8-7-6.6 0-3.3 2.2-5.4 3.6-7.4.4 1.8 1.4 3 2.6 3.6C11 7.2 12.4 4.6 14.6 3c-.2 3.2 4.4 5.6 4.4 11.4 0 3.8-3.1 6.6-7 6.6Z" />
    </svg>
  );
}

export function TargetIcon(props: IconProps) {
  return (
    <svg width="24" height="24" {...base} {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r="0.8" fill="currentColor" />
    </svg>
  );
}

export function BoltIcon(props: IconProps) {
  return (
    <svg width="24" height="24" {...base} {...props}>
      <path d="M13 2.5 4.5 13.5H11l-1 8 8.5-11H12l1-8Z" />
    </svg>
  );
}

export function BookIcon(props: IconProps) {
  return (
    <svg width="24" height="24" {...base} {...props}>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5v-15Z" />
      <path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" />
    </svg>
  );
}

export function BulbIcon(props: IconProps) {
  return (
    <svg width="24" height="24" {...base} {...props}>
      <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3Z" />
    </svg>
  );
}

export function TrophyIcon(props: IconProps) {
  return (
    <svg width="24" height="24" {...base} {...props}>
      <path d="M8 4h8v5a4 4 0 0 1-8 0V4ZM8 6H4.5a3 3 0 0 0 3.6 4M16 6h3.5a3 3 0 0 1-3.6 4M12 13v4M8.5 21h7M9.5 17h5l.5 4h-6l.5-4Z" />
    </svg>
  );
}
