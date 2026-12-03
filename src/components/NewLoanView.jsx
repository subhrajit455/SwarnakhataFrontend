import React, { useState } from 'react';
import { Search, Usb, Lock, CheckCircle2, Plus, Trash2, Printer, ArrowLeft, ArrowRight } from 'lucide-react';
import { apiFetch } from '../utils/api';
import { gregorianToBengali } from '../utils/bengaliCalendar';
import { WebcamCaptureButton } from './WebcamCaptureModal';
import { BarcodeSvg, PrintableLoanReceipt } from './BarcodeSvg';
import { Button, Field, Input, OtpInput, Select } from './ui/DesignSystem';

const STEPS = [
  { id: 1, en: 'Customer', bn: 'গ্রাহক' },
  { id: 2, en: 'Ornaments', bn: 'গহনা' },
  { id: 3, en: 'Loan terms', bn: 'শর্তাবলী' },
  { id: 4, en: 'Review', bn: 'পর্যালোচনা' },
];

export function NewLoanView({ t, lang, user, notify }) {
  const [step, setStep] = useState(1);
  const [searchQ, setSearchQ] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const [custForm, setCustForm] = useState({
    name: '',
    mobile: '',
    address: '',
    kycDocType: 'AADHAAR',
    kycDocNumber: '',
    livePhoto: '',
    kycDocImage: '',
    otpVerified: false,
  });
  const [otpInput, setOtpInput] = useState('');
  const [otpSentMsg, setOtpSentMsg] = useState('');

  const [ornaments, setOrnaments] = useState([
    {
      type: 'Gold Ring',
      metalType: 'GOLD',
      quantity: 1,
      purity: '22K (916)',
      grossWeightGrams: 0,
      netWeightGrams: 0,
      weightSource: 'SCALE_USB',
      photo: '',
    },
  ]);

  const [principalAmount, setPrincipalAmount] = useState('');
  const [monthlyInterestRate, setMonthlyInterestRate] = useState('2.0');
  const [tenureMonths, setTenureMonths] = useState('12');
  const [custodyType, setCustodyType] = useState('SHOP_LOCKER');
  const [lockerNumber, setLockerNumber] = useState('L-01');
  const [mahajanName, setMahajanName] = useState('');
  const [mahajanSlipNo, setMahajanSlipNo] = useState('');
  const [ownerPin, setOwnerPin] = useState('');
  const [scaleStatus, setScaleStatus] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdLoan, setCreatedLoan] = useState(null);

  const todayBn = gregorianToBengali(new Date());
  const totalNetWeight = ornaments.reduce((s, o) => s + Number(o.netWeightGrams || 0), 0);

  async function handleSearchCustomer(q) {
    setSearchQ(q);
    if (!q.trim()) {
      setSearchResults([]);
      return;
    }
    try {
      const data = await apiFetch(`/api/customers?q=${encodeURIComponent(q)}`);
      setSearchResults(data.customers || []);
    } catch {
      setSearchResults([]);
    }
  }

  async function handleSendOtp() {
    setError('');
    try {
      const res = await apiFetch('/api/customers/send-otp', {
        method: 'POST',
        body: JSON.stringify({ mobile: custForm.mobile, language: lang }),
      });
      setOtpSentMsg(`OTP sent (Demo: ${res.devOtp})`);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleVerifyOtp() {
    setError('');
    try {
      const res = await apiFetch('/api/customers/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ mobile: custForm.mobile, otp: otpInput }),
      });
      if (res.verified) {
        setCustForm((prev) => ({ ...prev, otpVerified: true }));
        setOtpSentMsg('Verified');
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function readFromUsbScale(idx) {
    setScaleStatus('');
    if (!('serial' in navigator)) {
      setScaleStatus('Web Serial API requires Chrome or Edge on HTTPS / localhost.');
      return;
    }
    try {
      const port = await navigator.serial.requestPort();
      await port.open({ baudRate: 9600 });
      const reader = port.readable.getReader();
      const { value } = await reader.read();
      const text = new TextDecoder().decode(value || new Uint8Array());
      const match = text.match(/(\d+(\.\d+)?)/);
      const grams = match ? parseFloat(match[1]) : 0;
      reader.releaseLock();
      await port.close();
      updateOrnament(idx, { grossWeightGrams: grams, netWeightGrams: grams, weightSource: 'SCALE_USB' });
      setScaleStatus(`Scale captured: ${grams} g`);
    } catch (err) {
      setScaleStatus(`Scale error: ${err.message}`);
    }
  }

  function simulateScaleRead(idx) {
    const simulated = Number((Math.random() * 18 + 4).toFixed(3));
    updateOrnament(idx, {
      grossWeightGrams: simulated,
      netWeightGrams: simulated,
      weightSource: 'SCALE_USB',
    });
    setScaleStatus(`USB scale read: ${simulated} g`);
  }

  function updateOrnament(idx, patch) {
    setOrnaments((prev) => prev.map((o, i) => (i === idx ? { ...o, ...patch } : o)));
  }

  async function handleSavePledge() {
    setError('');
    setSubmitting(true);
    try {
      let customerId = selectedCustomer?._id;
      if (!customerId) {
        const custRes = await apiFetch('/api/customers', {
          method: 'POST',
          body: JSON.stringify(custForm),
        });
        if (custRes._queuedOffline) {
          notify?.('Saved offline in IndexedDB');
          setSubmitting(false);
          return;
        }
        customerId = custRes.customer._id;
      }

      const loanRes = await apiFetch('/api/loans', {
        method: 'POST',
        body: JSON.stringify({
          customerId,
          ornaments,
          principalAmount: Number(principalAmount),
          monthlyInterestRate: Number(monthlyInterestRate),
          tenureMonths: Number(tenureMonths),
          custody: {
            locationType: custodyType,
            lockerNumber,
            mahajanName,
            mahajanSlipNo,
          },
          ownerPin,
          language: lang,
        }),
      });

      setCreatedLoan(loanRes.loan);
      notify?.('Pledge saved');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const hasManualOverride = ornaments.some((o) => o.weightSource === 'MANUAL_OVERRIDE');

  if (createdLoan) {
    return (
      <div className="space-y-4">
        <div
          style={{ borderRadius: 'var(--radius-card)' }}
          className="bg-[var(--semantic-green-soft)] border border-[var(--semantic-green)]/30 text-[var(--semantic-green)] p-4 flex flex-wrap items-center justify-between gap-3 no-print"
        >
          <div className="flex items-center gap-2 font-semibold text-sm">
            <CheckCircle2 className="w-5 h-5" />
            Pledge saved — Loan {createdLoan.loanNumber} issued &amp; SMS sent.
          </div>
          <div className="flex gap-2">
            <Button variant="brass" onClick={() => window.print()}>
              <Printer className="w-4 h-4" />
              {t.printReceipt}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setCreatedLoan(null);
                setStep(1);
              }}
            >
              New pledge
            </Button>
          </div>
        </div>
        <PrintableLoanReceipt loan={createdLoan} lang={lang} />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* 4-Step Progress Indicator */}
      <div
        style={{ borderRadius: 'var(--radius-card)' }}
        className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3 flex items-center justify-between gap-2 overflow-x-auto"
      >
        {STEPS.map((s) => {
          const active = step === s.id;
          const done = step > s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(s.id)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[var(--bg-teal)] text-white'
                  : done
                    ? 'text-[var(--semantic-green)]'
                    : 'text-[var(--text-muted)]'
              }`}
            >
              <span className="font-ledger font-bold">{s.id}.</span>
              <span>{lang === 'bn' ? s.bn : s.en}</span>
            </button>
          );
        })}
      </div>

      {error && (
        <div
          style={{ borderRadius: 'var(--radius-input)' }}
          className="bg-[var(--semantic-red-soft)] border border-[var(--semantic-red)]/30 text-[var(--semantic-red)] text-sm px-4 py-3"
        >
          {error}
        </div>
      )}

      {/* Desktop 2-Column Layout with Sticky Summary Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-5">
          {/* STEP 1: Customer & KYC */}
          {step === 1 && (
            <div
              style={{ borderRadius: 'var(--radius-card)' }}
              className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 space-y-4"
            >
              <h3 className="font-bold text-base">{t.searchCustomer}</h3>
              <div className="relative">
                <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-3.5" />
                <Input
                  value={searchQ}
                  onChange={(e) => handleSearchCustomer(e.target.value)}
                  placeholder={t.searchCustomer}
                  className="pl-10"
                />
              </div>

              {searchResults.length > 0 && !selectedCustomer && (
                <div
                  style={{ borderRadius: 'var(--radius-input)' }}
                  className="border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] max-h-48 overflow-y-auto"
                >
                  {searchResults.map((c) => (
                    <button
                      key={c._id}
                      type="button"
                      onClick={() => {
                        setSelectedCustomer(c);
                        if (c.customInterestRate) setMonthlyInterestRate(String(c.customInterestRate));
                      }}
                      className="w-full min-h-[44px] px-4 py-2 text-left hover:bg-[var(--bg-surface-subtle)] flex items-center justify-between text-sm cursor-pointer"
                    >
                      <span>
                        <strong>{c.name}</strong> <span className="text-[var(--text-muted)] font-ledger ml-2">{c.mobile}</span>
                      </span>
                      <span className="text-xs font-semibold text-[var(--bg-teal)]">Select</span>
                    </button>
                  ))}
                </div>
              )}

              {selectedCustomer ? (
                <div
                  style={{ borderRadius: 'var(--radius-input)' }}
                  className="bg-[var(--bg-teal-soft)] border border-[var(--bg-teal)]/25 p-4 flex items-center justify-between"
                >
                  <div>
                    <div className="font-bold">{selectedCustomer.name}</div>
                    <div className="text-xs text-[var(--text-secondary)] font-ledger">
                      {selectedCustomer.mobile} • {selectedCustomer.kycDocType}: {selectedCustomer.kycDocNumber}
                    </div>
                  </div>
                  <Button variant="quiet" size="sm" onClick={() => setSelectedCustomer(null)}>
                    Switch
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <Field label={t.customerName} required>
                    <Input
                      value={custForm.name}
                      onChange={(e) => setCustForm({ ...custForm, name: e.target.value })}
                    />
                  </Field>
                  <Field label={t.mobileNumber} hint={otpSentMsg} required>
                    <div className="flex gap-2">
                      <Input
                        value={custForm.mobile}
                        onChange={(e) => setCustForm({ ...custForm, mobile: e.target.value })}
                      />
                      <Button type="button" variant="secondary" onClick={handleSendOtp} className="shrink-0">
                        {t.sendOtp}
                      </Button>
                    </div>
                  </Field>
                  <Field label="Mobile OTP">
                    <div className="flex gap-2">
                      <OtpInput value={otpInput} onChange={setOtpInput} />
                      <Button
                        type="button"
                        variant={custForm.otpVerified ? 'primary' : 'secondary'}
                        onClick={handleVerifyOtp}
                        className="shrink-0"
                      >
                        {custForm.otpVerified ? t.otpVerified : t.verifyOtp}
                      </Button>
                    </div>
                  </Field>
                  <Field label={t.address}>
                    <Input
                      value={custForm.address}
                      onChange={(e) => setCustForm({ ...custForm, address: e.target.value })}
                    />
                  </Field>
                  <Field label={t.kycDocType}>
                    <Select
                      value={custForm.kycDocType}
                      onChange={(e) => setCustForm({ ...custForm, kycDocType: e.target.value })}
                    >
                      <option value="AADHAAR">Aadhaar Card</option>
                      <option value="VOTER_ID">Voter ID</option>
                      <option value="PAN">PAN Card</option>
                      <option value="DRIVING_LICENSE">Driving License</option>
                    </Select>
                  </Field>
                  <Field label={t.kycDocNumber}>
                    <Input
                      value={custForm.kycDocNumber}
                      onChange={(e) => setCustForm({ ...custForm, kycDocNumber: e.target.value })}
                    />
                  </Field>
                  <div className="md:col-span-2 flex flex-wrap gap-4 pt-1">
                    <WebcamCaptureButton
                      label={t.captureLivePhoto}
                      value={custForm.livePhoto}
                      onChange={(v) => setCustForm({ ...custForm, livePhoto: v })}
                    />
                    <WebcamCaptureButton
                      label={t.uploadIdDoc}
                      value={custForm.kycDocImage}
                      onChange={(v) => setCustForm({ ...custForm, kycDocImage: v })}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 2: Ornaments & Digital Scale */}
          {step === 2 && (
            <div
              style={{ borderRadius: 'var(--radius-card)' }}
              className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base">{t.ornamentDetails}</h3>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    setOrnaments([
                      ...ornaments,
                      {
                        type: 'Gold Chain',
                        metalType: 'GOLD',
                        quantity: 1,
                        purity: '22K (916)',
                        grossWeightGrams: 0,
                        netWeightGrams: 0,
                        weightSource: 'SCALE_USB',
                        photo: '',
                      },
                    ])
                  }
                >
                  <Plus className="w-4 h-4" /> Add ornament
                </Button>
              </div>

              {scaleStatus && (
                <div className="text-xs bg-[var(--bg-teal-soft)] text-[var(--bg-teal)] px-3 py-2 rounded-lg">
                  {scaleStatus}
                </div>
              )}

              {ornaments.map((orn, idx) => (
                <div
                  key={idx}
                  style={{ borderRadius: 'var(--radius-input)' }}
                  className="border border-[var(--border-subtle)] p-4 space-y-3 bg-[var(--bg-paper)]"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div className="sm:col-span-2">
                      <Field label={t.ornamentType}>
                        <Input
                          value={orn.type}
                          onChange={(e) => updateOrnament(idx, { type: e.target.value })}
                        />
                      </Field>
                    </div>
                    <Field label={t.metalType}>
                      <Select
                        value={orn.metalType}
                        onChange={(e) => updateOrnament(idx, { metalType: e.target.value })}
                      >
                        <option value="GOLD">Gold (সোনা)</option>
                        <option value="SILVER">Silver (রূপা)</option>
                        <option value="BRASS_BRONZE">Brass/Bronze (পিতল-কাঁসা)</option>
                      </Select>
                    </Field>
                    <Field label={t.purity}>
                      <Input
                        value={orn.purity}
                        onChange={(e) => updateOrnament(idx, { purity: e.target.value })}
                      />
                    </Field>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-end">
                    <Field label={t.quantity}>
                      <Input
                        type="number"
                        min={1}
                        className="font-ledger"
                        value={orn.quantity}
                        onChange={(e) => updateOrnament(idx, { quantity: Number(e.target.value) })}
                      />
                    </Field>
                    <Field label={t.weightGrams}>
                      <Input
                        type="number"
                        step="0.001"
                        readOnly={orn.weightSource === 'SCALE_USB'}
                        className="font-ledger font-bold"
                        value={orn.netWeightGrams}
                        onChange={(e) =>
                          updateOrnament(idx, {
                            grossWeightGrams: Number(e.target.value),
                            netWeightGrams: Number(e.target.value),
                          })
                        }
                      />
                    </Field>
                    <div className="col-span-2 flex flex-wrap gap-2">
                      <Button type="button" variant="primary" size="sm" onClick={() => readFromUsbScale(idx)}>
                        <Usb className="w-4 h-4" /> {t.connectScale}
                      </Button>
                      <Button type="button" variant="secondary" size="sm" onClick={() => simulateScaleRead(idx)}>
                        {t.simulateScale}
                      </Button>
                      <Button
                        type="button"
                        variant="quiet"
                        size="sm"
                        onClick={() =>
                          updateOrnament(idx, {
                            weightSource: orn.weightSource === 'SCALE_USB' ? 'MANUAL_OVERRIDE' : 'SCALE_USB',
                          })
                        }
                      >
                        <Lock className="w-3.5 h-3.5" /> {t.manualOverride}
                      </Button>
                      {ornaments.length > 1 && (
                        <Button
                          type="button"
                          variant="quiet"
                          size="sm"
                          onClick={() => setOrnaments(ornaments.filter((_, i) => i !== idx))}
                        >
                          <Trash2 className="w-4 h-4 text-[var(--semantic-red)]" />
                        </Button>
                      )}
                    </div>
                  </div>

                  <WebcamCaptureButton
                    label={t.captureJewelryPhoto}
                    value={orn.photo}
                    onChange={(v) => updateOrnament(idx, { photo: v })}
                  />
                </div>
              ))}

              {hasManualOverride && user?.role !== 'OWNER' && (
                <div
                  style={{ borderRadius: 'var(--radius-input)' }}
                  className="bg-[var(--accent-brass-soft)] border border-[var(--accent-brass)]/40 p-3 flex flex-wrap items-center gap-3"
                >
                  <Lock className="w-4 h-4 text-[var(--text-brass-on-paper)]" />
                  <span className="text-xs font-medium">{t.ownerPinPrompt}:</span>
                  <Input
                    type="password"
                    value={ownerPin}
                    onChange={(e) => setOwnerPin(e.target.value)}
                    placeholder={t.enterPin}
                    className="max-w-[180px]"
                  />
                </div>
              )}
            </div>
          )}

          {/* STEP 3: Loan Terms & Custody */}
          {step === 3 && (
            <div
              style={{ borderRadius: 'var(--radius-card)' }}
              className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 space-y-4"
            >
              <h3 className="font-bold text-base">{t.loanTerms}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Field label={t.principalAmount} required>
                  <Input
                    type="number"
                    min={100}
                    className="font-ledger font-bold"
                    value={principalAmount}
                    onChange={(e) => setPrincipalAmount(e.target.value)}
                  />
                </Field>
                <Field label={t.monthlyRate} required>
                  <Input
                    type="number"
                    step="0.1"
                    className="font-ledger"
                    value={monthlyInterestRate}
                    onChange={(e) => setMonthlyInterestRate(e.target.value)}
                  />
                </Field>
                <Field label={t.tenureMonths}>
                  <Input
                    type="number"
                    min={1}
                    className="font-ledger"
                    value={tenureMonths}
                    onChange={(e) => setTenureMonths(e.target.value)}
                  />
                </Field>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[var(--border-subtle)]">
                <Field label={t.custodyLocation}>
                  <Select value={custodyType} onChange={(e) => setCustodyType(e.target.value)}>
                    <option value="SHOP_LOCKER">{t.custodyShop}</option>
                    <option value="MAHAJAN">{t.custodyMahajan}</option>
                  </Select>
                </Field>
                {custodyType === 'SHOP_LOCKER' ? (
                  <Field label={t.lockerNo}>
                    <Input value={lockerNumber} onChange={(e) => setLockerNumber(e.target.value)} />
                  </Field>
                ) : (
                  <>
                    <Field label={t.mahajanName} required>
                      <Input value={mahajanName} onChange={(e) => setMahajanName(e.target.value)} />
                    </Field>
                    <Field label={t.mahajanSlipNo}>
                      <Input value={mahajanSlipNo} onChange={(e) => setMahajanSlipNo(e.target.value)} />
                    </Field>
                  </>
                )}
              </div>
            </div>
          )}

          {/* STEP 4: Review */}
          {step === 4 && (
            <div
              style={{ borderRadius: 'var(--radius-card)' }}
              className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 space-y-4"
            >
              <h3 className="font-bold text-base">Review pledge before saving</h3>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-xs text-[var(--text-muted)] block">Borrower</span>
                  <strong>{selectedCustomer?.name || custForm.name || '—'}</strong>
                </div>
                <div>
                  <span className="text-xs text-[var(--text-muted)] block">Mobile</span>
                  <strong className="font-ledger">{selectedCustomer?.mobile || custForm.mobile || '—'}</strong>
                </div>
                <div>
                  <span className="text-xs text-[var(--text-muted)] block">Total net weight</span>
                  <strong className="font-ledger text-[var(--text-brass-on-paper)]">
                    {totalNetWeight.toFixed(3)} g
                  </strong>
                </div>
                <div>
                  <span className="text-xs text-[var(--text-muted)] block">Principal amount</span>
                  <strong className="font-ledger">₹{Number(principalAmount || 0).toLocaleString('en-IN')}</strong>
                </div>
              </div>
            </div>
          )}

          {/* Desktop Navigation Bar */}
          <div className="hidden lg:flex items-center justify-between pt-2">
            <Button
              type="button"
              variant="secondary"
              disabled={step === 1}
              onClick={() => setStep(step - 1)}
            >
              <ArrowLeft className="w-4 h-4" /> Back
            </Button>
            {step < 4 ? (
              <Button type="button" variant="primary" onClick={() => setStep(step + 1)}>
                Continue <ArrowRight className="w-4 h-4" />
              </Button>
            ) : (
              <Button type="button" variant="brass" disabled={submitting} onClick={handleSavePledge}>
                {submitting ? 'Saving...' : t.savePledge}
              </Button>
            )}
          </div>
        </div>

        {/* Sticky Desktop Summary Panel */}
        <aside
          style={{ borderRadius: 'var(--radius-card)' }}
          className="lg:col-span-4 bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 space-y-4 lg:sticky lg:top-20"
        >
          <div className="text-sm font-bold text-[var(--text-primary)] border-b border-[var(--border-subtle)] pb-2.5">
            Pledge summary
          </div>
          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-[var(--text-secondary)]">Panjika date</span>
              <span className="font-medium">{lang === 'bn' ? todayBn?.formattedBn : todayBn?.formattedEn}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-secondary)]">Net weight</span>
              <span className="font-ledger font-bold text-[var(--text-brass-on-paper)]">
                {totalNetWeight.toFixed(3)} g
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-secondary)]">Principal</span>
              <span className="font-ledger font-bold">
                ₹{Number(principalAmount || 0).toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-secondary)]">Interest rule</span>
              <span className="font-ledger">{monthlyInterestRate}% / mo (17th+ rule)</span>
            </div>
          </div>
          <div className="pt-2 border-t border-[var(--border-subtle)] flex justify-center">
            <BarcodeSvg value="SK-PREVIEW" height={34} />
          </div>
        </aside>
      </div>

      {/* Mobile Fixed Bottom Continue Bar */}
      <div className="lg:hidden fixed bottom-16 inset-x-0 z-30 bg-[var(--bg-surface)] border-t border-[var(--border-subtle)] px-4 py-2.5 flex items-center justify-between gap-3">
        <Button
          type="button"
          variant="secondary"
          disabled={step === 1}
          onClick={() => setStep(step - 1)}
        >
          Back
        </Button>
        {step < 4 ? (
          <Button type="button" variant="primary" className="flex-1" onClick={() => setStep(step + 1)}>
            Continue
          </Button>
        ) : (
          <Button type="button" variant="brass" className="flex-1" disabled={submitting} onClick={handleSavePledge}>
            {submitting ? 'Saving...' : t.savePledge}
          </Button>
        )}
      </div>
    </div>
  );
}
