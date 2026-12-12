import { DAILY_GOAL_OPTIONS, type DailyGoalXp } from '@frc/shared';
import { ChoiceCard } from '../../components/ui/ChoiceCard.tsx';
import { ChoiceGroup } from '../../components/ui/ChoiceGroup.tsx';
import { useTranslation } from '../../i18n/useTranslation.ts';

interface DailyGoalPickerProps {
  value: DailyGoalXp;
  onChange: (value: DailyGoalXp) => void;
  hideLegend?: boolean;
}

export function DailyGoalPicker({ value, onChange, hideLegend }: DailyGoalPickerProps) {
  const { t } = useTranslation();
  return (
    <ChoiceGroup legend={t('dailyGoal.label')} hideLegend={hideLegend ?? false}>
      {DAILY_GOAL_OPTIONS.map((xp) => (
        <ChoiceCard
          key={xp}
          type="radio"
          name="dailyGoal"
          value={String(xp)}
          checked={value === xp}
          onChange={() => onChange(xp)}
          title={t(`dailyGoal.level${xp}`)}
          description={t('dailyGoal.xpPerDay', { xp })}
        />
      ))}
    </ChoiceGroup>
  );
}
