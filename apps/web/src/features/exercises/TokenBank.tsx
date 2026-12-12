import styles from './TokenBank.module.css';

interface TokenBankProps {
  label: string;
  tokens: readonly string[];
  /** Indexes already placed in a slot (shown as used). */
  used: ReadonlySet<number>;
  disabled: boolean;
  mono?: boolean;
  onPick: (index: number) => void;
}

/** Tap-to-place word/token bank (keyboard accessible; no drag and drop needed). */
export function TokenBank({ label, tokens, used, disabled, mono = false, onPick }: TokenBankProps) {
  return (
    <div className={styles.bank} role="group" aria-label={label}>
      {tokens.map((token, index) => (
        <button
          key={index}
          type="button"
          className={`${styles.token} ${mono ? styles.mono : ''}`}
          disabled={disabled || used.has(index)}
          aria-hidden={used.has(index) || undefined}
          data-used={used.has(index) || undefined}
          onClick={() => onPick(index)}
        >
          {token}
        </button>
      ))}
    </div>
  );
}

interface SlotProps {
  label: string;
  value: string | null;
  active: boolean;
  verdict?: 'correct' | 'wrong' | undefined;
  disabled: boolean;
  mono?: boolean;
  emptyLabel: string;
  onClick: () => void;
}

/** A blank: tap to select it (empty) or to return its token to the bank (filled). */
export function Slot({ label, value, active, verdict, disabled, mono = false, emptyLabel, onClick }: SlotProps) {
  return (
    <button
      type="button"
      className={`${styles.slot} ${mono ? styles.mono : ''}`}
      aria-label={`${label}: ${value ?? emptyLabel}`}
      data-active={active || undefined}
      data-filled={value !== null || undefined}
      data-verdict={verdict}
      disabled={disabled}
      onClick={onClick}
    >
      {value ?? ' '}
      {verdict === 'wrong' && <span aria-hidden="true"> ✗</span>}
    </button>
  );
}
