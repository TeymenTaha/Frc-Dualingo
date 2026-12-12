import { adminUpdateTeamInputSchema, type AdminRegionDto, type AdminTeamDto } from '@frc/shared';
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
import { useDebouncedValue } from '../../lib/useDebouncedValue.ts';
import { useFormErrors } from '../auth/useFormErrors.ts';
import { useAdminRegions, useAdminTeams, useUpdateTeam } from './adminApi.ts';
import styles from './admin.module.css';
import { Pager } from './Pager.tsx';

/** Teams (created when users enter a team number): name and region. */
export function TeamsSection() {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const debounced = useDebouncedValue(query.trim(), 300);
  const teams = useAdminTeams(debounced, page);
  const regions = useAdminRegions();
  const [editing, setEditing] = useState<string | null>(null);

  return (
    <Section title={t('admin.teams.teamsTitle')}>
      <form role="search" onSubmit={(event) => event.preventDefault()}>
        <TextField
          label={t('admin.teams.searchLabel')}
          hint={t('admin.teams.searchHint')}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(1);
          }}
          autoComplete="off"
        />
      </form>
      <div aria-live="polite" aria-busy={teams.isFetching}>
        {teams.isPending && <Spinner label={t('common.loading')} />}
        {teams.isError && <LoadError error={teams.error} onRetry={() => void teams.refetch()} />}
        {teams.data &&
          (teams.data.teams.length === 0 ? (
            <p className={styles.muted}>{t('admin.teams.noTeams')}</p>
          ) : (
            <ul className={styles.list}>
              {teams.data.teams.map((team) =>
                editing === team.id ? (
                  <li key={team.id} className={styles.row}>
                    <TeamForm team={team} regions={regions.data?.regions ?? []} onDone={() => setEditing(null)} />
                  </li>
                ) : (
                  <TeamRow key={team.id} team={team} onEdit={() => setEditing(team.id)} />
                ),
              )}
            </ul>
          ))}
      </div>
      {teams.data && <Pager page={page} total={teams.data.total} pageSize={teams.data.pageSize} onChange={setPage} />}
    </Section>
  );
}

function TeamRow({ team, onEdit }: { team: AdminTeamDto; onEdit: () => void }) {
  const { t } = useTranslation();
  return (
    <li className={styles.row}>
      <div className={styles.rowMain}>
        <span className={styles.rowTitle}>
          {t('team.display', { number: team.frcNumber })}
          {team.name && ` · ${team.name}`}
        </span>
        <span className={styles.rowMeta}>
          {team.region ? `${team.region.code} · ${team.region.name}` : t('admin.teams.noRegion')} ·{' '}
          {t('admin.teams.members', { count: team.members })}
        </span>
      </div>
      <Button variant="ghost" onClick={onEdit} aria-label={t('admin.teams.editTeam', { number: team.frcNumber })}>
        {t('admin.teams.edit')}
      </Button>
    </li>
  );
}

function TeamForm({
  team,
  regions,
  onDone,
}: {
  team: AdminTeamDto;
  regions: readonly AdminRegionDto[];
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const { fieldMessage, errorMessage } = useErrorMessage();
  const update = useUpdateTeam();
  const { fieldErrors, setFieldErrors, formError, clearFieldErrors, clearFieldError, applyApiError } = useFormErrors();
  const [name, setName] = useState(team.name ?? '');
  const [regionId, setRegionId] = useState(team.region?.id ?? '');

  function submit(event: FormEvent) {
    event.preventDefault();
    const { errors } = validateForm(adminUpdateTeamInputSchema, { name, regionId: regionId || null });
    if (errors) return setFieldErrors(errors);
    clearFieldErrors();
    update.mutate(
      // The raw name is sent; the server trims it and stores an empty name as none.
      { id: team.id, input: { name, regionId: regionId || null } },
      { onSuccess: onDone, onError: (error) => applyApiError(error, ['name', 'regionId']) },
    );
  }

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <p className={styles.rowTitle}>{t('team.display', { number: team.frcNumber })}</p>
      <div className={styles.formRow}>
        <TextField
          label={t('admin.teams.name')}
          hint={t('admin.teams.nameHint')}
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            clearFieldError('name');
          }}
          error={fieldMessage(fieldErrors['name'])}
          autoComplete="off"
          autoFocus
        />
        <SelectField
          label={t('admin.teams.region')}
          value={regionId}
          onChange={(event) => {
            setRegionId(event.target.value);
            clearFieldError('regionId');
          }}
          error={fieldMessage(fieldErrors['regionId'])}
        >
          <option value="">{t('admin.teams.noRegion')}</option>
          {regions.map((region) => (
            <option key={region.id} value={region.id}>
              {region.code} · {region.name}
            </option>
          ))}
        </SelectField>
      </div>
      {formError !== null && <Alert tone="error">{errorMessage(formError)}</Alert>}
      <div className={styles.actions}>
        <Button type="submit" loading={update.isPending}>
          {t('common.save')}
        </Button>
        <Button variant="ghost" onClick={onDone}>
          {t('common.cancel')}
        </Button>
      </div>
    </form>
  );
}
