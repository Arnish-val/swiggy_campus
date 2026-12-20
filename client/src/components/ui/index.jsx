/**
 * components/ui/index.jsx
 * Small shared design-system components for Campus Connect. They reuse the
 * existing .btn / .card classes from index.css so old and new screens match.
 * Pages should use these instead of hand-rolling buttons, chips, fields and states.
 */

import React, { createContext, useCallback, useContext, useId, useState } from 'react';
import { stageInfo } from '../../lib/status';

const BUTTON_VARIANTS = {
  primary: 'btn-primary',
  secondary: 'btn-outline',
  ghost: 'btn-ghost',
  danger: 'btn-red',
};

export function Button({ variant = 'primary', size, loading = false, disabled, className = '', children, ...rest }) {
  const classes = ['btn', BUTTON_VARIANTS[variant], size === 'sm' && 'btn-sm', className]
    .filter(Boolean)
    .join(' ');
  return (
    <button type="button" className={classes} disabled={loading || disabled} aria-busy={loading} {...rest}>
      {loading ? 'Please wait…' : children}
    </button>
  );
}

export function Card({ as: Tag = 'section', className = '', children, ...rest }) {
  return (
    <Tag className={`card ui-card ${className}`} {...rest}>
      {children}
    </Tag>
  );
}

/** Lifecycle / review status: icon + text + tone colour (never colour alone). */
export function StatusChip({ status }) {
  const { label, tone, icon } = stageInfo(status);
  return (
    <span className={`chip chip-${tone}`}>
      <span aria-hidden="true">{icon}</span> {label}
    </span>
  );
}

export function VerifiedBadge({ children = 'Verified' }) {
  return (
    <span className="chip chip-verified" title="Checked by a Swiggy reviewer or backed by transactions">
      <span aria-hidden="true">✓</span> {children}
    </span>
  );
}

export function EstimatedBadge({ children = 'Estimated' }) {
  return (
    <span
      className="chip chip-estimated"
      title="An estimate provided by the organiser or calculated from assumptions. Not verified."
    >
      <span aria-hidden="true">~</span> {children}
    </span>
  );
}

/** Labelled input / select / textarea with hint and error text wired for screen readers. */
export function Field({ label, hint, error, as: Tag = 'input', id, children, ...rest }) {
  const autoId = useId();
  const fieldId = id || autoId;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  return (
    <div className="form-group ui-field">
      <label htmlFor={fieldId}>{label}</label>
      <Tag
        id={fieldId}
        aria-invalid={Boolean(error)}
        aria-describedby={[hintId, errorId].filter(Boolean).join(' ') || undefined}
        {...rest}
      >
        {children}
      </Tag>
      {hint && (
        <small id={hintId} className="field-hint">
          {hint}
        </small>
      )}
      {error && (
        <small id={errorId} className="field-error" role="alert">
          {error}
        </small>
      )}
    </div>
  );
}

export function EmptyState({ icon = '🍽️', title, children, action }) {
  return (
    <div className="empty-state-ui">
      <div className="empty-icon" aria-hidden="true">
        {icon}
      </div>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="error-state-ui" role="alert">
      <p>{message || 'Something went wrong.'}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function Skeleton({ lines = 3 }) {
  return (
    <div className="skeleton-group" aria-busy="true" aria-label="Loading">
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} className="skeleton-line" style={{ width: `${100 - i * 15}%` }} />
      ))}
    </div>
  );
}

/** Horizontal step tracker; `current` is the 0-based index of the active step. */
export function Stepper({ steps, current, label = 'Progress' }) {
  return (
    <nav aria-label={label}>
      <ol className="ui-stepper">
        {steps.map((step, i) => {
          const state = i < current ? 'done' : i === current ? 'current' : 'todo';
          return (
            <li key={step} className={`step-${state}`} aria-current={state === 'current' ? 'step' : undefined}>
              <span className="step-dot" aria-hidden="true">
                {state === 'done' ? '✓' : i + 1}
              </span>
              <span className="step-label">{step}</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/* ---------- Toasts ---------- */

const ToastContext = createContext(() => {});

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, tone = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((list) => [...list, { id, message, tone }]);
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 3500);
  }, []);

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      <div className="toast-region" aria-live="polite" role="status">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.tone}`}>
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
