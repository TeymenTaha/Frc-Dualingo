import { TextField } from '../../components/ui/TextField.tsx';
import { useTranslation } from '../../i18n/useTranslation.ts';

interface TeamNumberFieldProps {
  value: string;
  onChange: (value: string) => void;
  error?: string | undefined;
}

export function TeamNumberField({ value, onChange, error }: TeamNumberFieldProps) {
  const { t } = useTranslation();
  return (
    <TextField
      label={t('team.numberLabel')}
      hint={t('team.numberHint')}
      error={error}
      value={value}
      onChange={(event) => onChange(event.target.value.replace(/\D/g, '').slice(0, 5))}
      inputMode="numeric"
      autoComplete="off"
      name="teamNumber"
    />
  );
}
