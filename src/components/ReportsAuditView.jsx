import React, { useEffect, useState } from 'react';
import { CloudUpload, Download, FileBarChart2, History, MessageSquare } from 'lucide-react';
import { apiFetch } from '../utils/api';
import { Button, SegmentedControl } from './ui/DesignSystem';

export function ReportsAuditView({ t, notify }) {
  const [period, setPeriod] = useState('DAILY');
  const [logTab, setLogTab] = useState('AUDIT');
  const [report, setReport] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [smsLogs, setSmsLogs] = useState([]);
  const [backups, setBackups] = useState([]);
  const [backupMsg, setBackupMsg] = useState('');

  async function loadAll(p = period) {
    const [rep, aud, sms, bkp] = await Promise.all([
      apiFetch(`/api/reports/executive?period=${p}`),
      apiFetch('/api/reports/audit-logs'),
      apiFetch('/api/reports/sms-logs'),
      apiFetch('/api/reports/backups'),
    ]);
    setReport(rep);
    setAuditLogs(aud.logs || []);
    setSmsLogs(sms.logs || []);
    setBackups(bkp.backups || []);
  }

  useEffect(() => {
    loadAll(period).catch(() => {});
  }, [period]);

  async function triggerBackup(downloadJson = false) {
    const res = await apiFetch('/api/reports/backup-now', {
      method: 'POST',
      body: JSON.stringify({ provider: downloadJson ? 'LOCAL_JSON' : 'GOOGLE_DRIVE' }),
    });
    setBackupMsg(
      `Snapshot #${res.backup._id.slice(-6)} saved (${res.backup.recordCounts.loans} loans, ${res.backup.recordCounts.customers} customers).`
    );
    notify?.('Cloud backup completed');
    if (downloadJson && res.snapshot) {
      const blob = new Blob([JSON.stringify(res.snapshot, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `swarnakhata-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    }
    await loadAll(period);
  }

  const m = report?.metrics || {};

  return (
    <div className="space-y-6">
      {/* Executive Report with Segmented Control & Paired Comparison */}
      <section
        style={{ borderRadius: 'var(--radius-card)' }}
        className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-bold text-base text-[var(--text-primary)]">
            <FileBarChart2 className="w-5 h-5 text-[var(--bg-teal)]" />
            <span>Executive summary</span>
          </div>
          <SegmentedControl
            value={period}
            onChange={setPeriod}
            options={[
              { value: 'DAILY', label: t.daily },
              { value: 'MONTHLY', label: t.monthly },
              { value: 'YEARLY', label: t.yearly },
            ]}
          />
        </div>

        {/* Paired Inflow / Outflow + Interest + Custody */}
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
          <div className="p-4 space-y-2 bg-[var(--bg-paper)]">
            <div className="text-xs font-medium text-[var(--text-secondary)]">Cash flow comparison</div>
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-[var(--semantic-green)]">Inflow</span>
              <span className="font-ledger text-xl font-bold text-[var(--semantic-green)]">
                ₹{Number(m.cashInflowPeriod || 0).toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-[var(--semantic-red)]">Outflow</span>
              <span className="font-ledger text-xl font-bold text-[var(--semantic-red)]">
                ₹{Number(m.cashOutflowPeriod || 0).toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          <div className="p-4 flex flex-col justify-center">
            <div className="text-xs font-medium text-[var(--text-secondary)]">Interest earned</div>
            <div className="font-ledger text-2xl font-bold text-[var(--text-primary)] mt-1">
              ₹{Number(m.interestEarnedPeriod || 0).toLocaleString('en-IN')}
            </div>
          </div>

          <div className="p-4 flex flex-col justify-center">
            <div className="text-xs font-medium text-[var(--text-secondary)]">Custody weights</div>
            <div className="font-ledger text-lg font-bold text-[var(--text-brass-on-paper)] mt-1">
              {Number(m.weightInCustody?.GOLD || 0).toFixed(3)} g Gold
            </div>
            <div className="font-ledger text-xs text-[var(--text-muted)]">
              {Number(m.weightInCustody?.SILVER || 0).toFixed(3)} g Silver •{' '}
              {Number(m.weightInCustody?.BRASS_BRONZE || 0).toFixed(3)} g Brass
            </div>
          </div>
        </div>
      </section>

      {/* Cloud Backup Controls */}
      <section
        style={{ borderRadius: 'var(--radius-card)' }}
        className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="font-bold text-base flex items-center gap-2">
            <CloudUpload className="w-5 h-5 text-[var(--bg-teal)]" />
            <span>Google Drive / Cloud Storage backup</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => triggerBackup(false)}>
              <CloudUpload className="w-4 h-4" />
              {t.backupNow}
            </Button>
            <Button variant="secondary" onClick={() => triggerBackup(true)}>
              <Download className="w-4 h-4" />
              {t.exportJson}
            </Button>
          </div>
        </div>
        {backupMsg && (
          <div className="text-xs text-[var(--semantic-green)] bg-[var(--semantic-green-soft)] p-2.5 rounded-lg">
            {backupMsg}
          </div>
        )}
        <div className="text-xs text-[var(--text-muted)]">
          Snapshots logged: <strong className="font-ledger">{backups.length}</strong> • Latest:{' '}
          {backups[0] ? new Date(backups[0].createdAt).toLocaleString() : 'None yet'}
        </div>
      </section>

      {/* Tabbed Audit Trail & SMS Logs with Timeline */}
      <section
        style={{ borderRadius: 'var(--radius-card)' }}
        className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 space-y-4"
      >
        <SegmentedControl
          value={logTab}
          onChange={setLogTab}
          options={[
            { value: 'AUDIT', label: t.auditTrail },
            { value: 'SMS', label: t.smsLogs },
          ]}
        />

        {logTab === 'AUDIT' ? (
          <div className="relative pl-5 border-l border-[var(--border-strong)] space-y-4 max-h-96 overflow-y-auto">
            {auditLogs.map((log) => (
              <div key={log._id} className="relative text-sm">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--bg-teal)] absolute -left-[25px] top-1.5" />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                    <History className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                    {log.action} • {log.entityType}
                  </span>
                  <span className="text-xs font-ledger text-[var(--text-muted)]">
                    {new Date(log.timestamp).toLocaleString()}
                  </span>
                </div>
                <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                  By: {log.performedBy} {log.approvedByOwner ? '• Owner PIN approved' : ''}
                </div>
              </div>
            ))}
            {auditLogs.length === 0 && (
              <p className="text-sm text-[var(--text-muted)]">No audit entries recorded yet.</p>
            )}
          </div>
        ) : (
          <div className="relative pl-5 border-l border-[var(--border-strong)] space-y-4 max-h-96 overflow-y-auto">
            {smsLogs.map((sms) => (
              <div key={sms._id} className="relative text-sm">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--semantic-green)] absolute -left-[25px] top-1.5" />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                    {sms.eventType} → <span className="font-ledger">{sms.mobile}</span>
                  </span>
                  <span className="text-xs font-semibold text-[var(--semantic-green)]">{sms.status}</span>
                </div>
                <div className="text-xs text-[var(--text-secondary)] mt-0.5 bn-leading">{sms.message}</div>
              </div>
            ))}
            {smsLogs.length === 0 && (
              <p className="text-sm text-[var(--text-muted)]">No SMS alerts sent yet.</p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
