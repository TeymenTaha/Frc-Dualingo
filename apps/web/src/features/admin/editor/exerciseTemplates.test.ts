import { exerciseSchema } from '@frc/shared';
import { describe, expect, it } from 'vitest';
import { EXERCISE_TYPES, exerciseTemplate } from './exerciseTemplates.ts';

describe('exercise templates', () => {
  it.each(EXERCISE_TYPES)('%s is a valid exercise', (type) => {
    const result = exerciseSchema.safeParse(exerciseTemplate(type, 'new-exercise'));
    expect(result.success ? [] : result.error.issues.map((issue) => issue.message)).toEqual([]);
  });

  it('covers every exercise type', () => {
    expect(EXERCISE_TYPES).toHaveLength(exerciseSchema.options.length);
  });
});
