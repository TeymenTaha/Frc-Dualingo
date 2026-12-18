import type { LocalizedText } from '@frc/shared';
import { TextAreaField } from '../../../components/ui/TextAreaField.tsx';
import { TextField } from '../../../components/ui/TextField.tsx';
import styles from './LessonEditor.module.css';

interface LocalizedFieldsProps {
  label: string;
  value: LocalizedText;
  onChange: (value: LocalizedText) => void;
  multiline?: boolean;
  hint?: string;
}

/** The Turkish and English version of one text, side by side on wide screens. */
export function LocalizedFields({ label, value, onChange, multiline = false, hint }: LocalizedFieldsProps) {
  const Field = multiline ? TextAreaField : TextField;
  return (
    <div className={styles.pair}>
      <Field
        label={`${label} (TR)`}
        value={value.tr}
        hint={hint}
        onChange={(event) => onChange({ ...value, tr: event.target.value })}
      />
      <Field
        label={`${label} (EN)`}
        value={value.en}
        onChange={(event) => onChange({ ...value, en: event.target.value })}
      />
    </div>
  );
}
