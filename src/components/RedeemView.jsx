import React, { useState } from 'react';
import { QrCode, ShieldAlert, CheckCircle2, Printer } from 'lucide-react';
import { apiFetch } from '../utils/api';
import { WebcamCaptureButton } from './WebcamCaptureModal';
import { PrintableLoanReceipt } from './BarcodeSvg';
import { Button, Field, Input, StatusChip } from './ui/DesignSystem';

export function RedeemView({ t, lang, notify }) {
  const [barcode, setBarcode] = useState('');
  const [loan, setLoan] = useState(null);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [partInterest, setPartInterest] = useState('');
  const [partPrincipal, setPartPrincipal] = useState('');

  const [isLostReceipt, setIsLostReceipt] = useState(false);
  const [livePhotoWithJewelry, setLivePhotoWithJewelry] = useState('');
  const [indemnityDocImage, setIndemnityDocImage] = useState('');

  async function lookupBarcode(e) {
    e?.preventDefault();
    setError('');
    setSuccessMsg('');
    try {
      const data = await apiFetch(`/api/loans/barcode/${encodeURIComponent(barcode.trim())}`);
      setLoan(data.loan);
      setPartInterest(String(data.loan.liveInterest?.accruedInterest || 0));
      setPartPrincipal('0');
    } catch (err) {
      setLoan(null);
      setError(`${err.message}. Check the packet barcode (e.g. SK202600001) and try again.`);
    }
  }

  async function handlePartPayment() {
    setError('');
    setSuccessMsg('');
    try {
      const res = await apiFetch(`/api/loans/${loan._id}/part-payment`, {
        method: 'POST',
        body: JSON.stringify({
          interestPaid: Number(partInterest),
          principalPaid: Number(partPrincipal),
          language: lang,
        }),
      });
      setLoan(res.loan);
      setSuccessMsg('Part-payment saved. Future interest accrues solely on the remaining principal.');
      notify?.('Part-payment saved');
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleFullRedeem() {
    setError('');
    setSuccessMsg('');
    try {
      const res = await apiFetch(`/api/loans/${loan._id}/redeem`, {
        method: 'POST',
        body: JSON.stringify({
          interestPaid: Number(loan.liveInterest?.accruedInterest || 0),
          isLostReceipt,
          livePhotoWithJewelry,
          indemnityDocImage,
          language: lang,
        }),
      });
      setLoan(res.loan);
      setSuccessMsg('Loan redeemed & ornaments released. Closure SMS sent.');
      notify?.('Loan redeemed');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="space-y-6">
      {/* Hero Scan-or-Type Field */}
      <form
        onSubmit={lookupBarcode}
        style={{ borderRadius: 'var(--radius-card)' }}
        className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 space-y-3 no-print"
      >
        <label className="block text-sm font-semibold text-[var(--text-primary)]">
          Scan or enter packet barcode
        </label>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <QrCode className="w-5 h-5 text-[var(--bg-teal)] absolute left-3.5 top-3" />
            <Input
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              placeholder={t.scanBarcodePlaceholder}
              className="pl-11 font-ledger text-base"
            />
          </div>
          <Button type="submit" variant="primary" className="sm:w-40">
            {t.findLoan}
          </Button>
        </div>
      </form>

      {error && (
        <div
          style={{ borderRadius: 'var(--radius-input)' }}
          className="bg-[var(--semantic-red-soft)] border border-[var(--semantic-red)]/30 text-[var(--semantic-red)] text-sm px-4 py-3"
        >
          {error}
        </div>
      )}

      {successMsg && (
        <div
          style={{ borderRadius: 'var(--radius-input)' }}
          className="bg-[var(--semantic-green-soft)] border border-[var(--semantic-green)]/30 text-[var(--semantic-green)] text-sm px-4 py-3 flex flex-wrap items-center justify-between gap-2"
        >
          <span className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4" />
            {successMsg}
          </span>
          <Button size="sm" variant="secondary" onClick={() => window.print()}>
            <Printer className="w-4 h-4" /> Print closure receipt
          </Button>
        </div>
      )}

      {loan && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Loan Summary */}
          <div className="lg:col-span-7 space-y-4">
            <div
              style={{ borderRadius: 'var(--radius-card)' }}
              className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 space-y-4 no-print"
            >
              <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
                <div>
                  <div className="font-bold text-lg text-[var(--text-primary)]">{loan.customer?.name}</div>
                  <div className="text-xs text-[var(--text-muted)] font-ledger">
                    {loan.loanNumber} • {loan.packetBarcode} • {loan.customer?.mobile}
                  </div>
                </div>
                <StatusChip status={loan.status} />
              </div>

              {/* Ornaments */}
              <div className="space-y-2">
                {(loan.ornaments || []).map((o, idx) => (
                  <div key={idx} className="flex items-center justify-between text-sm py-1.5 border-b border-[var(--border-subtle)] last:border-0">
                    <div className="flex items-center gap-3">
                      {o.photo && (
                        <img src={o.photo} alt={o.type} className="w-10 h-10 rounded object-cover border border-[var(--border-subtle)]" />
                      )}
                      <div>
                        <div className="font-medium">{o.type} ({o.quantity}x)</div>
                        <div className="text-xs text-[var(--text-muted)]">{o.metalType} • {o.purity}</div>
                      </div>
                    </div>
                    <span className="font-ledger font-semibold text-[var(--text-brass-on-paper)]">
                      {Number(o.netWeightGrams).toFixed(3)} g
                    </span>
                  </div>
                ))}
              </div>

              {/* Bengali Panjika Interest Breakdown */}
              <div className="grid grid-cols-3 gap-3 pt-2">
                <div className="p-3 rounded-lg bg-[var(--bg-paper)]">
                  <div className="text-xs text-[var(--text-muted)]">Principal</div>
                  <div className="font-ledger font-bold text-base">
                    ₹{Number(loan.remainingPrincipal).toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[var(--semantic-red-soft)]">
                  <div className="text-xs text-[var(--semantic-red)]">Accrued int. ({loan.liveInterest?.billableMonths} mo)</div>
                  <div className="font-ledger font-bold text-base text-[var(--semantic-red)]">
                    ₹{Number(loan.liveInterest?.accruedInterest || 0).toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[var(--bg-teal-soft)]">
                  <div className="text-xs text-[var(--bg-teal)]">Total due</div>
                  <div className="font-ledger font-bold text-base text-[var(--bg-teal)]">
                    ₹{Number(loan.liveInterest?.totalPayable || 0).toLocaleString('en-IN')}
                  </div>
                </div>
              </div>
            </div>

            <PrintableLoanReceipt loan={loan} lang={lang} />
          </div>

          {/* Actions */}
          {loan.status !== 'REDEEMED' && (
            <div className="lg:col-span-5 space-y-4 no-print">
              <div
                style={{ borderRadius: 'var(--radius-card)' }}
                className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 space-y-4"
              >
                <h4 className="font-bold text-base">{t.redeemTitle}</h4>

                <label className="flex items-center gap-2.5 text-sm font-medium text-[var(--semantic-red)] cursor-pointer min-h-[44px]">
                  <input
                    type="checkbox"
                    checked={isLostReceipt}
                    onChange={(e) => setIsLostReceipt(e.target.checked)}
                  />
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>{t.lostReceiptToggle}</span>
                </label>

                {isLostReceipt && (
                  <div
                    style={{ borderRadius: 'var(--radius-input)' }}
                    className="bg-[var(--semantic-red-soft)] border border-[var(--semantic-red)]/30 p-3.5 space-y-3"
                  >
                    <WebcamCaptureButton
                      label={t.lostReceiptPhoto}
                      value={livePhotoWithJewelry}
                      onChange={setLivePhotoWithJewelry}
                    />
                    <WebcamCaptureButton
                      label={t.lostReceiptIndemnity}
                      value={indemnityDocImage}
                      onChange={setIndemnityDocImage}
                    />
                  </div>
                )}

                <Button type="button" variant="brass" className="w-full" onClick={handleFullRedeem}>
                  {t.completeRedemption} — ₹{Number(loan.liveInterest?.totalPayable || 0).toLocaleString('en-IN')}
                </Button>
              </div>

              {/* Part-Payment */}
              <div
                style={{ borderRadius: 'var(--radius-card)' }}
                className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 space-y-3"
              >
                <h4 className="font-bold text-sm text-[var(--text-secondary)]">{t.partPaymentTitle}</h4>
                <div className="grid grid-cols-2 gap-3">
                  <Field label={t.interestToPay}>
                    <Input
                      type="number"
                      className="font-ledger"
                      value={partInterest}
                      onChange={(e) => setPartInterest(e.target.value)}
                    />
                  </Field>
                  <Field label={t.principalToPay}>
                    <Input
                      type="number"
                      className="font-ledger"
                      value={partPrincipal}
                      onChange={(e) => setPartPrincipal(e.target.value)}
                    />
                  </Field>
                </div>
                <Button type="button" variant="secondary" className="w-full" onClick={handlePartPayment}>
                  {t.recordPartPayment}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
