import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  PlusCircle,
  QrCode,
  BookOpen,
  FileBarChart2,
  Smartphone,
  Languages,
  Wifi,
  WifiOff,
  LogOut,
  Shield,
  PanelLeftClose,
  PanelLeftOpen,
  MoreHorizontal,
  Moon,
  Sun,
  Palette,
} from 'lucide-react';
import { translations } from './i18n/translations';
import { apiFetch, syncOfflineQueue } from './utils/api';
import { getOfflineQueue } from './utils/offlineStore';
import { gregorianToBengali } from './utils/bengaliCalendar';
import { DashboardView } from './components/DashboardView';
import { NewLoanView } from './components/NewLoanView';
import { RedeemView } from './components/RedeemView';
import { LedgerView } from './components/LedgerView';
import { ReportsAuditView } from './components/ReportsAuditView';
import { CustomerPortalView } from './components/CustomerPortalView';
import { ComponentSheetView } from './components/ComponentSheetView';
import { BottomSheet, Button, Field, Input, OfflineBanner, Toast } from './components/ui/DesignSystem';

export default function App() {
  const [lang, setLang] = useState(localStorage.getItem('sk_lang') || 'en');
  const [theme, setTheme] = useState(localStorage.getItem('sk_theme') || 'light');
  const [tab, setTab] = useState('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('sk_user') || 'null');
    } catch {
      return null;
    }
  });
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [pendingCount, setPendingCount] = useState(0);

  // Login form state
  const [username, setUsername] = useState('owner');
  const [password, setPassword] = useState('owner123');
  const [loginError, setLoginError] = useState('');
  const [portalMode, setPortalMode] = useState(false);

  const t = translations[lang] || translations.en;
  const todayBn = gregorianToBengali(new Date());

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('sk_theme', theme);
  }, [theme]);

  function notify(message, type = 'success') {
    setToast({ message, type });
    setTimeout(() => setToast({ message: '', type: 'success' }), 3500);
  }

  function toggleLang() {
    const next = lang === 'en' ? 'bn' : 'en';
    setLang(next);
    localStorage.setItem('sk_lang', next);
  }

  async function refreshSyncStatus() {
    const q = await getOfflineQueue();
    setPendingCount(q.length);
    if (navigator.onLine && q.length > 0) {
      const res = await syncOfflineQueue();
      setPendingCount(res.remaining);
      if (res.synced > 0) notify(`${res.synced} offline entries synced`);
    }
  }

  useEffect(() => {
    refreshSyncStatus();
    const onOnline = () => {
      setIsOnline(true);
      refreshSyncStatus();
    };
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  async function handleLogin(e) {
    e.preventDefault();
    setLoginError('');
    try {
      const data = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      localStorage.setItem('sk_token', data.token);
      localStorage.setItem('sk_user', JSON.stringify(data.user));
      setUser(data.user);
    } catch (err) {
      setLoginError(err.message);
    }
  }

  function handleLogout() {
    localStorage.removeItem('sk_token');
    localStorage.removeItem('sk_user');
    setUser(null);
    setMoreSheetOpen(false);
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[var(--bg-paper)] flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md mb-4 flex justify-between items-center">
          <button
            type="button"
            onClick={() => setPortalMode(!portalMode)}
            className="text-sm font-medium text-[var(--bg-teal)] underline cursor-pointer min-h-[44px]"
          >
            {portalMode ? t.loginTitle : t.navPortal}
          </button>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
              aria-label="Toggle theme"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </Button>
            <Button variant="secondary" size="sm" onClick={toggleLang}>
              <Languages className="w-4 h-4" />
              {lang === 'en' ? 'বাংলা' : 'English'}
            </Button>
          </div>
        </div>

        {portalMode ? (
          <div className="w-full max-w-lg">
            <CustomerPortalView t={t} lang={lang} />
          </div>
        ) : (
          <div
            style={{ borderRadius: 'var(--radius-card)' }}
            className="w-full max-w-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-sm p-6 space-y-5"
          >
            <div className="text-center space-y-1.5">
              <div
                style={{ borderRadius: 'var(--radius-card)' }}
                className="w-12 h-12 mx-auto bg-[var(--bg-teal)] text-[var(--accent-brass)] flex items-center justify-center"
              >
                <Shield className="w-6 h-6" />
              </div>
              <h1 className="text-xl font-bold text-[var(--text-primary)]">{t.appName}</h1>
              <p className="text-sm text-[var(--text-secondary)]">{t.loginTitle}</p>
            </div>

            {loginError && (
              <div
                style={{ borderRadius: 'var(--radius-input)' }}
                className="bg-[var(--semantic-red-soft)] border border-[var(--semantic-red)]/30 text-[var(--semantic-red)] text-sm p-3"
              >
                {loginError}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <Field label={t.username} required>
                <Input
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </Field>
              <Field label={t.password} required>
                <Input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Field>
              <Button type="submit" variant="brass" className="w-full">
                {t.signIn}
              </Button>
            </form>

            <div
              style={{ borderRadius: 'var(--radius-input)' }}
              className="text-xs text-[var(--text-secondary)] bg-[var(--bg-surface-subtle)] p-3 space-y-0.5"
            >
              <div>Demo Owner: <code>owner</code> / <code>owner123</code> (PIN: <code>1234</code>)</div>
              <div>Demo Staff: <code>staff</code> / <code>staff123</code></div>
            </div>
          </div>
        )}
      </div>
    );
  }

  const navItems = [
    { id: 'dashboard', label: t.navDashboard, icon: LayoutDashboard },
    { id: 'new-loan', label: t.navNewLoan, icon: PlusCircle },
    { id: 'redeem', label: t.navRedeem, icon: QrCode },
    { id: 'ledgers', label: t.navLedgers, icon: BookOpen },
    { id: 'reports', label: t.navReports, icon: FileBarChart2 },
    { id: 'portal', label: t.navPortal, icon: Smartphone },
    { id: 'design', label: t.navDesign, icon: Palette },
  ];

  const panjikaNotice =
    todayBn?.day <= 16
      ? lang === 'bn'
        ? '১–১৬ গ্রেস পিরিয়ড'
        : 'Grace period (1st–16th)'
      : lang === 'bn'
        ? '১৭+ নিয়ম চালু'
        : '17th+ rule active';

  return (
    <div className="min-h-screen flex bg-[var(--bg-paper)] text-[var(--text-primary)]">
      {/* Desktop Left Sidebar (Ink Teal #0F3B3A) */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-[var(--bg-teal)] text-[var(--text-on-teal)] border-r border-black/15 transition-all no-print ${
          sidebarCollapsed ? 'w-[76px]' : 'w-[260px]'
        }`}
      >
        {/* Brand + Collapse */}
        <div className="px-4 py-4 flex items-center justify-between border-b border-white/10">
          {!sidebarCollapsed && (
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                style={{ borderRadius: 'var(--radius-btn)' }}
                className="w-9 h-9 bg-white/10 border border-[var(--accent-brass)]/50 flex items-center justify-center font-ledger font-bold text-[var(--accent-brass)] shrink-0"
              >
                ₹
              </div>
              <div className="truncate">
                <div className="font-bold text-base leading-tight">{t.appName}</div>
                <div className="text-xs text-white/70 truncate">{t.appSubtitle}</div>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg hover:bg-white/10 text-white/80 cursor-pointer"
            aria-label="Toggle sidebar"
          >
            {sidebarCollapsed ? <PanelLeftOpen className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />}
          </button>
        </div>

        {/* Persistent New Pledge CTA at top */}
        <div className="p-3">
          <Button
            variant="brass"
            onClick={() => setTab('new-loan')}
            className="w-full"
            title={t.navNewLoan}
          >
            <PlusCircle className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && <span>{t.navNewLoan}</span>}
          </Button>
        </div>

        {/* 6 Main Sections + Component Sheet */}
        <nav className="flex-1 px-2.5 py-2 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                style={{ borderRadius: 'var(--radius-btn)' }}
                className={`w-full min-h-[44px] px-3 py-2 flex items-center gap-3 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-white/15 text-white border-l-2 border-[var(--accent-brass)]'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`}
                title={item.label}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[var(--accent-brass)]' : ''}`} />
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Bottom: Sync Status, Language, Theme, User Menu */}
        <div className="p-3 border-t border-white/10 space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-black/20">
            <span className="inline-flex items-center gap-1.5">
              {isOnline ? (
                <Wifi className="w-3.5 h-3.5 text-[#38B276]" />
              ) : (
                <WifiOff className="w-3.5 h-3.5 text-[#E05A5E]" />
              )}
              {!sidebarCollapsed && <span>{isOnline ? t.online : t.offline}</span>}
            </span>
            {pendingCount > 0 && !sidebarCollapsed && (
              <button type="button" onClick={refreshSyncStatus} className="underline text-[var(--accent-brass)]">
                {pendingCount}
              </button>
            )}
          </div>

          {!sidebarCollapsed && (
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={toggleLang}
                style={{ borderRadius: 'var(--radius-btn)' }}
                className="flex-1 min-h-[40px] px-2.5 bg-white/10 hover:bg-white/15 flex items-center justify-center gap-1.5 font-medium cursor-pointer"
              >
                <Languages className="w-3.5 h-3.5" />
                {lang === 'en' ? 'বাংলা' : 'English'}
              </button>
              <button
                type="button"
                onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
                style={{ borderRadius: 'var(--radius-btn)' }}
                className="min-w-[40px] min-h-[40px] bg-white/10 hover:bg-white/15 flex items-center justify-center cursor-pointer"
                aria-label="Toggle dark mode"
              >
                {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              </button>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <div className="font-semibold truncate">{user.name}</div>
                <div className="text-[11px] text-white/65">{user.role}</div>
              </div>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg hover:bg-white/10 text-white/80 cursor-pointer"
              title={t.logout}
              aria-label={t.logout}
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {!isOnline && <OfflineBanner pendingCount={pendingCount} onSync={refreshSyncStatus} />}

        {/* Sticky Top Bar (Mobile: Panjika date + sync + lang; Desktop: slim Panjika & page context bar) */}
        <header className="sticky top-0 z-30 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] px-4 py-2.5 no-print">
          <div className="max-w-[1280px] mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="lg:hidden font-bold text-[var(--bg-teal)]">{t.appName}</span>
              <span className="hidden lg:inline text-sm font-medium text-[var(--text-secondary)]">
                {t.bengaliToday}:
              </span>
              <span className="font-semibold text-sm text-[var(--text-primary)] truncate">
                {lang === 'bn' ? todayBn?.formattedBn : todayBn?.formattedEn}
              </span>
              <span
                style={{ borderRadius: 'var(--radius-chip)' }}
                className="hidden sm:inline-flex items-center px-2.5 py-0.5 text-xs font-medium bg-[var(--bg-teal-soft)] text-[var(--bg-teal)]"
              >
                {panjikaNotice}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="lg:hidden inline-flex items-center gap-1 text-xs font-medium">
                {isOnline ? (
                  <Wifi className="w-3.5 h-3.5 text-[var(--semantic-green)]" />
                ) : (
                  <WifiOff className="w-3.5 h-3.5 text-[var(--semantic-red)]" />
                )}
              </span>
              <button
                type="button"
                onClick={toggleLang}
                style={{ borderRadius: 'var(--radius-btn)' }}
                className="lg:hidden min-h-[38px] px-2.5 border border-[var(--border-strong)] text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Languages className="w-3.5 h-3.5" />
                {lang === 'en' ? 'বাংলা' : 'EN'}
              </button>
            </div>
          </div>
        </header>

        {/* Content Area (max-width 1280px) */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 py-5 pb-24 lg:pb-8">
          {tab === 'dashboard' && (
            <DashboardView t={t} lang={lang} onNewPledge={() => setTab('new-loan')} onSelectTab={setTab} />
          )}
          {tab === 'new-loan' && <NewLoanView t={t} lang={lang} user={user} notify={notify} />}
          {tab === 'redeem' && <RedeemView t={t} lang={lang} notify={notify} />}
          {tab === 'ledgers' && <LedgerView t={t} lang={lang} notify={notify} />}
          {tab === 'reports' && <ReportsAuditView t={t} lang={lang} notify={notify} />}
          {tab === 'portal' && <CustomerPortalView t={t} lang={lang} />}
          {tab === 'design' && <ComponentSheetView />}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[var(--bg-surface)] border-t border-[var(--border-subtle)] px-2 py-1.5 flex items-center justify-around no-print">
        <MobileNavBtn
          icon={LayoutDashboard}
          label={t.navDashboard}
          active={tab === 'dashboard'}
          onClick={() => setTab('dashboard')}
        />
        <MobileNavBtn
          icon={PlusCircle}
          label={t.navNewLoan}
          active={tab === 'new-loan'}
          onClick={() => setTab('new-loan')}
        />
        {/* Centre emphasised Scan button */}
        <button
          type="button"
          onClick={() => setTab('redeem')}
          style={{ borderRadius: 'var(--radius-chip)' }}
          className={`min-w-[56px] min-h-[48px] -mt-4 px-4 flex flex-col items-center justify-center shadow-md border-2 border-[var(--bg-surface)] cursor-pointer ${
            tab === 'redeem'
              ? 'bg-[var(--accent-brass)] text-white'
              : 'bg-[var(--bg-teal)] text-white'
          }`}
        >
          <QrCode className="w-5 h-5" />
          <span className="text-[11px] font-semibold leading-tight mt-0.5">{t.navRedeem}</span>
        </button>
        <MobileNavBtn
          icon={BookOpen}
          label={t.navLedgers}
          active={tab === 'ledgers'}
          onClick={() => setTab('ledgers')}
        />
        <MobileNavBtn
          icon={MoreHorizontal}
          label={t.navMore}
          active={['reports', 'portal', 'design'].includes(tab)}
          onClick={() => setMoreSheetOpen(true)}
        />
      </nav>

      {/* Mobile "More" Bottom Sheet */}
      <BottomSheet open={moreSheetOpen} onClose={() => setMoreSheetOpen(false)} title={t.navMore}>
        <div className="space-y-2">
          <Button
            variant="secondary"
            className="w-full justify-start"
            onClick={() => {
              setTab('reports');
              setMoreSheetOpen(false);
            }}
          >
            <FileBarChart2 className="w-4 h-4" />
            {t.navReports}
          </Button>
          <Button
            variant="secondary"
            className="w-full justify-start"
            onClick={() => {
              setTab('portal');
              setMoreSheetOpen(false);
            }}
          >
            <Smartphone className="w-4 h-4" />
            {t.navPortal}
          </Button>
          <Button
            variant="secondary"
            className="w-full justify-start"
            onClick={() => {
              setTab('design');
              setMoreSheetOpen(false);
            }}
          >
            <Palette className="w-4 h-4" />
            {t.navDesign}
          </Button>
          <Button
            variant="secondary"
            className="w-full justify-start"
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            {theme === 'light' ? 'Dark theme' : 'Light theme'}
          </Button>
          <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-sm">
            <div>
              <div className="font-semibold">{user.name}</div>
              <div className="text-xs text-[var(--text-muted)]">{user.role}</div>
            </div>
            <Button variant="danger" size="sm" onClick={handleLogout}>
              <LogOut className="w-4 h-4" />
              {t.logout}
            </Button>
          </div>
        </div>
      </BottomSheet>

      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'success' })}
      />
    </div>
  );
}

function MobileNavBtn({ icon: Icon, label, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-w-[56px] min-h-[44px] px-2 flex flex-col items-center justify-center text-[11px] font-medium cursor-pointer ${
        active ? 'text-[var(--bg-teal)] font-semibold' : 'text-[var(--text-muted)]'
      }`}
    >
      <Icon className="w-5 h-5 mb-0.5" />
      <span className="truncate max-w-[64px]">{label}</span>
    </button>
  );
}
