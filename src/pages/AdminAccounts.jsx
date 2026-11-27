import React, { useEffect, useState } from 'react';
import { Check, Mail, Send, ShieldCheck, ShieldOff, User, UserPlus, Users } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Modal from '../components/Modal.jsx';
import { Field, Input, FormAlert } from '../components/Field.jsx';
import { TableSkeleton } from '../components/Skeleton.jsx';
import TimeAgo from '../components/TimeAgo.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useLanguage, translateOption } from '../context/LanguageContext.jsx';
import { AFFILIATIONS, accountLabel, isStaff } from '../lib/roles';
import { isDlsudEmail, isValidEmail } from '../lib/validation';

const EMPTY_FORM = { email: '', name: '', affiliation: 'student', admin: false };

function StatusBadge({ status }) {
  const { t } = useLanguage();
  const active = status === 'active';
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
      active ? 'bg-success/15 text-success' : 'bg-signal/10 text-warning'
    }`}
    >
      {active ? t('accountActive') : t('accountInvited')}
    </span>
  );
}

function AuthenticatorIcon() {
  const { t } = useLanguage();
  return (
    <span title={t('usesAuthenticator')} className="ml-1.5 inline-flex align-middle text-success">
      <ShieldCheck size={14} aria-hidden="true" /><span className="sr-only">{t('usesAuthenticator')}</span>
    </span>
  );
}

// One group of accounts (FMO admins, or students/faculty/staff) in its own card. The
// Label column (Student, Faculty, Staff) only applies to the non-admin group.
function AccountsTable({ id, title, icon: Icon, accounts, emptyTitle, showLabel, resendingEmail, onResend, onRemoveAuthenticator }) {
  const { t } = useLanguage();
  return (
    <section className="card" aria-labelledby={id}>
      <h2 id={id} className="flex items-center gap-2 border-b border-border px-4 py-3 font-semibold">
        <Icon size={16} className="text-accent" aria-hidden="true" /> {title}
        <span className="text-sm font-normal text-muted">· {accounts.length}</span>
      </h2>
      {accounts.length === 0 ? (
        <EmptyState icon={Icon} title={emptyTitle} compact />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">{title}</caption>
            <thead>
              <tr className="border-b border-border text-left text-muted">
                <th scope="col" className="p-4 font-medium">{t('account')}</th>
                {showLabel && <th scope="col" className="p-4 font-medium">{t('accountLabel')}</th>}
                <th scope="col" className="p-4 font-medium">{t('status')}</th>
                <th scope="col" className="hidden p-4 font-medium md:table-cell">{t('lastSignIn')}</th>
                <th scope="col" className="p-4 text-right font-medium"><span className="sr-only">{t('actions')}</span></th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((account) => (
                <tr key={account.id} className="border-b border-border last:border-0">
                  <td className="p-4">
                    <span className="block font-medium text-ink">
                      {account.name || '—'}
                      {!showLabel && account.hasAuthenticator && <AuthenticatorIcon />}
                    </span>
                    <span className="block break-all text-xs text-muted">{account.email}</span>
                  </td>
                  {showLabel && (
                    <td className="whitespace-nowrap p-4">
                      {translateOption(accountLabel(account), t)}
                      {account.hasAuthenticator && <AuthenticatorIcon />}
                    </td>
                  )}
                  <td className="p-4"><StatusBadge status={account.status} /></td>
                  <td className="hidden whitespace-nowrap p-4 text-muted md:table-cell">
                    {account.lastSignInAt ? <TimeAgo value={account.lastSignInAt} /> : t('never')}
                  </td>
                  <td className="space-x-2 whitespace-nowrap p-4 text-right">
                    {account.hasAuthenticator && (
                      <button type="button" onClick={() => onRemoveAuthenticator(account)} className="btn btn-sm btn-ghost text-danger whitespace-nowrap">
                        <ShieldOff size={14} aria-hidden="true" /> {t('removeAuthenticatorButton')}
                      </button>
                    )}
                    {account.status === 'invited' && (
                      <button type="button" onClick={() => onResend(account.email)} disabled={resendingEmail === account.email}
                        className="btn btn-sm btn-secondary whitespace-nowrap">
                        {resendingEmail === account.email ? t('sendingInvite') : t('resendInvite')}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

// Admin page: invite DLSU-D accounts (Supabase emails them a link to set their own
// password) and see every account, including whether it exists and has been accepted.
// Talks to server/accounts.js, which uses the service role key.
export default function AdminAccounts() {
  const { apiFetch } = useAuth();
  const { addToast } = useToast();
  const { t } = useLanguage();
  const [accounts, setAccounts] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [isInviting, setIsInviting] = useState(false);
  const [resendingEmail, setResendingEmail] = useState(null);
  // The account whose authenticator app is about to be removed (lost phone).
  const [removing, setRemoving] = useState(null);
  const [removeError, setRemoveError] = useState('');
  const [isRemoving, setIsRemoving] = useState(false);

  const loadAccounts = async () => {
    const result = await apiFetch('/api/admin/accounts');
    if (result.ok) {
      setAccounts(result.accounts);
      setLoadError('');
    } else {
      setLoadError(result.error);
      setAccounts((current) => current || []);
    }
  };

  useEffect(() => {
    void loadAccounts();
    // Loads once; apiFetch is stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const invite = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    // FMO admins may use any address; everyone else needs a DLSU-D one (the server and database check too).
    if (form.admin ? !isValidEmail(form.email) : !isDlsudEmail(form.email)) {
      nextErrors.email = t(form.admin ? 'enterValidEmail' : 'dlsudEmailOnly');
    }
    if (!form.name.trim()) nextErrors.name = t('nameRequired');
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setIsInviting(true);
    const result = await apiFetch('/api/admin/accounts', {
      method: 'POST',
      body: JSON.stringify({ ...form, email: form.email.trim(), name: form.name.trim() }),
    });
    setIsInviting(false);
    if (!result.ok) {
      setErrors({ form: result.error });
      return;
    }
    addToast(t('inviteSent', { email: form.email.trim().toLowerCase() }), 'success');
    setForm(EMPTY_FORM);
    void loadAccounts();
  };

  const resend = async (email) => {
    setResendingEmail(email);
    const result = await apiFetch('/api/admin/accounts/resend', { method: 'POST', body: JSON.stringify({ email }) });
    setResendingEmail(null);
    addToast(result.ok ? t('inviteSent', { email }) : result.error, result.ok ? 'success' : 'error');
  };

  const openRemove = (account) => {
    setRemoveError('');
    setRemoving(account);
  };

  const removeAuthenticator = async () => {
    if (!removing || isRemoving) return;
    setIsRemoving(true);
    setRemoveError('');
    const result = await apiFetch('/api/admin/accounts/remove-authenticator', {
      method: 'POST',
      body: JSON.stringify({ userId: removing.id }),
    });
    setIsRemoving(false);
    if (!result.ok) {
      setRemoveError(result.error);
      return;
    }
    addToast(t('authenticatorRemovedFor', { email: removing.email }), 'success');
    setRemoving(null);
    void loadAccounts();
  };

  const admins = (accounts || []).filter((account) => isStaff(account.role));
  const members = (accounts || []).filter((account) => !isStaff(account.role));
  const tableActions = { resendingEmail, onResend: resend, onRemoveAuthenticator: openRemove };

  return (
    <div>
      <PageHeader title={t('accounts')} subtitle={t('accountsSubtitle')} />

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="card h-fit p-5" aria-labelledby="invite-heading">
          <h2 id="invite-heading" className="mb-1 flex items-center gap-2 font-semibold">
            <UserPlus size={16} className="text-accent" aria-hidden="true" /> {t('inviteAccount')}
          </h2>
          <p className="mb-4 text-sm text-muted">{t('inviteAccountHint')}</p>
          <form onSubmit={invite} noValidate className="space-y-4">
            <FormAlert>{errors.form}</FormAlert>
            <Field label={t('emailAddress')} error={errors.email} hint={t('inviteEmailHint')}>
              {(props) => (
                <Input {...props} icon={Mail} type="email" autoComplete="off" value={form.email}
                  onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="abc1234@dlsud.edu.ph" />
              )}
            </Field>
            <Field label={t('fullName')} error={errors.name}>
              {(props) => (
                <Input {...props} icon={User} autoComplete="off" value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Juan Dela Cruz" />
              )}
            </Field>
            {/* An FMO admin isn't a student, faculty or staff reporter, so the label doesn't apply. */}
            <fieldset disabled={form.admin} className={form.admin ? 'opacity-50' : ''}>
              <legend className="field-label">{t('accountLabel')}</legend>
              <div className="mt-1 grid grid-cols-3 gap-2">
                {AFFILIATIONS.map((option) => (
                  <label
                    key={option}
                    className={`rounded-xl border px-3 py-2 text-center text-sm transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-500 ${
                      form.admin
                        ? 'cursor-not-allowed border-border text-muted'
                        : form.affiliation === option
                          ? 'cursor-pointer border-brand-500 bg-brand-500/10 font-medium text-accent'
                          : 'cursor-pointer border-border text-muted hover:bg-bg-soft hover:text-ink'
                    }`}
                  >
                    <input type="radio" name="affiliation" value={option} checked={form.affiliation === option}
                      onChange={() => setForm({ ...form, affiliation: option })} className="sr-only" />
                    {!form.admin && form.affiliation === option && <Check size={14} className="mr-1 inline" aria-hidden="true" />}
                    {translateOption(option, t)}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="flex cursor-pointer items-start gap-2 text-sm">
              <input type="checkbox" checked={form.admin} onChange={(event) => setForm({ ...form, admin: event.target.checked })}
                className="mt-0.5 h-4 w-4 rounded border-border accent-brand-600" />
              <span>
                <span className="font-medium">{t('makeAdmin')}</span>
                <span className="block text-xs text-muted">{t('makeAdminHint')}</span>
              </span>
            </label>
            <button type="submit" disabled={isInviting} className="btn btn-primary w-full">
              <Send size={16} aria-hidden="true" /> {isInviting ? t('sendingInvite') : t('sendInvite')}
            </button>
          </form>
        </section>

        <div className="space-y-6 xl:col-span-2">
          {loadError && <FormAlert>{loadError}</FormAlert>}
          {accounts === null ? (
            <TableSkeleton rows={4} label={t('loading')} />
          ) : (
            <>
              <AccountsTable
                id="member-accounts-heading"
                title={t('memberAccounts')}
                icon={Users}
                accounts={members}
                emptyTitle={t('noMemberAccounts')}
                showLabel
                {...tableActions}
              />
              <AccountsTable
                id="admin-accounts-heading"
                title={t('adminAccounts')}
                icon={ShieldCheck}
                accounts={admins}
                emptyTitle={t('noAdminAccounts')}
                showLabel={false}
                {...tableActions}
              />
            </>
          )}
        </div>
      </div>

      <Modal
        open={Boolean(removing)}
        onClose={() => { if (!isRemoving) setRemoving(null); }}
        title={t('removeAuthenticatorFor', { name: removing?.name || removing?.email || '' })}
        footer={(
          <>
            <button type="button" onClick={() => setRemoving(null)} disabled={isRemoving} className="btn btn-secondary">{t('cancel')}</button>
            <button type="button" onClick={removeAuthenticator} disabled={isRemoving} className="btn btn-danger">
              <ShieldOff size={16} aria-hidden="true" /> {isRemoving ? t('removing') : t('removeAuthenticatorButton')}
            </button>
          </>
        )}
      >
        <div className="space-y-4">
          <p className="text-sm text-muted">{t('removeAuthenticatorConfirm', { name: removing?.name || removing?.email || '' })}</p>
          <FormAlert>{removeError}</FormAlert>
        </div>
      </Modal>
    </div>
  );
}
