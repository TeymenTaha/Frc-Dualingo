import { useCurrentUser } from '../auth/useCurrentUser.ts';
import { ProfileSummary } from './ProfileSummary.tsx';

export function ProfilePage() {
  const me = useCurrentUser();
  return (
    <ProfileSummary
      username={me.username}
      avatarUrl={me.avatarUrl}
      team={me.team}
      tracks={me.tracks}
      createdAt={me.createdAt}
      displayName={me.displayName}
      activeTrackSlug={me.activeTrackSlug}
    />
  );
}
