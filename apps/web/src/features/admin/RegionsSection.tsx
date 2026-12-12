import { regionInputSchema, type AdminRegionDto } from '@frc/shared';
import { useState, type FormEvent } from 'react';
import { Alert } from '../../components/ui/Alert.tsx';
import { Button } from '../../components/ui/Button.tsx';
import { LoadError } from '../../components/ui/LoadError.tsx';
import { Section } from '../../components/ui/Section.tsx';
import { SelectField } from '../../components/ui/SelectField.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { TextField } from '../../components/ui/TextField.tsx';
import { useErrorMessage } from '../../i18n/useErrorMessage.ts';
import { useTranslation } from '../../i18n/useTranslation.ts';
import { validateForm } from '../../lib/formValidation.ts';
import { useFormErrors } from '../auth/useFormErrors.ts';
import { useAdminRegions, useDeleteRegion, useSaveRegion } from './adminApi.ts';
import styles from './admin.module.css';

const FIELDS = ['code', 'name', 'parentId'] as const;

/** Regions (country > region) that teams can belong to. */
export function RegionsSection() {
  const { t } = useTranslation();
  const regions = useAdminRegions();
  const [editing, setEditing] = useState<AdminRegionDto | 'new' | null>(null);

  return (
    <Section title={t('admin.teams.regionsTitle')}>
      <p className={styles.muted}>{t('admin.teams.regionsHint')}</p>
      {regions.isPending && <Spinner label={t('common.loading')} />}
      {regions.isError && <LoadError error={regions.error} onRetry={() => void regions.refetch()} />}
      {regions.data && (
        <>
          {regions.data.regions.length === 0 ? (
            <p className={styles.muted}>{t('admin.teams.noRegions')}</p>
          ) : (
            <ul className={styles.list}>
              {regions.data.regions.map((region) =>
                editing !== 'new' && editing?.id === region.id ? (
                  <li key={region.id} className={styles.row}>
                    <RegionForm region={region} regions={regions.data.regions} onDone={() => setEditing(null)} />
                  </li>
                ) : (
                  <RegionRow key={region.id} region={region} onEdit={() => setEditing(region)} />
                ),
              )}
            </ul>
          )}
          {editing === 'new' ? (
            <RegionForm region={null} regions={regions.data.regions} onDone={() => setEditing(null)} />
          ) : (
            <div>
              <Button variant="secondary" onClick={() => setEditing('new')}>
                {t('admin.teams.addRegion')}
              </Button>
            </div>
          )}
        </>
      )}
    </Section>
  );
}

function RegionRow({ region, onEdit }: { region: AdminRegionDto; onEdit: () => void }) {
  const { t } = useTranslation();
  const { errorMessage } = useErrorMessage();
  const remove = useDeleteRegion();
  const [confirming, setConfirming] = useState(false);
  const inUse = region.teams > 0 || region.children > 0;
  return (
    <li className={styles.row}>
      <div className={styles.rowMain}>
        <span className={styles.rowTitle}>
          {region.code} · {region.name}
        </span>
        <span className={styles.rowMeta}>
          {region.parent && `${t('admin.teams.inRegion', { region: region.parent.code })} · `}
          {t('admin.teams.regionUsage', { teams: region.teams, children: region.children })}
        </span>
        {remove.isError && <Alert tone="error">{errorMessage(remove.error)}</Alert>}
      </div>
      <div className={styles.actions}>
        {confirming ? (
          <>
            <Button variant="danger" loading={remove.isPending} autoFocus onClick={() => remove.mutate(region.id)}>
              {t('admin.teams.confirmDelete', { code: region.code })}
            </Button>
            <Button variant="ghost" onClick={() => setConfirming(false)}>
              {t('common.cancel')}
            </Button>
          </>
        ) : (
          <>
            <Button variant="ghost" onClick={onEdit} aria-label={t('admin.teams.editRegion', { code: region.code })}>
              {t('admin.teams.edit')}
            </Button>
            {/* Deleting needs an unused region; the reason is in the usage line above. */}
            {!inUse && (
              <Button
                variant="ghost"
                onClick={() => setConfirming(true)}
                aria-label={t('admin.teams.deleteRegion', { code: region.code })}
              >
                {t('admin.teams.delete')}
              </Button>
            )}
          </>
        )}
      </div>
    </li>
  );
}

function RegionForm({
  region,
  regions,
  onDone,
}: {
  region: AdminRegionDto | null;
  regions: readonly AdminRegionDto[];
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const { fieldMessage, errorMessage } = useErrorMessage();
  const save = useSaveRegion();
  const { fieldErrors, setFieldErrors, formError, clearFieldErrors, clearFieldError, applyApiError } = useFormErrors();
  const [code, setCode] = useState(region?.code ?? '');
  const [name, setName] = useState(region?.name ?? '');
  const [parentId, setParentId] = useState(region?.parent?.id ?? '');

  function submit(event: FormEvent) {
    event.preventDefault();
    const { data, errors } = validateForm(regionInputSchema, { code, name, parentId: parentId || null });
    if (errors) return setFieldErrors(errors);
    clearFieldErrors();
    save.mutate(
      { id: region?.id ?? null, input: data },
      { onSuccess: onDone, onError: (error) => applyApiError(error, [...FIELDS]) },
    );
  }

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <div className={styles.formRow}>
        <TextField
          label={t('admin.teams.code')}
          hint={t('admin.teams.codeHint')}
          value={code}
          onChange={(event) => {
            setCode(event.target.value);
            clearFieldError('code');
          }}
          error={fieldMessage(fieldErrors['code'])}
          autoComplete="off"
          autoFocus
        />
        <TextField
          label={t('admin.teams.regionName')}
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            clearFieldError('name');
          }}
          error={fieldMessage(fieldErrors['name'])}
          autoComplete="off"
        />
        <SelectField
          label={t('admin.teams.parent')}
          value={parentId}
          onChange={(event) => {
            setParentId(event.target.value);
            clearFieldError('parentId');
          }}
          error={fieldMessage(fieldErrors['parentId'])}
        >
          <option value="">{t('admin.teams.noParent')}</option>
          {regions
            .filter((option) => option.id !== region?.id)
            .map((option) => (
              <option key={option.id} value={option.id}>
                {option.code} · {option.name}
              </option>
            ))}
        </SelectField>
      </div>
      {formError !== null && <Alert tone="error">{errorMessage(formError)}</Alert>}
      <div className={styles.actions}>
        <Button type="submit" loading={save.isPending}>
          {region ? t('common.save') : t('admin.teams.addRegion')}
        </Button>
        <Button variant="ghost" onClick={onDone}>
          {t('common.cancel')}
        </Button>
      </div>
    </form>
  );
}
