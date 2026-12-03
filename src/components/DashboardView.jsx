import React, { useEffect, useState } from 'react';
import { Calendar, PlusCircle, Printer, ChevronRight } from 'lucide-react';
import { apiFetch } from '../utils/api';
import { gregorianToBengali } from '../utils/bengaliCalendar';
import { PrintableLoanReceipt } from './BarcodeSvg';
import { Button, SkeletonRow, StatusChip } from './ui/DesignSystem';

export function DashboardView({ t, lang, onNewPledge }) {
  const [summary, setSummary] = useState(null);
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedLoan, setSelectedLoan] = useState(null);
  const todayBn = gregorianToBengali(new Date());

  useEffect(() => {
    Promise.all([
      apiFetch('/api/reports/executive?period=MONTHLY', {}, 'exec_summary').then((d) => setSummary(d)),
      apiFetch('/api/loans', {}, 'loans_list').then((d) => setLoans(d.loans || [])),
    ])
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const m = summary?.metrics || {
    activeLoanCount: 0,
    totalActivePrincipal: 0,
    totalAccruedInterest: 0,
    weightInCustody: { GOLD: 0, SILVER: 0, BRASS_BRONZE: 0 },
    custodySplit: { SHOP_LOCKER: 0, MAHAJAN: 0 },
  };

  return (
    <div className="space-y-6">
      {/* Cohesive "Today's Position" Ledger & Tijori Block */}
      <section
        style={{ borderRadius: 'var(--radius-card)' }}
        className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden"
      >
        <div className="bg-[var(--bg-teal)] text-[var(--text-on-teal)] px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <div className="text-xs text-white/75 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[var(--accent-brass)]" />
              <span>{t.todaysPosition}</span>
            </div>
            <h2 className="text-lg font-bold mt-0.5 bn-leading">
              {lang === 'bn' ? todayBn?.formattedBn : todayBn?.formattedEn}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-white/85">
            <span>
              {t.custodyShop}: <strong className="font-ledger text-sm text-white">{m.custodySplit.SHOP_LOCKER}</strong>
            </span>
            <span className="opacity-40">|</span>
            <span>
              {t.custodyMahajan}: <strong className="font-ledger text-sm text-white">{m.custodySplit.MAHAJAN}</strong>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-[var(--border-subtle)]">
          {/* Primary Hero Metric: Principal Out */}
          <div className="md:col-span-5 p-5">
            <div className="text-sm text-[var(--text-secondary)]">{t.principalDisbursed}</div>
            <div className="font-ledger text-3xl font-bold text-[var(--text-primary)] mt-1">
              ₹{Number(m.totalActivePrincipal).toLocaleString('en-IN')}
            </div>
            <div className="text-xs text-[var(--text-muted)] mt-1.5">
              {t.activeLoans}: <span className="font-ledger font-semibold">{m.activeLoanCount}</span>
            </div>
          </div>

          {/* Secondary Metric: Accrued Interest (Semantic Red/Inflow context) */}
          <div className="md:col-span-3 p-5">
            <div className="text-sm text-[var(--text-secondary)]">{t.accruedInterest}</div>
            <div className="font-ledger text-2xl font-bold text-[var(--semantic-red)] mt-1">
              ₹{Number(m.totalAccruedInterest).toLocaleString('en-IN')}
            </div>
            <div className="text-xs text-[var(--text-muted)] mt-1.5">
              {todayBn?.day <= 16
                ? lang === 'bn'
                  ? '১–১৬ গ্রেস পিরিয়ড'
                  : '1st–16th grace active'
                : lang === 'bn'
                  ? '১৭+ নিয়ম চালু'
                  : '17th+ rule active'}
            </div>
          </div>

          {/* Collateral Weight: Brass used specifically for Gold */}
          <div className="md:col-span-4 p-5">
            <div className="text-sm text-[var(--text-secondary)]">{t.goldInCustody}</div>
            <div className="font-ledger text-2xl font-bold text-[var(--text-brass-on-paper)] mt-1">
              {Number(m.weightInCustody.GOLD).toFixed(3)} g
            </div>
            <div className="text-xs text-[var(--text-muted)] mt-1.5">
              {t.silverInCustody}: <span className="font-ledger">{Number(m.weightInCustody.SILVER).toFixed(3)} g</span>
            </div>
          </div>
        </div>
      </section>

      {/* Active Loans Section */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-[var(--text-primary)]">{t.activeLoans}</h3>
          <span className="text-xs text-[var(--text-muted)] font-ledger">{loans.length} records</span>
        </div>

        {loading ? (
          <SkeletonRow rows={4} />
        ) : loans.length === 0 ? (
          <div
            style={{ borderRadius: 'var(--radius-card)' }}
            className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-8 text-center space-y-3"
          >
            <p className="text-sm text-[var(--text-secondary)]">
              No active loans. Start a new pledge to add the first one.
            </p>
            <Button variant="brass" onClick={onNewPledge}>
              <PlusCircle className="w-4 h-4" />
              {t.navNewLoan}
            </Button>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div
              style={{ borderRadius: 'var(--radius-card)' }}
              className="hidden md:block bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden"
            >
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[var(--bg-surface-subtle)] text-xs font-semibold text-[var(--text-secondary)] border-b border-[var(--border-subtle)]">
                    <tr>
                      <th className="px-4 py-3">Loan / Barcode</th>
                      <th className="px-4 py-3">Borrower</th>
                      <th className="px-4 py-3">Pledge (Bangla)</th>
                      <th className="px-4 py-3 text-right">Principal</th>
                      <th className="px-4 py-3 text-right">Accrued int.</th>
                      <th className="px-4 py-3">Custody</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {loans.map((loan) => (
                      <tr key={loan._id} className="hover:bg-[var(--bg-surface-subtle)]/50">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-[var(--text-primary)]">{loan.loanNumber}</div>
                          <div className="text-xs font-ledger text-[var(--text-muted)]">{loan.packetBarcode}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-[var(--text-primary)]">{loan.customer?.name}</div>
                          <div className="text-xs text-[var(--text-muted)] font-ledger">{loan.customer?.mobile}</div>
                        </td>
                        <td className="px-4 py-3 text-sm bn-leading">
                          {lang === 'bn'
                            ? loan.pledgeBengaliDate?.formattedBn
                            : loan.pledgeBengaliDate?.formattedEn}
                        </td>
                        <td className="px-4 py-3 text-right font-ledger font-semibold">
                          ₹{Number(loan.remainingPrincipal).toLocaleString('en-IN')}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="font-ledger font-semibold text-[var(--semantic-red)]">
                            ₹{Number(loan.liveInterest?.accruedInterest || 0).toLocaleString('en-IN')}
                          </div>
                          <div className="text-xs text-[var(--text-muted)]">
                            {loan.liveInterest?.billableMonths || 0} mo
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">
                          {loan.custody?.locationType === 'MAHAJAN'
                            ? `Mahajan (${loan.custody.mahajanName})`
                            : `Locker ${loan.custody?.lockerNumber || 'L-01'}`}
                        </td>
                        <td className="px-4 py-3">
                          <StatusChip status={loan.status} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button size="sm" variant="quiet" onClick={() => setSelectedLoan(loan)}>
                            <Printer className="w-4 h-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Card List (tapping opens receipt/details) */}
            <div className="md:hidden space-y-3">
              {loans.map((loan) => (
                <button
                  key={loan._id}
                  type="button"
                  onClick={() => setSelectedLoan(loan)}
                  style={{ borderRadius: 'var(--radius-card)' }}
                  className="w-full text-left bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 space-y-2.5 cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold text-[var(--text-primary)]">{loan.customer?.name}</div>
                      <div className="text-xs text-[var(--text-muted)] font-ledger">
                        {loan.loanNumber} • {loan.packetBarcode}
                      </div>
                    </div>
                    <StatusChip status={loan.status} />
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)] text-sm">
                    <div>
                      <span className="text-xs text-[var(--text-muted)] block">Principal</span>
                      <span className="font-ledger font-bold">
                        ₹{Number(loan.remainingPrincipal).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs text-[var(--text-muted)] block">Accrued int.</span>
                      <span className="font-ledger font-bold text-[var(--semantic-red)]">
                        ₹{Number(loan.liveInterest?.accruedInterest || 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[var(--text-muted)]" />
                  </div>
                </button>
              ))}
            </div>
          </>
        )}
      </section>

      {selectedLoan && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
          <div
            style={{ borderRadius: 'var(--radius-card)' }}
            className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] max-w-xl w-full p-4 space-y-4"
          >
            <PrintableLoanReceipt loan={selectedLoan} lang={lang} />
            <div className="flex justify-end gap-2 no-print">
              <Button variant="secondary" onClick={() => setSelectedLoan(null)}>
                Close
              </Button>
              <Button variant="brass" onClick={() => window.print()}>
                {t.printReceipt}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
