import type { ComponentType } from 'react';
import type { MessageKey } from '../../i18n/types.ts';
import {
  ConceptsIcon,
  DashboardIcon,
  FriendsIcon,
  LeaderboardIcon,
  LearnIcon,
  ProfileIcon,
  SettingsIcon,
  type IconProps,
} from '../icons/NavIcons.tsx';

export interface NavItem {
  to: string;
  labelKey: MessageKey;
  /** Optional shorter label for the narrow mobile bottom bar. */
  shortLabelKey?: MessageKey;
  Icon: ComponentType<IconProps>;
  /** Where the item lives on small screens: the bottom bar has room for five items. */
  mobilePlacement: 'bottom' | 'header';
}

export const NAV_ITEMS: readonly NavItem[] = [
  { to: '/', labelKey: 'nav.dashboard', Icon: DashboardIcon, mobilePlacement: 'bottom' },
  { to: '/learn', labelKey: 'nav.learn', Icon: LearnIcon, mobilePlacement: 'bottom' },
  { to: '/concepts', labelKey: 'nav.concepts', shortLabelKey: 'nav.conceptsShort', Icon: ConceptsIcon, mobilePlacement: 'bottom' },
  { to: '/leaderboard', labelKey: 'nav.leaderboard', Icon: LeaderboardIcon, mobilePlacement: 'bottom' },
  { to: '/friends', labelKey: 'nav.friends', Icon: FriendsIcon, mobilePlacement: 'header' },
  { to: '/profile', labelKey: 'nav.profile', Icon: ProfileIcon, mobilePlacement: 'bottom' },
  { to: '/settings', labelKey: 'nav.settings', Icon: SettingsIcon, mobilePlacement: 'header' },
];
