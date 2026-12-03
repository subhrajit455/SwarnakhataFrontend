import React, { useEffect, useState } from 'react';
import { BookOpen, Plus, Trash2, CheckSquare, Square } from 'lucide-react';
import { apiFetch } from '../utils/api';
import {
  BottomSheet,
  Button,
  Field,
  Input,
  OwnerPinModal,
  Select,
  StatusChip,
} from './ui/DesignSystem';

export function LedgerView({ t, lang, notify }) {
  const [ledgers, setLedgers] = useState([]);
  const [activeLedger, setActiveLedger] = useState(null);
  const [entries, setEntries] = useState([]);
  const [closingBalance, setClosingBalance] = useState(0);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [entryType, setEntryType] = useState('CREDIT');
  const [amountOrWeight, setAmountOrWeight] = useState('');
  const [description, setDescription] = useState('');
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  const [showNewLedger, setShowNewLedger] = useState(false);
  const [newLedgerNameEn, setNewLedgerNameEn] = useState('');
  const [newLedgerNameBn, setNewLedgerNameBn] = useState('');
  const [newLedgerUnit, setNewLedgerUnit] = useState('INR');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [error, setError] = useState('');

  async function loadLedgers() {
    const data = await apiFetch('/api/ledgers', {}, 'ledgers_list');
    setLedgers(data.ledgers || []);
    if (!activeLedger && data.ledgers?.length > 0) {
      setActiveLedger(data.ledgers[0]);
    }
  }

  async function loadEntries(ledgerId) {
    if (!ledgerId) return;
    const params = new URLSearchParams();
    if (fromDate) params.set('from', fromDate);
    if (toDate) params.set('to', toDate);
    const data = await apiFetch(`/api/ledgers/${ledgerId}/entries?${params.toString()}`);
    setEntries(data.entries || []);
    setClosingBalance(data.closingBalance || 0);
  }

  useEffect(() => {
    loadLedgers().catch(() => {});
  }, []);

  useEffect(() => {
    if (activeLedger?._id) {
      loadEntries(activeLedger._id).catch(() => {});
    }
  }, [activeLedger, fromDate, toDate]);

  async function handleAddEntry(e) {
    e.preventDefault();
    setError('');
    try {
      await apiFetch(`/api/ledgers/${activeLedger._id}/entries`, {
        method: 'POST',
        body: JSON.stringify({
          type: entryType,
          amountOrWeight: Number(amountOrWeight),
          description,
        }),
      });
      setAmountOrWeight('');
      setDescription('');
      setMobileSheetOpen(false);
      await loadEntries(activeLedger._id);
      notify?.('Entry added');
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggleVerify(entryId) {
    try {
      await apiFetch(`/api/ledgers/entries/${entryId}/verify`, { method: 'PATCH' });
      await loadEntries(activeLedger._id);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreateLedger(e) {
    e.preventDefault();
    setError('');
    try {
      const res = await apiFetch('/api/ledgers', {
        method: 'POST',
        body: JSON.stringify({
          nameEn: newLedgerNameEn,
          nameBn: newLedgerNameBn || newLedgerNameEn,
          unit: newLedgerUnit,
        }),
      });
      setShowNewLedger(false);
      setNewLedgerNameEn('');
      setNewLedgerNameBn('');
      await loadLedgers();
      setActiveLedger(res.ledger);
      notify?.('Ledger created');
    } catch (err) {
      setError(err.message);
    }
  }

  async function confirmDeleteLedger(pin) {
    if (!deleteTarget) return;
    try {
      await apiFetch(`/api/ledgers/${deleteTarget._id}?ownerPin=${encodeURIComponent(pin)}`, {
        method: 'DELETE',
      });
      setDeleteTarget(null);
      setActiveLedger(null);
      await loadLedgers();
      notify?.('Ledger removed');
    } catch (err) {
      setError(err.message);
      setDeleteTarget(null);
    }
  }

  const entryFormFields = (
    <>
      <Field label="Type">
        <Select value={entryType} onChange={(e) => setEntryType(e.target.value)}>
          <option value="CREDIT">Credit (+ Inflow)</option>
          <option value="DEBIT">Debit (- Outflow)</option>
        </Select>
      </Field>
      <Field label={activeLedger?.unit === 'INR' ? 'Amount (₹)' : 'Weight (g)'}>
        <Input
          type="number"
          step="0.001"
          required
          className="font-ledger"
          value={amountOrWeight}
          onChange={(e) => setAmountOrWeight(e.target.value)}
        />
      </Field>
      <Field label="Particulars / description">
        <Input
          required
          placeholder="e.g. Cash received from Mahajan"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </Field>
    </>
  );

  return (
    <div className="space-y-5">
      {error && (
        <div
          style={{ borderRadius: 'var(--radius-input)' }}
          className="bg-[var(--semantic-red-soft)] border border-[var(--semantic-red)]/30 text-[var(--semantic-red)] text-sm px-4 py-3"
        >
          {error}
        </div>
      )}

      {/* Horizontally Scrollable Segmented Ledger Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <div
          style={{ borderRadius: 'var(--radius-btn)' }}
          className="inline-flex bg-[var(--bg-surface-subtle)] p-1 border border-[var(--border-subtle)] gap-1"
        >
          {ledgers.map((l) => {
            const active = activeLedger?._id === l._id;
            return (
              <button
                key={l._id}
                type="button"
                onClick={() => setActiveLedger(l)}
                style={{ borderRadius: 'var(--radius-input)' }}
                className={`min-h-[40px] px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {lang === 'bn' ? l.nameBn : l.nameEn}
                <span className="ml-1.5 text-xs text-[var(--text-muted)]">({l.unit})</span>
              </button>
            );
          })}
        </div>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => setShowNewLedger(!showNewLedger)}
          className="shrink-0"
        >
          <Plus className="w-4 h-4" />
          {t.addLedger}
        </Button>

        {activeLedger && !activeLedger.isCore && (
          <Button
            type="button"
            variant="quiet"
            size="sm"
            onClick={() => setDeleteTarget(activeLedger)}
            className="shrink-0 text-[var(--semantic-red)]"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        )}
      </div>

      {showNewLedger && (
        <form
          onSubmit={handleCreateLedger}
          style={{ borderRadius: 'var(--radius-card)' }}
          className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <Field label="Ledger name (English)" required>
            <Input
              required
              value={newLedgerNameEn}
              onChange={(e) => setNewLedgerNameEn(e.target.value)}
            />
          </Field>
          <Field label="নাম (বাংলা)">
            <Input
              value={newLedgerNameBn}
              onChange={(e) => setNewLedgerNameBn(e.target.value)}
            />
          </Field>
          <Field label="Unit">
            <Select value={newLedgerUnit} onChange={(e) => setNewLedgerUnit(e.target.value)}>
              <option value="INR">INR (₹)</option>
              <option value="GRAMS">Grams (g)</option>
            </Select>
          </Field>
          <Button type="submit" variant="primary">
            Create ledger
          </Button>
        </form>
      )}

      {activeLedger && (
        <div
          style={{ borderRadius: 'var(--radius-card)' }}
          className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 space-y-5"
        >
          {/* Prominent Running Balance & Mobile Add Entry CTA */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
            <div className="flex items-center gap-2.5">
              <BookOpen className="w-5 h-5 text-[var(--bg-teal)]" />
              <div>
                <h3 className="font-bold text-base text-[var(--text-primary)]">
                  {t.khataTallyTitle} — {lang === 'bn' ? activeLedger.nameBn : activeLedger.nameEn}
                </h3>
                <p className="text-xs text-[var(--text-muted)]">{activeLedger.description}</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-xs text-[var(--text-muted)]">{t.runningBalance}</div>
                <div className="font-ledger text-2xl font-bold text-[var(--text-primary)]">
                  {activeLedger.unit === 'INR'
                    ? `₹${closingBalance.toLocaleString('en-IN')}`
                    : `${closingBalance} g`}
                </div>
              </div>
              <Button
                type="button"
                variant="brass"
                className="md:hidden"
                onClick={() => setMobileSheetOpen(true)}
              >
                <Plus className="w-4 h-4" />
                {t.addEntry}
              </Button>
            </div>
          </div>

          {/* Date Filters + Compact Desktop Entry Row (wraps cleanly, never overflows) */}
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-40">
              <Field label="From date">
                <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
              </Field>
            </div>
            <div className="w-40">
              <Field label="To date">
                <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
              </Field>
            </div>
          </div>

          <form
            onSubmit={handleAddEntry}
            className="hidden md:grid md:grid-cols-12 gap-3 items-end pt-2 border-t border-[var(--border-subtle)]"
          >
            <div className="md:col-span-3">
              <Field label="Type">
                <Select value={entryType} onChange={(e) => setEntryType(e.target.value)}>
                  <option value="CREDIT">Credit (+)</option>
                  <option value="DEBIT">Debit (-)</option>
                </Select>
              </Field>
            </div>
            <div className="md:col-span-2">
              <Field label={activeLedger.unit === 'INR' ? 'Amount (₹)' : 'Weight (g)'}>
                <Input
                  type="number"
                  step="0.001"
                  required
                  className="font-ledger"
                  value={amountOrWeight}
                  onChange={(e) => setAmountOrWeight(e.target.value)}
                />
              </Field>
            </div>
            <div className="md:col-span-5">
              <Field label="Particulars">
                <Input
                  required
                  placeholder="Particulars / description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </Field>
            </div>
            <div className="md:col-span-2">
              <Button type="submit" variant="primary" className="w-full">
                {t.addEntry}
              </Button>
            </div>
          </form>

          {/* Desktop Khata Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[var(--bg-surface-subtle)] text-xs font-semibold text-[var(--text-secondary)] border-b border-[var(--border-subtle)]">
                <tr>
                  <th className="px-3 py-2.5">{t.verifiedCheck}</th>
                  <th className="px-3 py-2.5">Date</th>
                  <th className="px-3 py-2.5">Particulars</th>
                  <th className="px-3 py-2.5 text-right">Credit (+)</th>
                  <th className="px-3 py-2.5 text-right">Debit (-)</th>
                  <th className="px-3 py-2.5 text-right">{t.runningBalance}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {entries.map((entry) => (
                  <tr
                    key={entry._id}
                    className={entry.verified ? 'bg-[var(--semantic-green-soft)]/40' : ''}
                  >
                    <td className="px-3 py-2.5">
                      <button
                        type="button"
                        onClick={() => handleToggleVerify(entry._id)}
                        className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center cursor-pointer"
                        aria-label="Toggle verified"
                      >
                        {entry.verified ? (
                          <CheckSquare className="w-4 h-4 text-[var(--semantic-green)]" />
                        ) : (
                          <Square className="w-4 h-4 text-[var(--text-muted)]" />
                        )}
                      </button>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-[var(--text-muted)] font-ledger">
                      {new Date(entry.date).toLocaleDateString()}
                    </td>
                    <td className="px-3 py-2.5 text-[var(--text-primary)]">{entry.description}</td>
                    <td className="px-3 py-2.5 text-right font-ledger font-semibold text-[var(--semantic-green)]">
                      {entry.type === 'CREDIT' ? entry.amountOrWeight : '—'}
                    </td>
                    <td className="px-3 py-2.5 text-right font-ledger font-semibold text-[var(--semantic-red)]">
                      {entry.type === 'DEBIT' ? entry.amountOrWeight : '—'}
                    </td>
                    <td className="px-3 py-2.5 text-right font-ledger font-bold">
                      {entry.runningBalance}
                    </td>
                  </tr>
                ))}
                {entries.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[var(--text-muted)] text-sm">
                      No entries in this ledger yet. Add the first entry above.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Entry Cards */}
          <div className="md:hidden space-y-2.5">
            {entries.map((entry) => (
              <div
                key={entry._id}
                style={{ borderRadius: 'var(--radius-input)' }}
                className="border border-[var(--border-subtle)] p-3.5 space-y-2 bg-[var(--bg-paper)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-medium text-[var(--text-primary)]">{entry.description}</div>
                  <button
                    type="button"
                    onClick={() => handleToggleVerify(entry._id)}
                    className="shrink-0 cursor-pointer"
                  >
                    {entry.verified ? (
                      <StatusChip status="VERIFIED" label="Verified" />
                    ) : (
                      <span className="text-xs text-[var(--text-muted)] underline">Verify</span>
                    )}
                  </button>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-ledger text-[var(--text-muted)]">
                    {new Date(entry.date).toLocaleDateString()}
                  </span>
                  <span
                    className={`font-ledger font-bold text-sm ${
                      entry.type === 'CREDIT'
                        ? 'text-[var(--semantic-green)]'
                        : 'text-[var(--semantic-red)]'
                    }`}
                  >
                    {entry.type === 'CREDIT' ? '+' : '-'}
                    {entry.amountOrWeight}
                  </span>
                  <span className="font-ledger text-[var(--text-secondary)]">
                    Bal: {entry.runningBalance}
                  </span>
                </div>
              </div>
            ))}
            {entries.length === 0 && (
              <p className="text-center text-sm text-[var(--text-muted)] py-6">
                No entries yet. Tap &ldquo;{t.addEntry}&rdquo; to record one.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Mobile Bottom Sheet for Add Entry */}
      <BottomSheet
        open={mobileSheetOpen}
        onClose={() => setMobileSheetOpen(false)}
        title={t.addEntry}
      >
        <form onSubmit={handleAddEntry} className="space-y-4">
          {entryFormFields}
          <Button type="submit" variant="primary" className="w-full">
            {t.addEntry}
          </Button>
        </form>
      </BottomSheet>

      <OwnerPinModal
        open={Boolean(deleteTarget)}
        title={t.ownerPinPrompt}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDeleteLedger}
      />
    </div>
  );
}
