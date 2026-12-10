import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { db } from '../../db/database';
import { runRhimaVerificationSuite, TestSuiteReport } from '../../services/testSuite';
import { Logo } from '../common/Logo';
import {
  Settings,
  Moon,
  Sun,
  Shield,
  KeyRound,
  Download,
  Upload,
  RotateCcw,
  Trash2,
  CheckCircle2,
  XCircle,
  Play,
  FileCode,
  Smartphone,
  Info
} from 'lucide-react';

export const SettingsView: React.FC = () => {
  const { settings, updateSettings, showToast, triggerRefresh } = useApp();

  // Test suite execution
  const [testReport, setTestReport] = useState<TestSuiteReport | null>(null);
  const [isRunningTests, setIsRunningTests] = useState(false);

  // PIN modal
  const [showPinSetup, setShowPinSetup] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');

  // Deployment Guide Modal
  const [showAndroidGuide, setShowAndroidGuide] = useState(false);

  const handleThemeChange = (theme: 'light' | 'dark' | 'system') => {
    updateSettings({ theme });
  };

  const handleCurrencyChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (val === 'PHP') updateSettings({ currency_code: 'PHP', currency_symbol: '₱' });
    else if (val === 'USD') updateSettings({ currency_code: 'USD', currency_symbol: '$' });
    else if (val === 'EUR') updateSettings({ currency_code: 'EUR', currency_symbol: '€' });
    else if (val === 'JPY') updateSettings({ currency_code: 'JPY', currency_symbol: '¥' });
  };

  const handleDateFormatChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    updateSettings({ date_format: e.target.value as any });
  };

  const handleSavePin = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPin.length < 4) {
      showToast('PIN must be at least 4 digits', 'error');
      return;
    }
    if (newPin !== confirmPin) {
      showToast('PIN confirmation does not match', 'error');
      return;
    }

    updateSettings({ pin_enabled: true, pin_hash: newPin });
    showToast('PIN protection enabled', 'success');
    setShowPinSetup(false);
    setNewPin('');
    setConfirmPin('');
  };

  const handleDisablePin = () => {
    if (confirm('Disable PIN lock for this application?')) {
      updateSettings({ pin_enabled: false, pin_hash: undefined });
      showToast('PIN lock disabled', 'info');
    }
  };

  // Export JSON Backup
  const handleExportBackup = () => {
    const dump = db.exportDatabaseDump();
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(dump, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `rhima_backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast('Downloaded complete database backup', 'success');
  };

  // Export SQLite DDL
  const handleExportSqliteDdl = () => {
    const ddl = db.exportSqliteDdl();
    const dataStr = 'data:text/plain;charset=utf-8,' + encodeURIComponent(ddl);
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', 'rhima_sqlite_schema.sql');
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast('Downloaded SQLite schema DDL', 'success');
  };

  // Restore JSON Backup
  const handleRestoreBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const dump = JSON.parse(event.target?.result as string);
        const res = db.importDatabaseDump(dump);
        if (res.success) {
          showToast('Database restored successfully', 'success');
          triggerRefresh();
        } else {
          showToast(res.message, 'error');
        }
      } catch (err: any) {
        showToast('Failed to parse backup file: ' + err.message, 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Run Real System Verification Test Suite (Section 16)
  const handleRunVerificationSuite = async () => {
    setIsRunningTests(true);
    try {
      const report = await runRhimaVerificationSuite();
      setTestReport(report);
      if (report.failed === 0) {
        showToast(`All ${report.total} verification test scenarios passed!`, 'success');
      } else {
        showToast(`${report.failed} test scenario(s) failed`, 'error');
      }
    } catch (err: any) {
      showToast('Verification run error: ' + err.message, 'error');
    } finally {
      setIsRunningTests(false);
    }
  };

  const handleResetStarterData = () => {
    if (confirm('Reset database to clean starter records? Existing custom changes will be replaced.')) {
      db.resetToStarterData();
      showToast('Reset to clean initial starter dataset', 'success');
      triggerRefresh();
    }
  };

  const handleWipeData = () => {
    if (confirm('WARNING: Wipe all personal records? This cannot be undone.')) {
      db.wipeAllData();
      showToast('All local data wiped cleanly', 'info');
      triggerRefresh();
    }
  };

  return (
    <div className="space-y-4 pb-16">
      {/* Header */}
      <div>
        <h2 className="text-lg font-bold text-[#303B33] dark:text-[#F5F4EC]">
          Settings & Security
        </h2>
        <p className="text-xs text-[#303B33]/60 dark:text-[#F5F4EC]/60">
          Privacy, theme appearance, local backups, and system verification
        </p>
      </div>

      {/* SECTION 1: APPEARANCE & LOCALIZATION */}
      <section className="p-4 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37] space-y-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#303B33]/70 dark:text-[#F5F4EC]/70">
          Appearance & Localization
        </h3>

        {/* Theme mode */}
        <div>
          <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1.5">
            Interface Theme
          </label>
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
            {[
              { id: 'light', shortLabel: 'Light', fullLabel: 'Cream Light', icon: Sun },
              { id: 'dark', shortLabel: 'Dark', fullLabel: 'Dark Mode', icon: Moon },
              { id: 'system', shortLabel: 'System', fullLabel: 'Auto System', icon: Smartphone }
            ].map((t) => {
              const Icon = t.icon;
              const active = settings.theme === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => handleThemeChange(t.id as any)}
                  className={`py-2 px-1.5 sm:px-3 rounded-lg border text-xs font-medium flex items-center justify-center gap-1 sm:gap-1.5 transition-all ${
                    active
                      ? 'bg-[#456B57] text-[#F5F4EC] border-[#456B57] shadow-xs'
                      : 'border-[#303B33]/15 dark:border-[#F5F4EC]/15 text-[#303B33]/70 dark:text-[#F5F4EC]/70 hover:bg-[#456B57]/5'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="sm:hidden">{t.shortLabel}</span>
                  <span className="hidden sm:inline">{t.fullLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Currency & Date Format */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#303B33]/10 dark:border-[#F5F4EC]/10">
          <div>
            <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
              Primary Currency
            </label>
            <select
              value={settings.currency_code}
              onChange={handleCurrencyChange}
              className="w-full px-3 py-2 text-xs rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27]"
            >
              <option value="PHP">₱ Philippine Peso (PHP)</option>
              <option value="USD">$ US Dollar (USD)</option>
              <option value="EUR">€ Euro (EUR)</option>
              <option value="JPY">¥ Japanese Yen (JPY)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
              Date Formatting
            </label>
            <select
              value={settings.date_format}
              onChange={handleDateFormatChange}
              className="w-full px-3 py-2 text-xs rounded-lg border border-[#303B33]/20 dark:border-[#F5F4EC]/20 bg-white dark:bg-[#211E27]"
            >
              <option value="YYYY-MM-DD">YYYY-MM-DD (ISO 8601)</option>
              <option value="MM/DD/YYYY">MM/DD/YYYY</option>
              <option value="DD/MM/YYYY">DD/MM/YYYY</option>
            </select>
          </div>
        </div>
      </section>

      {/* SECTION 2: PRIVACY & ACCESS SECURITY */}
      <section className="p-4 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37] space-y-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#303B33]/70 dark:text-[#F5F4EC]/70">
          Privacy & Device Security
        </h3>

        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-[#303B33] dark:text-[#F5F4EC] block">
              Passcode PIN Lock
            </span>
            <span className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60">
              {settings.pin_enabled
                ? 'PIN protection active on launch and inactivity'
                : 'Require a secure PIN to view personal records'}
            </span>
          </div>

          {settings.pin_enabled ? (
            <button
              onClick={handleDisablePin}
              className="px-3 py-1.5 text-xs rounded-lg border border-rose-300 dark:border-rose-900 text-rose-700 dark:text-rose-400 hover:bg-rose-500/10 font-medium"
            >
              Disable PIN
            </button>
          ) : (
            <button
              onClick={() => setShowPinSetup(true)}
              className="px-3 py-1.5 text-xs rounded-lg bg-[#456B57] text-[#F5F4EC] font-medium hover:bg-[#385746]"
            >
              Setup PIN
            </button>
          )}
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-[#303B33]/10 dark:border-[#F5F4EC]/10">
          <div>
            <span className="text-xs font-semibold text-[#303B33] dark:text-[#F5F4EC] block">
              Biometric Authentication (Android)
            </span>
            <span className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60">
              Allow fingerprint or face unlock on supported Android hardware
            </span>
          </div>

          <button
            onClick={() => {
              if (!settings.pin_enabled) {
                showToast('Please enable a PIN before activating biometrics', 'error');
                return;
              }
              updateSettings({ biometric_enabled: !settings.biometric_enabled });
              showToast(
                settings.biometric_enabled ? 'Biometrics disabled' : 'Biometrics enabled for Android',
                'success'
              );
            }}
            className={`w-11 h-6 rounded-full transition-colors relative p-0.5 ${
              settings.biometric_enabled ? 'bg-[#456B57]' : 'bg-[#303B33]/20'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                settings.biometric_enabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </section>

      {/* SECTION 3: BACKUP, RESTORATION & EXPORT */}
      <section className="p-4 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37] space-y-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#303B33]/70 dark:text-[#F5F4EC]/70">
          Database Backup & Restoration
        </h3>

        <p className="text-xs text-[#303B33]/60 dark:text-[#F5F4EC]/60">
          Rhima stores everything locally on your device. Export snapshots periodically to safeguard your history.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            onClick={handleExportBackup}
            className="p-3 rounded-lg border border-[#303B33]/15 dark:border-[#F5F4EC]/15 hover:bg-[#456B57]/5 flex flex-col items-center justify-center text-center gap-1 active:scale-95"
          >
            <Download className="w-4 h-4 text-[#456B57] dark:text-[#A8BDA5]" />
            <span className="text-xs font-semibold text-[#303B33] dark:text-[#F5F4EC]">
              Export Backup
            </span>
            <span className="text-[10px] text-[#303B33]/50 dark:text-[#F5F4EC]/50">
              Full JSON Snapshot
            </span>
          </button>

          <label className="p-3 rounded-lg border border-[#303B33]/15 dark:border-[#F5F4EC]/15 hover:bg-[#456B57]/5 flex flex-col items-center justify-center text-center gap-1 cursor-pointer active:scale-95">
            <Upload className="w-4 h-4 text-[#456B57] dark:text-[#A8BDA5]" />
            <span className="text-xs font-semibold text-[#303B33] dark:text-[#F5F4EC]">
              Restore Database
            </span>
            <span className="text-[10px] text-[#303B33]/50 dark:text-[#F5F4EC]/50">
              Import from File
            </span>
            <input type="file" accept=".json" onChange={handleRestoreBackup} className="hidden" />
          </label>

          <button
            onClick={handleExportSqliteDdl}
            className="p-3 rounded-lg border border-[#303B33]/15 dark:border-[#F5F4EC]/15 hover:bg-[#456B57]/5 flex flex-col items-center justify-center text-center gap-1 active:scale-95"
          >
            <FileCode className="w-4 h-4 text-[#456B57] dark:text-[#A8BDA5]" />
            <span className="text-xs font-semibold text-[#303B33] dark:text-[#F5F4EC]">
              SQLite DDL
            </span>
            <span className="text-[10px] text-[#303B33]/50 dark:text-[#F5F4EC]/50">
              Android Studio Schema
            </span>
          </button>
        </div>
      </section>

      {/* SECTION 4: AUTOMATED VERIFICATION SUITE (Section 16) */}
      <section className="p-4 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37] space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#303B33]/70 dark:text-[#F5F4EC]/70">
              System Self-Test Verification Suite
            </h3>
            <p className="text-xs text-[#303B33]/60 dark:text-[#F5F4EC]/60 mt-0.5">
              Execute live assertions against inventory math, partial loans, double-counting, and return invariants
            </p>
          </div>

          <button
            onClick={handleRunVerificationSuite}
            disabled={isRunningTests}
            className="px-3.5 py-1.5 rounded-lg bg-[#456B57] hover:bg-[#385746] text-[#F5F4EC] text-xs font-medium shadow-xs flex items-center gap-1.5 active:scale-95 disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{isRunningTests ? 'Executing...' : 'Run Self-Tests'}</span>
          </button>
        </div>

        {testReport && (
          <div className="mt-3 p-3.5 rounded-xl bg-[#FCFBF7] dark:bg-[#211E27] border border-[#303B33]/10 dark:border-[#F5F4EC]/10 text-xs space-y-2">
            <div className="flex items-center justify-between font-mono text-[11px] pb-2 border-b border-[#303B33]/10 dark:border-[#F5F4EC]/10">
              <span>
                Executed {testReport.total} test scenarios at {new Date(testReport.timestamp).toLocaleTimeString()}
              </span>
              <span className={testReport.failed === 0 ? 'text-emerald-600 font-bold' : 'text-rose-600 font-bold'}>
                {testReport.passed}/{testReport.total} PASSED
              </span>
            </div>

            <div className="space-y-1.5">
              {testReport.results.map((res, i) => (
                <div
                  key={i}
                  className="p-2 rounded-lg bg-white dark:bg-[#302A37] border border-[#303B33]/10 dark:border-[#F5F4EC]/10 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      {res.passed ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                      )}
                      <span className="font-semibold text-[#303B33] dark:text-[#F5F4EC]">
                        {res.suite} · {res.name}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 mt-0.5 ml-5">
                      {res.message}
                    </p>
                  </div>
                  <span className="font-mono text-[10px] text-[#303B33]/40 shrink-0">
                    {res.durationMs}ms
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* SECTION 5: ANDROID STUDIO & CAPACITOR DEPLOYMENT GUIDE */}
      <section className="p-4 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37] space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-[#456B57] dark:text-[#A8BDA5]" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#303B33]/70 dark:text-[#F5F4EC]/70">
              Android Studio Deployment Ready
            </h3>
          </div>
          <button
            onClick={() => setShowAndroidGuide(true)}
            className="text-xs text-[#456B57] dark:text-[#A8BDA5] font-medium hover:underline flex items-center gap-1"
          >
            <Info className="w-3.5 h-3.5" />
            <span>Instructions</span>
          </button>
        </div>

        <p className="text-xs text-[#303B33]/60 dark:text-[#F5F4EC]/60">
          Configured with <span className="font-mono font-semibold">capacitor.config.ts</span>, Android scheme, Local Notifications, Camera, and SQLite offline persistence.
        </p>
      </section>

      {/* SECTION 6: DANGER ZONE */}
      <section className="p-4 rounded-xl border border-rose-200 dark:border-rose-950/40 bg-rose-50/30 dark:bg-rose-950/10 space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-rose-800 dark:text-rose-400">
          Database Reset & Data Wipe
        </h3>

        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-[#303B33] dark:text-[#F5F4EC] block">
              Reset to Clean Starter Records
            </span>
            <span className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60">
              Populates realistic initial personal items and demo loan ledger
            </span>
          </div>
          <button
            onClick={handleResetStarterData}
            className="px-3 py-1.5 text-xs rounded-lg border border-[#303B33]/20 hover:bg-[#303B33]/5 font-medium"
          >
            Reset Starter
          </button>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-rose-200 dark:border-rose-900/30">
          <div>
            <span className="text-xs font-semibold text-rose-700 dark:text-rose-400 block">
              Wipe All Local Data
            </span>
            <span className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60">
              Permanently purges all items, payments, documents, and people
            </span>
          </div>
          <button
            onClick={handleWipeData}
            className="px-3 py-1.5 text-xs rounded-lg bg-rose-700 hover:bg-rose-800 text-white font-medium"
          >
            Wipe Everything
          </button>
        </div>
      </section>

      {/* SECTION 7: ABOUT RHIMA */}
      <section className="p-4 rounded-xl border border-[#303B33]/10 dark:border-[#F5F4EC]/10 bg-white dark:bg-[#302A37] space-y-3">
        <div className="flex items-center justify-between">
          <Logo size="md" />
          <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[#456B57]/10 dark:bg-[#456B57]/20 text-[#456B57] dark:text-[#A8BDA5] font-semibold">
            v1.0.0
          </span>
        </div>
        <p className="text-xs text-[#303B33]/70 dark:text-[#F5F4EC]/70">
          Private, offline-first personal recordkeeping to organize possessions, track money, manage borrowing and lending, and store critical documents.
        </p>
        <div className="pt-2 border-t border-[#303B33]/10 dark:border-[#F5F4EC]/10 flex items-center justify-between text-[11px] text-[#303B33]/50 dark:text-[#F5F4EC]/50">
          <span>Zero cloud dependency · 100% private</span>
          <span className="font-mono">Capacitor Android</span>
        </div>
      </section>

      {/* PIN Setup Modal */}
      {showPinSetup && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FCFBF7] dark:bg-[#302A37] rounded-2xl max-w-xs w-full p-5 shadow-2xl border border-[#303B33]/15">
            <h3 className="text-sm font-bold text-[#303B33] dark:text-[#F5F4EC] mb-1">
              Configure App PIN
            </h3>
            <p className="text-[11px] text-[#303B33]/60 dark:text-[#F5F4EC]/60 mb-4">
              Enter a 4-digit numeric code to protect your local records.
            </p>

            <form onSubmit={handleSavePin} className="space-y-3">
              <div>
                <label className="block text-[11px] font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                  New 4-digit PIN
                </label>
                <input
                  type="password"
                  maxLength={6}
                  required
                  placeholder="••••"
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                  className="w-full text-center text-lg tracking-widest px-3 py-2 rounded-lg border border-[#303B33]/20 bg-white dark:bg-[#211E27]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#303B33]/80 dark:text-[#F5F4EC]/80 mb-1">
                  Confirm PIN
                </label>
                <input
                  type="password"
                  maxLength={6}
                  required
                  placeholder="••••"
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                  className="w-full text-center text-lg tracking-widest px-3 py-2 rounded-lg border border-[#303B33]/20 bg-white dark:bg-[#211E27]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPinSetup(false)}
                  className="px-3 py-1.5 text-xs rounded-lg hover:bg-[#456B57]/10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs rounded-lg bg-[#456B57] text-[#F5F4EC] font-medium"
                >
                  Enable PIN
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Android Deployment Guide Modal */}
      {showAndroidGuide && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FCFBF7] dark:bg-[#302A37] rounded-2xl max-w-lg w-full p-5 shadow-2xl border border-[#303B33]/15 max-h-[85vh] overflow-y-auto text-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#303B33]/10">
              <h3 className="text-sm font-bold text-[#303B33] dark:text-[#F5F4EC]">
                Android Studio Deployment Steps
              </h3>
              <button onClick={() => setShowAndroidGuide(false)} className="text-[#303B33]/60">
                ✕
              </button>
            </div>

            <p className="text-[#303B33]/70 dark:text-[#F5F4EC]/70">
              Rhima is designed for zero-cloud, 100% offline-first execution and exports directly to native Android using Capacitor.
            </p>

            <div className="space-y-2 font-mono text-[11px] bg-[#211E27] text-[#F5F4EC] p-3 rounded-xl overflow-x-auto">
              <p className="text-emerald-400"># 1. Build the production web bundle</p>
              <p>npm run build</p>
              <p className="text-emerald-400 mt-2"># 2. Add Android platform</p>
              <p>npx cap add android</p>
              <p className="text-emerald-400 mt-2"># 3. Sync native plugins & configs</p>
              <p>npx cap sync</p>
              <p className="text-emerald-400 mt-2"># 4. Open project in Android Studio</p>
              <p>npx cap open android</p>
            </div>

            <div className="space-y-1.5 text-[#303B33]/80 dark:text-[#F5F4EC]/80">
              <p className="font-semibold text-[#456B57] dark:text-[#A8BDA5]">Native Capabilities Included:</p>
              <ul className="list-disc pl-4 space-y-1 text-[11px]">
                <li><span className="font-semibold">Capacitor Camera</span> for snapping photos of items, receipts, and condition reports.</li>
                <li><span className="font-semibold">Capacitor Local Notifications</span> for reminder alarms without push servers.</li>
                <li><span className="font-semibold">Offline SQLite Schema</span> initialized from <code className="font-mono text-[10px]">SQLITE_SCHEMA_DDL</code>.</li>
                <li><span className="font-semibold">Zero Cloud Dependency</span>: No Google Sign-in, Firebase, or external API keys required.</li>
              </ul>
            </div>

            <button
              onClick={() => setShowAndroidGuide(false)}
              className="w-full mt-2 py-2 rounded-lg bg-[#456B57] text-[#F5F4EC] font-medium"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
