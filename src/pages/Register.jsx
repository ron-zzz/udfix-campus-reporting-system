import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useLanguage, translateOption } from '../context/LanguageContext.jsx';
import AuthShell from '../components/AuthShell.jsx';
import { Field, Input, PasswordInput, FormAlert } from '../components/Field.jsx';
import { isValidEmail, MIN_PASSWORD_LENGTH } from '../lib/validation';
import { AFFILIATIONS, homePathFor } from '../lib/roles';

export default function Register() {
  const { register } = useAuth();
  const { addToast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', affiliation: 'student', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = t('nameRequired');
    if (!isValidEmail(form.email)) nextErrors.email = t('emailInvalid');
    if (form.password.length < MIN_PASSWORD_LENGTH) nextErrors.password = t('passwordTooShort', { min: MIN_PASSWORD_LENGTH });
    if (form.password !== form.confirm) nextErrors.confirm = t('passwordsDoNotMatch');
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setIsSubmitting(true);
    const result = await register(form.name.trim(), form.email.trim(), form.password, form.affiliation);
    setIsSubmitting(false);
    if (!result.ok) {
      setErrors({ form: result.error });
      return;
    }
    if (result.needsConfirmation) {
      addToast(t('accountCreatedConfirm'), 'success');
      navigate('/login');
    } else {
      addToast(t('accountCreatedWelcome'), 'success');
      navigate(homePathFor(result.user?.role));
    }
  };

  return (
    <AuthShell
      title={t('registerTitle')}
      subtitle={t('registerSubtitle')}
      footer={<>{t('haveAccount')} <Link to="/login" className="link">{t('login')}</Link></>}
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <FormAlert>{errors.form}</FormAlert>
        <Field label={t('fullName')} error={errors.name}>
          {(props) => (
            <Input
              {...props}
              icon={User}
              autoComplete="name"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              placeholder="Juan Dela Cruz"
            />
          )}
        </Field>
        {/* A label only: students, faculty and staff all get the same access. */}
        <fieldset>
          <legend className="field-label">{t('iAmA')}</legend>
          <div className="mt-1 grid grid-cols-3 gap-2">
            {AFFILIATIONS.map((affiliation) => (
              <label
                key={affiliation}
                className={`cursor-pointer rounded-xl border px-3 py-2 text-center text-sm transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-500 ${
                  form.affiliation === affiliation
                    ? 'border-brand-500 bg-brand-500/10 font-medium text-accent'
                    : 'border-border text-muted hover:bg-bg-soft hover:text-ink'
                }`}
              >
                <input
                  type="radio"
                  name="affiliation"
                  value={affiliation}
                  checked={form.affiliation === affiliation}
                  onChange={() => setForm({ ...form, affiliation })}
                  className="sr-only"
                />
                {translateOption(affiliation, t)}
              </label>
            ))}
          </div>
        </fieldset>
        <Field label={t('emailAddress')} error={errors.email}>
          {(props) => (
            <Input
              {...props}
              icon={Mail}
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              placeholder="name@example.com"
            />
          )}
        </Field>
        <Field label={t('password')} error={errors.password} hint={t('passwordHint', { min: MIN_PASSWORD_LENGTH })}>
          {(props) => (
            <PasswordInput
              {...props}
              icon={Lock}
              autoComplete="new-password"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
            />
          )}
        </Field>
        <Field label={t('confirmPassword')} error={errors.confirm}>
          {(props) => (
            <PasswordInput
              {...props}
              icon={Lock}
              autoComplete="new-password"
              value={form.confirm}
              onChange={(event) => setForm({ ...form, confirm: event.target.value })}
            />
          )}
        </Field>
        <button disabled={isSubmitting} type="submit" className="btn btn-primary w-full">
          {isSubmitting ? t('creatingAccount') : t('createAccount')} <ArrowRight size={16} aria-hidden="true" />
        </button>
      </form>
    </AuthShell>
  );
}
