import React from 'react';
import { AlertCircle, CheckCircle2, Lock, WifiOff, X } from 'lucide-react';

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}) {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed select-none';
  const sizes = {
    md: 'min-h-[44px] px-4 py-2 text-[15px]',
    sm: 'min-h-[38px] px-3 py-1.5 text-sm',
  };
  const variants = {
    primary: 'bg-[var(--bg-teal)] hover:bg-[var(--bg-teal-hover)] text-[var(--text-on-teal)]',
    brass: 'bg-[var(--accent-brass)] hover:bg-[var(--accent-brass-hover)] text-white',
    secondary:
      'bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)]',
    danger: 'bg-[var(--semantic-red)] hover:opacity-90 text-white',
    quiet: 'bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)]',
  };

  return (
    <button
      style={{ borderRadius: 'var(--radius-btn)' }}
      className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Field({ label, error, hint, required, children }) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label className="block text-sm font-medium text-[var(--text-secondary)]">
          {label} {required && <span className="text-[var(--semantic-red)]">*</span>}
        </label>
      )}
      {children}
      {error && (
        <p className="flex items-center gap-1 text-xs text-[var(--semantic-red)]">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          {error}
        </p>
      )}
      {!error && hint && <p className="text-xs text-[var(--text-muted)]">{hint}</p>}
    </div>
  );
}

export function Input({ error, className = '', ...props }) {
  return (
    <input
      style={{ borderRadius: 'var(--radius-input)' }}
      className={`w-full min-h-[44px] px-3.5 py-2 text-[15px] bg-[var(--bg-surface)] text-[var(--text-primary)] border transition-colors ${
        error
          ? 'border-[var(--semantic-red)] focus:border-[var(--semantic-red)]'
          : 'border-[var(--border-strong)] focus:border-[var(--bg-teal)]'
      } ${className}`}
      {...props}
    />
  );
}

export function Select({ error, className = '', children, ...props }) {
  return (
    <select
      style={{ borderRadius: 'var(--radius-input)' }}
      className={`w-full min-h-[44px] px-3 py-2 text-[15px] bg-[var(--bg-surface)] text-[var(--text-primary)] border ${
        error ? 'border-[var(--semantic-red)]' : 'border-[var(--border-strong)]'
      } ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}

export function OtpInput({ value = '', onChange, error }) {
  return (
    <div className="space-y-1">
      <input
        type="text"
        inputMode="numeric"
        maxLength={6}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
        placeholder="• • • • • •"
        style={{ borderRadius: 'var(--radius-input)' }}
        className={`w-full min-h-[44px] px-4 py-2 text-center font-ledger text-lg tracking-[0.45em] bg-[var(--bg-surface)] text-[var(--text-primary)] border ${
          error ? 'border-[var(--semantic-red)]' : 'border-[var(--border-strong)]'
        }`}
      />
      {error && <p className="text-xs text-[var(--semantic-red)]">{error}</p>}
    </div>
  );
}

export function SegmentedControl({ options, value, onChange, className = '' }) {
  return (
    <div
      style={{ borderRadius: 'var(--radius-btn)' }}
      className={`inline-flex max-w-full overflow-x-auto bg-[var(--bg-surface-subtle)] p-1 border border-[var(--border-subtle)] gap-1 ${className}`}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            style={{ borderRadius: 'var(--radius-input)' }}
            className={`min-h-[38px] px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
              active
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function StatusChip({ status, label }) {
  const styles = {
    ACTIVE: 'bg-[var(--accent-brass-soft)] text-[var(--text-brass-on-paper)] border-[var(--accent-brass)]/30',
    PART_PAID: 'bg-[var(--bg-teal-soft)] text-[var(--bg-teal)] border-[var(--bg-teal)]/25',
    OVERDUE: 'bg-[var(--semantic-red-soft)] text-[var(--semantic-red)] border-[var(--semantic-red)]/30',
    REDEEMED: 'bg-[var(--semantic-green-soft)] text-[var(--semantic-green)] border-[var(--semantic-green)]/30',
    VERIFIED: 'bg-[var(--semantic-green-soft)] text-[var(--semantic-green)] border-[var(--semantic-green)]/30',
  };
  const cls = styles[status] || styles.ACTIVE;

  return (
    <span
      style={{ borderRadius: 'var(--radius-chip)' }}
      className={`inline-flex items-center px-2.5 py-0.5 text-xs font-semibold border whitespace-nowrap ${cls}`}
    >
      {label || status}
    </span>
  );
}

export function BottomSheet({ open, onClose, title, children }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50">
      <div
        style={{ borderRadius: 'var(--radius-sheet)' }}
        className="w-full sm:max-w-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 max-h-[85vh] overflow-y-auto shadow-xl rounded-b-none sm:rounded-b-[16px]"
      >
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-[var(--border-subtle)]">
          <h3 className="text-base font-semibold text-[var(--text-primary)]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function OwnerPinModal({ open, title, onConfirm, onCancel }) {
  const [pin, setPin] = React.useState('');
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        style={{ borderRadius: 'var(--radius-card)' }}
        className="w-full max-w-sm bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 space-y-4 shadow-xl"
      >
        <div className="flex items-center gap-2 text-[var(--text-primary)] font-semibold">
          <Lock className="w-4 h-4 text-[var(--accent-brass)]" />
          <span>{title || 'Owner approval PIN required'}</span>
        </div>
        <Input
          type="password"
          inputMode="numeric"
          maxLength={6}
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          placeholder="Enter 4-digit Owner PIN"
          autoFocus
        />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            variant="brass"
            onClick={() => {
              onConfirm(pin);
              setPin('');
            }}
          >
            Approve
          </Button>
        </div>
      </div>
    </div>
  );
}

export function Toast({ message, type = 'success', onClose }) {
  if (!message) return null;
  const isErr = type === 'error';
  return (
    <div
      role="status"
      style={{ borderRadius: 'var(--radius-btn)' }}
      className={`fixed bottom-20 lg:bottom-6 right-4 z-50 flex items-center gap-2.5 px-4 py-3 text-sm font-medium shadow-lg border ${
        isErr
          ? 'bg-[var(--semantic-red)] text-white border-transparent'
          : 'bg-[var(--bg-teal)] text-[var(--text-on-teal)] border-[var(--accent-brass)]/40'
      }`}
    >
      {isErr ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4 text-[var(--accent-brass)]" />}
      <span>{message}</span>
      {onClose && (
        <button type="button" onClick={onClose} className="ml-2 opacity-80 hover:opacity-100 cursor-pointer">
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

export function SkeletonRow({ rows = 3 }) {
  return (
    <div className="space-y-3" aria-busy="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          style={{ borderRadius: 'var(--radius-input)' }}
          className="h-12 bg-[var(--bg-surface-subtle)] opacity-70"
        />
      ))}
    </div>
  );
}

export function OfflineBanner({ pendingCount = 0, onSync }) {
  return (
    <div className="bg-[var(--semantic-red-soft)] border-b border-[var(--semantic-red)]/30 text-[var(--semantic-red)] px-4 py-2 text-sm flex items-center justify-between gap-3">
      <div className="flex items-center gap-2 font-medium">
        <WifiOff className="w-4 h-4 shrink-0" />
        <span>
          Offline mode — entries are saved locally in IndexedDB and will sync automatically when online.
        </span>
      </div>
      {pendingCount > 0 && onSync && (
        <Button size="sm" variant="secondary" onClick={onSync}>
          Pending: {pendingCount}
        </Button>
      )}
    </div>
  );
}
