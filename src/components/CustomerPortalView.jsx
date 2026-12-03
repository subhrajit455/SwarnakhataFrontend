import React, { useState } from 'react';
import { Smartphone } from 'lucide-react';
import { apiFetch } from '../utils/api';
import { Button, Field, Input, StatusChip } from './ui/DesignSystem';

export function CustomerPortalView({ t, lang }) {
  const [mobile, setMobile] = useState('');
  const [name, setName] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  async function handleLookup(e) {
    e.preventDefault();
    setError('');
    try {
      const data = await apiFetch('/api/portal/lookup', {
        method: 'POST',
        body: JSON.stringify({ mobile, name }),
      });
      setResult(data);
    } catch (err) {
      setResult(null);
      setError(`${err.message}. Check your registered phone number and name.`);
    }
  }

  return (
    <div className="max-w-lg mx-auto space-y-5">
      <div
        style={{ borderRadius: 'var(--radius-card)' }}
        className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 space-y-4"
      >
        <div className="flex items-center gap-2 text-[var(--bg-teal)] font-bold text-lg">
          <Smartphone className="w-5 h-5" />
          <span>{t.portalTitle}</span>
        </div>
        <p className="text-sm text-[var(--text-secondary)]">{t.portalDesc}</p>

        <form onSubmit={handleLookup} className="space-y-4">
          <Field label={t.mobileNumber} required>
            <Input
              required
              className="font-ledger"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="e.g. 9876543210"
            />
          </Field>
          <Field label={t.customerName} required>
            <Input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Borrower full name"
            />
          </Field>
          <Button type="submit" variant="primary" className="w-full">
            {t.checkMyLoans}
          </Button>
        </form>

        {error && (
          <div
            style={{ borderRadius: 'var(--radius-input)' }}
            className="text-sm text-[var(--semantic-red)] bg-[var(--semantic-red-soft)] p-3"
          >
            {error}
          </div>
        )}
      </div>

      {result && (
        <div className="space-y-3">
          {result.loans.map((loan) => (
            <div
              key={loan.loanNumber}
              style={{ borderRadius: 'var(--radius-card)' }}
              className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 space-y-3"
            >
              <div className="flex justify-between items-center border-b border-[var(--border-subtle)] pb-2">
                <span className="font-ledger font-bold text-[var(--text-primary)]">{loan.loanNumber}</span>
                <StatusChip status={loan.status} />
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-xs text-[var(--text-muted)] block">Pledge date</span>
                  <strong className="bn-leading">
                    {lang === 'bn'
                      ? loan.pledgeBengaliDate?.formattedBn
                      : loan.pledgeBengaliDate?.formattedEn}
                  </strong>
                </div>
                <div>
                  <span className="text-xs text-[var(--text-muted)] block">Remaining validity</span>
                  <strong className="font-ledger">{loan.daysRemaining} days</strong>
                </div>
                <div>
                  <span className="text-xs text-[var(--text-muted)] block">Principal balance</span>
                  <strong className="font-ledger">
                    ₹{Number(loan.remainingPrincipal).toLocaleString('en-IN')}
                  </strong>
                </div>
                <div>
                  <span className="text-xs text-[var(--text-muted)] block">Accrued interest today</span>
                  <strong className="font-ledger text-[var(--semantic-red)]">
                    ₹{Number(loan.interestBreakdown?.accruedInterest || 0).toLocaleString('en-IN')}
                  </strong>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
