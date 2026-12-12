import type { Db } from '../../lib/db.ts';

/**
 * The four learning tracks. Temporary source of truth until the content importer
 * (Phase 2) manages tracks from `content/`.
 */
export const TRACK_SEED = [
  {
    slug: 'software',
    sortOrder: 1,
    name: { en: 'Software', tr: 'Yazılım' },
    description: {
      en: 'Java, WPILib and command-based robot programming.',
      tr: 'Java, WPILib ve command-based robot programlama.',
    },
  },
  {
    slug: 'mechanical',
    sortOrder: 2,
    name: { en: 'Mechanical', tr: 'Mekanik' },
    description: {
      en: 'Mechanisms, gearboxes, drivetrains and design.',
      tr: 'Mekanizmalar, dişli kutuları, sürüş sistemleri ve tasarım.',
    },
  },
  {
    slug: 'electronics',
    sortOrder: 3,
    name: { en: 'Electronics', tr: 'Elektronik' },
    description: {
      en: 'Power distribution, CAN, motor controllers and sensors.',
      tr: 'Güç dağıtımı, CAN, motor sürücüler ve sensörler.',
    },
  },
  {
    slug: 'pr',
    sortOrder: 4,
    name: { en: 'PR', tr: 'PR' },
    description: {
      en: 'Outreach, sponsorship, branding and social media.',
      tr: 'Outreach, sponsorluk, marka ve sosyal medya.',
    },
  },
] as const;

export async function seedTracks(db: Db): Promise<void> {
  for (const { slug, ...data } of TRACK_SEED) {
    await db.track.upsert({ where: { slug }, create: { slug, ...data }, update: data });
  }
}
