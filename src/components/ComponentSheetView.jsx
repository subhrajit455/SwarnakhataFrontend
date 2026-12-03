import React, { useState } from 'react';
import {
  Button,
  Field,
  Input,
  OtpInput,
  Select,
  SegmentedControl,
  StatusChip,
  BottomSheet,
  OwnerPinModal,
  Toast,
  SkeletonRow,
  OfflineBanner,
} from './ui/DesignSystem';

export function ComponentSheetView() {
  const [seg, setSeg] = useState('DAILY');
  const [otp, setOtp] = useState('4829');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  return (
    <div className="space-y-8">
      <div className="border-b border-[var(--border-subtle)] pb-4">
        <h2 className="text-xl font-bold text-[var(--text-primary)]">
          SwarnaKhata Design System — Component Sheet
        </h2>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Ledger &amp; Tijori tokens: Ink Teal, Brass (primary action &amp; gold only), Pale Sage Paper, Ledger Green, Khata Red, Hind Siliguri + Source Serif 4 tabular numerals.
        </p>
      </div>

      {/* Offline Banner */}
      <section className="space-y-2">
        <h3 className="text-sm font-semibold text-[var(--text-secondary)]">Offline banner</h3>
        <div style={{ borderRadius: 'var(--radius-card)' }} className="overflow-hidden border border-[var(--border-subtle)]">
          <OfflineBanner pendingCount={2} onSync={() => setToastMsg('Sync started')} />
        </div>
      </section>

      {/* Buttons */}
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-[var(--text-secondary)]">Buttons (44px+ touch targets)</h3>
        <div className="flex flex-wrap gap-3">
          <Button variant="brass" onClick={() => setToastMsg('Pledge saved')}>
            Save pledge (Brass primary)
          </Button>
          <Button variant="primary">Primary (Ink Teal)</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="danger">Delete / Outflow (Khata Red)</Button>
          <Button variant="quiet">Quiet action</Button>
        </div>
      </section>

      {/* Inputs & Validation */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Field label="Borrower mobile" hint="10-digit Indian mobile number" required>
          <Input placeholder="9876543210" defaultValue="9876543210" />
        </Field>
        <Field label="Principal amount (₹)" error="Amount must be greater than ₹100">
          <Input error defaultValue="50" className="font-ledger" />
        </Field>
        <Field label="Metal type">
          <Select defaultValue="GOLD">
            <option value="GOLD">Gold (সোনা)</option>
            <option value="SILVER">Silver (রূপা)</option>
            <option value="BRASS_BRONZE">Brass / Bronze (পিতল-কাঁসা)</option>
          </Select>
        </Field>
      </section>

      {/* OTP & Segmented Control */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        <Field label="Mobile OTP verification">
          <OtpInput value={otp} onChange={setOtp} />
        </Field>
        <div className="space-y-2">
          <span className="block text-sm font-medium text-[var(--text-secondary)]">Segmented control</span>
          <SegmentedControl
            value={seg}
            onChange={setSeg}
            options={[
              { value: 'DAILY', label: 'Daily' },
              { value: 'MONTHLY', label: 'Monthly' },
              { value: 'YEARLY', label: 'Yearly' },
            ]}
          />
        </div>
      </section>

      {/* Status Chips */}
      <section className="space-y-2">
        <h3 className="text-sm font-semibold text-[var(--text-secondary)]">Status chips</h3>
        <div className="flex flex-wrap gap-2">
          <StatusChip status="ACTIVE" label="Active" />
          <StatusChip status="PART_PAID" label="Part-paid" />
          <StatusChip status="OVERDUE" label="Overdue" />
          <StatusChip status="REDEEMED" label="Redeemed" />
          <StatusChip status="VERIFIED" label="Verified" />
        </div>
      </section>

      {/* Overlays & Skeletons */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-[var(--text-secondary)]">Sheets, Modals &amp; Toasts</h3>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setSheetOpen(true)}>
              Open bottom sheet
            </Button>
            <Button variant="secondary" onClick={() => setPinOpen(true)}>
              Open Owner PIN modal
            </Button>
            <Button variant="secondary" onClick={() => setToastMsg('Pledge saved')}>
              Show toast
            </Button>
          </div>
        </div>
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-[var(--text-secondary)]">Skeleton loader</h3>
          <SkeletonRow rows={2} />
        </div>
      </section>

      <BottomSheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="Add ledger entry">
        <p className="text-sm text-[var(--text-secondary)] mb-4">
          Mobile-friendly bottom sheet for quick Khata entries without overflowing the viewport.
        </p>
        <Button variant="primary" className="w-full" onClick={() => setSheetOpen(false)}>
          Done
        </Button>
      </BottomSheet>

      <OwnerPinModal
        open={pinOpen}
        onCancel={() => setPinOpen(false)}
        onConfirm={() => {
          setPinOpen(false);
          setToastMsg('Owner PIN approved');
        }}
      />

      <Toast message={toastMsg} onClose={() => setToastMsg('')} />
    </div>
  );
}
