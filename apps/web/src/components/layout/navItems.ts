import type { MeDto } from '@frc/shared';
import type { ComponentType } from 'react';
import type { MessageKey } from '../../i18n/types.ts';
import {
  AdminIcon,
  BellIcon,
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
  /** Shows the unread notification count next to the item. */
  showsUnreadCount?: boolean;
  /** Listed only for admins; the server enforces the role on every admin request. */
  adminOnly?: boolean;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { to: '/', labelKey: 'nav.dashboard', Icon: DashboardIcon, mobilePlacement: 'bottom' },
  { to: '/learn', labelKey: 'nav.learn', Icon: LearnIcon, mobilePlacement: 'bottom' },
  {
    to: '/concepts',
    labelKey: 'nav.concepts',
    shortLabelKey: 'nav.conceptsShort',
    Icon: ConceptsIcon,
    mobilePlacement: 'bottom',
  },
  { to: '/leaderboard', labelKey: 'nav.leaderboard', Icon: LeaderboardIcon, mobilePlacement: 'bottom' },
  { to: '/friends', labelKey: 'nav.friends', Icon: FriendsIcon, mobilePlacement: 'header' },
  { to: '/profile', labelKey: 'nav.profile', Icon: ProfileIcon, mobilePlacement: 'bottom' },
  {
    to: '/notifications',
    labelKey: 'nav.notifications',
    Icon: BellIcon,
    mobilePlacement: 'header',
    showsUnreadCount: true,
  },
  { to: '/settings', labelKey: 'nav.settings', Icon: SettingsIcon, mobilePlacement: 'header' },
  { to: '/admin', labelKey: 'nav.admin', Icon: AdminIcon, mobilePlacement: 'header', adminOnly: true },
];

/** The navigation items this user may see. */
export function navItemsFor(user: Pick<MeDto, 'role'>): readonly NavItem[] {
  return NAV_ITEMS.filter((item) => !item.adminOnly || user.role === 'admin');
}
