import { FIRST_TRY_CORRECT_BOX, dueAtForBox, nextReview } from '@frc/shared';
import type { Prisma } from '../../generated/prisma/client.ts';

/**
 * After a completed lesson run: exercises missed on the first try go to box 0 (due at once,
 * even if they were scheduled before); exercises answered right start in their first box unless
 * they already have a schedule, so replaying a lesson never resets progress made in practice.
 */
export async function scheduleLessonReviews(
  tx: Prisma.TransactionClient,
  userId: string,
  firstAnswers: ReadonlyMap<string, boolean>,
  now: Date,
): Promise<void> {
  const correct = [...firstAnswers].filter(([, right]) => right).map(([exerciseId]) => exerciseId);
  const missed = [...firstAnswers].filter(([, right]) => !right).map(([exerciseId]) => exerciseId);

  if (correct.length > 0) {
    await tx.exerciseReview.createMany({
      data: correct.map((exerciseId) => ({
        userId,
        exerciseId,
        box: FIRST_TRY_CORRECT_BOX,
        dueAt: dueAtForBox(FIRST_TRY_CORRECT_BOX, now),
        lastReviewedAt: now,
      })),
      skipDuplicates: true,
    });
  }
  for (const exerciseId of missed) {
    await tx.exerciseReview.upsert({
      where: { userId_exerciseId: { userId, exerciseId } },
      create: { userId, exerciseId, box: 0, dueAt: now, lapses: 1, lastReviewedAt: now },
      update: { box: 0, dueAt: now, lapses: { increment: 1 }, lastReviewedAt: now },
    });
  }
}

/** A first answer in a practice session moves the exercise one box up, or back to box 0. */
export async function recordPracticeReview(
  tx: Prisma.TransactionClient,
  userId: string,
  exerciseId: string,
  correct: boolean,
  now: Date,
): Promise<void> {
  const current = await tx.exerciseReview.findUnique({ where: { userId_exerciseId: { userId, exerciseId } } });
  const next = nextReview(current?.box ?? 0, correct, now);
  await tx.exerciseReview.upsert({
    where: { userId_exerciseId: { userId, exerciseId } },
    create: { userId, exerciseId, ...next, lapses: correct ? 0 : 1, lastReviewedAt: now },
    update: { ...next, lastReviewedAt: now, ...(correct ? {} : { lapses: { increment: 1 } }) },
  });
}
