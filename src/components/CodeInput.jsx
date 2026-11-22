import React from 'react';
import { KeyRound } from 'lucide-react';
import { Field, Input } from './Field.jsx';

// A 6-digit code field (authenticator app or emailed code). Keeps digits only.
export default function CodeInput({ label, value, onChange, error, hint }) {
  return (
    <Field label={label} error={error} hint={hint}>
      {(props) => (
        <Input
          {...props}
          icon={KeyRound}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={value}
          onChange={(event) => onChange(event.target.value.replace(/\D/g, '').slice(0, 6))}
          placeholder="123456"
          className="tracking-[0.3em]"
        />
      )}
    </Field>
  );
}
