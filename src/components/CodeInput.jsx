import React, { useRef } from 'react';
import { Field } from './Field.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

const LENGTH = 6;

// A 6-digit code (authenticator app or emailed code) typed into six boxes. `value` is a
// plain digit string; typing moves forward, Backspace moves back, and pasting or the
// phone's one-time-code autofill spreads the digits across the boxes.
export default function CodeInput({ label, value, onChange, error, hint, autoFocus = false }) {
  const { t } = useLanguage();
  const boxes = useRef([]);
  // The newest value, including a change not rendered yet: typing moves focus to the next
  // box straight away, and that box must see the new digit, not the value from before it.
  const latest = useRef(value);
  latest.current = value;
  const digits = Array.from({ length: LENGTH }, (_, index) => value[index] || '');

  const change = (next) => {
    latest.current = next;
    onChange(next);
  };

  const focusBox = (index) => {
    const box = boxes.current[Math.max(0, Math.min(LENGTH - 1, index))];
    box?.focus();
    box?.select();
  };

  // Writes `typed` starting at box `index`, overwriting what was there.
  const fill = (index, typed) => {
    const incoming = typed.replace(/\D/g, '');
    if (!incoming) return;
    const current = latest.current;
    change((current.slice(0, index) + incoming + current.slice(index + incoming.length)).slice(0, LENGTH));
    focusBox(Math.min(index + incoming.length, LENGTH - 1));
  };

  const removeAt = (index) => {
    const current = latest.current;
    change(current.slice(0, index) + current.slice(index + 1));
  };

  const handleKeyDown = (index, event) => {
    if (event.key === 'Backspace') {
      event.preventDefault();
      if (latest.current[index]) removeAt(index);
      else if (index > 0) {
        removeAt(index - 1);
        focusBox(index - 1);
      }
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      focusBox(index - 1);
    } else if (event.key === 'ArrowRight' && latest.current[index]) {
      event.preventDefault();
      focusBox(index + 1);
    }
  };

  // Digits stay contiguous, so a click past the end lands on the first empty box.
  const handleFocus = (index, event) => {
    if (index > latest.current.length) focusBox(latest.current.length);
    else event.target.select();
  };

  return (
    <Field label={label} error={error} hint={hint}>
      {({ id, ...props }) => (
        <div className="grid grid-cols-6 gap-2">
          {digits.map((digit, index) => (
            <input
              key={index}
              ref={(element) => { boxes.current[index] = element; }}
              {...props}
              id={index === 0 ? id : undefined}
              aria-label={index === 0 ? undefined : t('codeDigit', { n: index + 1 })}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete={index === 0 ? 'one-time-code' : 'off'}
              autoFocus={autoFocus && index === 0}
              value={digit}
              onChange={(event) => (event.target.value ? fill(index, event.target.value) : removeAt(index))}
              onPaste={(event) => {
                event.preventDefault();
                fill(index, event.clipboardData.getData('text'));
              }}
              onKeyDown={(event) => handleKeyDown(index, event)}
              onFocus={(event) => handleFocus(index, event)}
              className="input h-12 px-0 text-center text-lg font-semibold"
            />
          ))}
        </div>
      )}
    </Field>
  );
}
