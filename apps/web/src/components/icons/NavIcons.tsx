import type { ReactNode, SVGProps } from 'react';

export type IconProps = Omit<SVGProps<SVGSVGElement>, 'children'>;

function createIcon(paths: ReactNode) {
  return function Icon(props: IconProps) {
    return (
      <svg
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
        {...props}
      >
        {paths}
      </svg>
    );
  };
}

export const DashboardIcon = createIcon(
  <>
    <rect x="3.5" y="3.5" width="7" height="8" rx="1" />
    <rect x="13.5" y="3.5" width="7" height="5" rx="1" />
    <rect x="3.5" y="14.5" width="7" height="6" rx="1" />
    <rect x="13.5" y="11.5" width="7" height="9" rx="1" />
  </>,
);

export const LearnIcon = createIcon(
  <>
    <circle cx="6" cy="18" r="2.5" />
    <circle cx="18" cy="12" r="2.5" />
    <circle cx="8" cy="5" r="2.5" />
    <path d="M8.2 16.8 15.8 13.2M15.6 10.9 10.3 6.2" />
  </>,
);

export const ConceptsIcon = createIcon(
  <>
    <path d="M5 4.5h10.5a2 2 0 0 1 2 2V20H7a2 2 0 0 1-2-2z" />
    <path d="M5 18a2 2 0 0 1 2-2h10.5M9 8.5h5M9 11.5h3" />
  </>,
);

export const LeaderboardIcon = createIcon(
  <>
    <path d="M9 20.5V9.5h6v11M3.5 20.5v-6H9M15 20.5V13h5.5v7.5M2.5 20.5h19" />
  </>,
);

export const FriendsIcon = createIcon(
  <>
    <circle cx="9" cy="8.5" r="3.5" />
    <path d="M2.5 20c.6-3.4 3.2-5.5 6.5-5.5s5.9 2.1 6.5 5.5" />
    <path d="M15.5 5.3a3.5 3.5 0 0 1 0 6.4M18 14.8c1.9.8 3.1 2.6 3.5 5.2" />
  </>,
);

export const ProfileIcon = createIcon(
  <>
    <circle cx="12" cy="8.5" r="4" />
    <path d="M4.5 20.5c.8-3.8 3.7-6 7.5-6s6.7 2.2 7.5 6" />
  </>,
);

export const SettingsIcon = createIcon(
  <>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" />
  </>,
);

export const BellIcon = createIcon(
  <>
    <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15l1.5-2Z" />
    <path d="M10 20.5a2 2 0 0 0 4 0" />
  </>,
);

export const AdminIcon = createIcon(
  <>
    <path d="M12 3l7.5 3v5.5c0 4.4-3.1 8.2-7.5 9.5-4.4-1.3-7.5-5.1-7.5-9.5V6z" />
    <path d="M9 12l2 2 4-4" />
  </>,
);
