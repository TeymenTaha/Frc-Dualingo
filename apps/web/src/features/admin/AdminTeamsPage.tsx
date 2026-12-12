import { RegionsSection } from './RegionsSection.tsx';
import { TeamsSection } from './TeamsSection.tsx';

/** Teams and regions: /admin/teams */
export function AdminTeamsPage() {
  return (
    <>
      <TeamsSection />
      <RegionsSection />
    </>
  );
}
