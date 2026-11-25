/**
 * Quick-Log Modal - Dual Form System (Spending & Income)
 * Two completely separate forms with toggle. Spending drives habit tracking,
 * Income is reference data only.
 */
'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { apiClient } from '@/lib/api';
import { setLastImportSummary } from '@/lib/use-transactions';
import { INCOME_SOURCES, SPENDING_TYPES, EXPENSE_CATEGORY_NAMES } from '@/lib/timeline/behaviour';
import { colors, typography, spacing, borderRadius, shadows } from '@/lib/theme';
import { categoryIcon, Glyph } from '@/components/ui';
import { AlertCircle, Check, X as XIcon } from 'lucide-react';

interface QuickLogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  categories?: CategoryOption[];
  categoriesLoading?: boolean;
}

interface CategoryOption {
  id: number;
  name: string;
  icon?: string;
  color?: string;
}

// Spending presets in KES
const PRESET_AMOUNTS = [5, 10, 20, 50, 100, 200, 500];

// Spending categories (icons are tabler icons prefixed with ti-)
const SPENDING_CATEGORIES = EXPENSE_CATEGORY_NAMES.map((name) => {
  const icons: Record<string, string> = {
    Transport: 'ti-bus',
    Food: 'ti-bowl',
    Airtime: 'ti-device-mobile',
    Household: 'ti-home',
    Health: 'ti-heart',
    Shopping: 'ti-shopping-bag',
    Entertainment: 'ti-movie',
    Other: 'ti-dots',
  };
  return { name, icon: icons[name] || 'ti-dots' };
});

// Income sources use shared constants from behaviour.ts
export function QuickLog({ isOpen, onClose, onSuccess, categories = [], categoriesLoading = false }: QuickLogProps) {
  const [mode, setMode] = useState<'spending' | 'income' | 'import'>('spending');
  const [amount, setAmount] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState('');
  const [showCustomInput, setShowCustomInput] = useState(false);
  
  // Spending form state
  const [spendingCategory, setSpendingCategory] = useState<CategoryOption | null>(null);
  const [spendingType, setSpendingType] = useState<string | null>(null);
  const [spendingNote, setSpendingNote] = useState('');
  
  // Income form state
  const [incomeSource, setIncomeSource] = useState<string | null>(null);
  
  const [isLogging, setIsLogging] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState('');
  const [pendingImportFile, setPendingImportFile] = useState<File | null>(null);
  const [importPasswordRequired, setImportPasswordRequired] = useState(false);
  const [importPasswordHint, setImportPasswordHint] = useState('');
  const [statementPassword, setStatementPassword] = useState('');
  const [importSummary, setImportSummary] = useState<{
    message: string;
    needsReview: number;
    outcome: 'imported' | 'failed' | 'duplicate' | 'no_new_rows';
    status: 'success' | 'error' | 'warning';
    headline: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mountedRef = useRef(false);

  const spendingCategories = useMemo(() => {
    // Fix issue 6: memoize backend categories so Quick-Log validation is stable on first open.
    const allowedNames = new Set(SPENDING_CATEGORIES.map(category => category.name));
    return categories.filter(category => allowedNames.has(category.name));
  }, [categories]);

  // Validation
  const canSubmitSpending = !!amount && amount > 0 && !!spendingCategory && !!spendingType && !categoriesLoading;
  const canSubmitIncome = !!amount && amount > 0 && !!incomeSource;
  const canSubmit = mode === 'spending' ? canSubmitSpending : canSubmitIncome;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  if (!isOpen) return null;

  const handleAmountSelect = (val: number) => {
    setAmount(val);
    setShowCustomInput(false);
    setCustomAmount('');
  };

  const handleCustomAmount = () => {
    if (customAmount && Number(customAmount) > 0) {
      setAmount(Number(customAmount));
      setShowCustomInput(false);
      setCustomAmount('');
    }
  };

  const handleCustomAmountChange = (value: string) => {
    const numericValue = value.replace(/[^\d.]/g, '');
    const parts = numericValue.split('.');
    setCustomAmount(parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : numericValue);
  };

  const getLocalDateTimeParts = () => {
    // Fix issue 5: capture the exact local entry date and time when the user taps log.
    const now = new Date();
    const pad = (value: number) => String(value).padStart(2, '0');
    return {
      date: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
      time: `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`,
    };
  };

  const resetForm = () => {
    setAmount(null);
    setCustomAmount('');
    setShowCustomInput(false);
    setSpendingCategory(null);
    setSpendingType(null);
    setSpendingNote('');
    setIncomeSource(null);
    setErrorMessage('');
    setImportError('');
    setImportSummary(null);
    setPendingImportFile(null);
    setImportPasswordRequired(false);
    setImportPasswordHint('');
    setStatementPassword('');
  };

  const getImportHeadline = (
    outcome: 'imported' | 'failed' | 'duplicate' | 'no_new_rows'
  ) => {
    switch (outcome) {
      case 'imported':
        return 'Imported';
      case 'no_new_rows':
        return 'Already in timeline';
      case 'duplicate':
        return 'Already imported';
      case 'failed':
      default:
        return 'Import failed';
    }
  };

  const getImportStatus = (
    outcome: 'imported' | 'failed' | 'duplicate' | 'no_new_rows'
  ): 'success' | 'error' | 'warning' => {
    if (outcome === 'imported') return 'success';
    if (outcome === 'failed') return 'error';
    return 'warning';
  };

  const applyImportResponse = (response: { data: Record<string, unknown> }) => {
    const outcome = (response.data.outcome || 'imported') as
      | 'imported'
      | 'failed'
      | 'duplicate'
      | 'no_new_rows';
    const summary = {
      created: (response.data.created ?? response.data.added ?? 0) as number,
      enriched: (response.data.enriched ?? response.data.matched_existing ?? 0) as number,
      skipped: (response.data.skipped || 0) as number,
      needs_review: (response.data.needs_review ?? 0) as number,
      added: (response.data.added ?? response.data.created ?? 0) as number,
      matched_existing: (response.data.matched_existing ?? response.data.enriched ?? 0) as number,
      processed: response.data.processed as number | undefined,
      message: (response.data.message || '') as string,
      outcome,
    };
    setImportSummary({
      message: summary.message,
      needsReview: summary.needs_review,
      outcome,
      status: getImportStatus(outcome),
      headline: getImportHeadline(outcome),
    });
    setLastImportSummary(summary);
    setImportPasswordRequired(false);
    setPendingImportFile(null);
    setStatementPassword('');
    if (onSuccess) {
      onSuccess();
    }
  };

  const runStatementImport = async (file: File, password?: string) => {
    const response = await apiClient.uploadStatement(file, password);
    applyImportResponse(response);
  };

  const handleImportFailure = (error: any) => {
    const data = error.response?.data;
    const status = error.response?.status;
    const isExpectedFailure = status === 422 || status === 409 || data?.outcome === 'duplicate';
    if (!isExpectedFailure) {
      console.error('Statement import failed', error);
    }
    if (data?.outcome === 'duplicate') {
      const message = (data.error || data.errors?.[0] || 'This statement was already imported.') as string;
      setImportSummary({
        message,
        needsReview: 0,
        outcome: 'duplicate',
        status: 'warning',
        headline: 'Already imported',
      });
      setImportError('');
      setImportPasswordRequired(false);
      setPendingImportFile(null);
      setStatementPassword('');
      return;
    }
    if (data?.requires_password) {
      setImportPasswordRequired(true);
      setImportPasswordHint(
        data.password_hint ||
          'This statement is protected. Enter the password used to open the file.'
      );
      const passwordError =
        typeof data.error === 'string' && data.error.includes('Incorrect')
          ? 'Incorrect password. Try again with your ID number.'
          : (data.error as string) || '';
      setImportError(passwordError);
      return;
    }
    const apiErrors = data?.errors;
    const failureMessage = Array.isArray(apiErrors) && apiErrors.length > 0
      ? apiErrors[0]
      : data?.error || 'Import failed. Check your file and try again.';
    setImportSummary({
      message: failureMessage,
      needsReview: 0,
      outcome: 'failed',
      status: 'error',
      headline: 'Import failed',
    });
    setImportError(failureMessage);
  };

  const handleModeSwitch = (newMode: 'spending' | 'income' | 'import') => {
    setMode(newMode);
    resetForm();
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || isImporting) return;

    setImportError('');
    setImportSummary(null);
    setImportPasswordRequired(false);
    setImportPasswordHint('');
    setStatementPassword('');
    setPendingImportFile(file);
    setIsImporting(true);
    try {
      await runStatementImport(file);
    } catch (error: any) {
      handleImportFailure(error);
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handlePasswordUnlock = async () => {
    if (!pendingImportFile || !statementPassword.trim() || isImporting) return;
    setImportError('');
    setImportSummary(null);
    setIsImporting(true);
    try {
      await runStatementImport(pendingImportFile, statementPassword.trim());
    } catch (error: any) {
      handleImportFailure(error);
    } finally {
      setIsImporting(false);
      setStatementPassword('');
    }
  };

  const handleLog = async () => {
    if (!amount || amount <= 0) return;

    setIsAnimating(true);
    setIsLogging(true);
    setErrorMessage('');

    try {
      const localDateTime = getLocalDateTimeParts();
      const payload: any = {
        amount: amount,
        transaction_type: mode,
        description: mode === 'spending' ? spendingCategory?.name : incomeSource,
        date: localDateTime.date,
        time: localDateTime.time,
        notes: spendingNote,
      };

      if (mode === 'spending') {
        payload.category = spendingCategory?.id;
        payload.spending_type = spendingType;
      } else if (mode === 'income') {
        const sourceLabel = INCOME_SOURCES.find(s => s.value === incomeSource)?.name ?? incomeSource;
        payload.description = sourceLabel;
        payload.income_source = incomeSource;
      }

      await apiClient.createTransaction(payload);

      setTimeout(() => {
        if (!mountedRef.current) return;
        setIsAnimating(false);
        setTimeout(() => {
          if (!mountedRef.current) return;
          resetForm();
          onClose();
          if (onSuccess) {
            onSuccess();
          }
        }, 200);
      }, 300);
    } catch (error: any) {
      console.error('QuickLog submission failed', error.response?.data || error);
      setIsAnimating(false);
      setErrorMessage('Something went wrong. Tap to try again.');
    } finally {
      setIsLogging(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center sm:justify-center sm:p-6"
      onClick={onClose}
      role="presentation"
      style={{
        backgroundColor: colors.overlay,
        animation: 'overlayFade 200ms ease-out',
      }}
    >
      {/* Modal Sheet */}
      <div
        className="w-full overflow-y-auto sm:max-w-[560px] sm:!rounded-2xl"
        role="dialog"
        aria-modal="true"
        aria-label="Log a move"
        onClick={(e) => e.stopPropagation()}
        style={{
          borderRadius: `${borderRadius.xl} ${borderRadius.xl} 0 0`,
          backgroundColor: colors.surfaceElevated,
          border: `1px solid ${colors.border}`,
          boxShadow: shadows.modal,
          maxHeight: '88vh',
          animation: 'modalSlideUp 320ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <style>{`
          @keyframes modalSlideUp {
            from { transform: translateY(32px); opacity: 0; }
            to { transform: translateY(0); opacity: 1; }
          }
          @keyframes overlayFade {
            from { opacity: 0; }
            to { opacity: 1; }
          }
          @keyframes logConfirmation {
            0% { transform: scale(0.98); }
            50% { transform: scale(1.02); }
            100% { transform: scale(1); }
          }
          @keyframes pulseDot {
            0%, 100% { opacity: 0.35; transform: scale(0.85); }
            50% { opacity: 1; transform: scale(1); }
          }
          .log-confirm {
            animation: logConfirmation 300ms ease-in-out;
          }
          .tabler-icon {
            display: inline-block;
            font-weight: bold;
            font-size: 20px;
          }
        `}</style>

        <div style={{ padding: spacing.lg }}>
          {/* Handle Bar */}
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}>
            <div
              style={{
                width: '40px',
                height: '4px',
                borderRadius: '2px',
                backgroundColor: colors.textSecondary,
                opacity: 0.5,
              }}
            />
          </div>

          {/* Mode Toggle */}
          <div style={{ display: 'flex', gap: spacing.xs, marginBottom: spacing.md }}>
            {([
              { id: 'spending' as const, label: 'Spending' },
              { id: 'income' as const, label: 'Income' },
              { id: 'import' as const, label: 'Statement' },
            ]).map(tab => (
              <button
                key={tab.id}
                onClick={() => handleModeSwitch(tab.id)}
                style={{
                  flex: 1,
                  height: '48px',
                  borderRadius: borderRadius.button,
                  border: 'none',
                  backgroundColor: mode === tab.id ? colors.fillPrimary : colors.fillSecondary,
                  color: mode === tab.id ? colors.textOnPrimary : colors.textOnSecondary,
                  fontFamily: typography.fontFamily.body,
                  fontSize: tab.id === 'import' ? '13px' : '14px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  transition: 'all 150ms ease',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {mode === 'import' ? (
            <div style={{ padding: `0 ${spacing.sm} ${spacing.lg}` }}>
              <div
                style={{
                  fontFamily: typography.fontFamily.body,
                  fontSize: '14px',
                  fontWeight: 500,
                  color: colors.textPrimary,
                  marginBottom: spacing.xs,
                }}
              >
                Import Statement
              </div>
              <div
                style={{
                  fontFamily: typography.fontFamily.body,
                  fontSize: '12px',
                  color: colors.textSecondary,
                  lineHeight: 1.5,
                  marginBottom: spacing.md,
                }}
              >
                Supports CSV, Excel (.xlsx, .xlsm, .xls), and PDF from M-PESA. Protected files use your ID number as the password.
              </div>
              {importSummary ? (
                <div
                  style={{
                    backgroundColor:
                      importSummary.status === 'success'
                        ? colors.accentSurface
                        : importSummary.status === 'error'
                          ? colors.statusErrorSurface
                          : colors.surface,
                    borderRadius: borderRadius.lg,
                    padding: spacing.md,
                    marginBottom: spacing.md,
                    border:
                      importSummary.status === 'error'
                        ? `1px solid ${colors.statusError}`
                        : importSummary.status === 'warning'
                          ? `1px solid ${colors.border}`
                          : 'none',
                  }}
                >
                  <div
                    style={{
                      fontSize: 20,
                      color:
                        importSummary.status === 'success'
                          ? colors.accent
                          : importSummary.status === 'error'
                            ? colors.statusError
                            : colors.textSecondary,
                      marginBottom: spacing.xs,
                    }}
                  >
                    {importSummary.status === 'success' ? <Check size={16} aria-hidden /> : importSummary.status === 'error' ? <XIcon size={16} aria-hidden /> : <AlertCircle size={16} aria-hidden />}
                  </div>
                  <div
                    style={{
                      fontFamily: typography.fontFamily.body,
                      fontSize: '16px',
                      fontWeight: 600,
                      color: colors.textPrimary,
                      marginBottom: spacing.xs,
                    }}
                  >
                    {importSummary.headline}
                  </div>
                  <div
                    style={{
                      fontFamily: typography.fontFamily.body,
                      fontSize: '14px',
                      color: colors.textPrimary,
                    }}
                  >
                    {importSummary.message}
                  </div>
                  {importSummary.needsReview > 0 && (
                    <div
                      style={{
                        fontFamily: typography.fontFamily.body,
                        fontSize: '13px',
                        color: colors.textSecondary,
                        marginTop: spacing.xs,
                      }}
                    >
                      {importSummary.needsReview} still need review
                    </div>
                  )}
                  <button
                    onClick={() => {
                      resetForm();
                      onClose();
                    }}
                    style={{
                      width: '100%',
                      height: '48px',
                      marginTop: spacing.md,
                      borderRadius: borderRadius.button,
                      border: 'none',
                      backgroundColor: colors.fillPrimary,
                      color: colors.textOnPrimary,
                      fontFamily: typography.fontFamily.body,
                      fontSize: '14px',
                      fontWeight: 500,
                      cursor: 'pointer',
                    }}
                  >
                    done
                  </button>
                </div>
              ) : importPasswordRequired && pendingImportFile ? (
                <>
                  <p
                    style={{
                      fontFamily: typography.fontFamily.body,
                      fontSize: '13px',
                      color: colors.textSecondary,
                      marginBottom: spacing.sm,
                      lineHeight: 1.5,
                    }}
                  >
                    {importPasswordHint}
                  </p>
                  <input
                    type="password"
                    value={statementPassword ?? ''}
                    onChange={(e) => setStatementPassword(e.target.value)}
                    placeholder="statement password"
                    autoComplete="off"
                    style={{
                      width: '100%',
                      height: '48px',
                      marginBottom: spacing.sm,
                      padding: `0 ${spacing.sm}`,
                      borderRadius: borderRadius.button,
                      border: `1px solid ${colors.border}`,
                      fontFamily: typography.fontFamily.body,
                      fontSize: '14px',
                      color: colors.textPrimary,
                      backgroundColor: colors.surface,
                    }}
                  />
                  <button
                    onClick={handlePasswordUnlock}
                    disabled={isImporting || !statementPassword.trim()}
                    style={{
                      width: '100%',
                      height: '52px',
                      backgroundColor: colors.fillPrimary,
                      border: 'none',
                      borderRadius: borderRadius.button,
                      fontFamily: typography.fontFamily.body,
                      fontSize: '14px',
                      fontWeight: 500,
                      color: colors.textOnPrimary,
                      cursor: isImporting ? 'wait' : 'pointer',
                      opacity: isImporting ? 0.85 : 1,
                      marginBottom: spacing.xs,
                    }}
                  >
                    {isImporting ? 'unlocking...' : 'unlock & import'}
                  </button>
                  <button
                    onClick={() => {
                      setImportPasswordRequired(false);
                      setPendingImportFile(null);
                      setStatementPassword('');
                      setImportError('');
                    }}
                    disabled={isImporting}
                    style={{
                      width: '100%',
                      height: '44px',
                      backgroundColor: 'transparent',
                      border: `1px solid ${colors.border}`,
                      borderRadius: borderRadius.button,
                      fontFamily: typography.fontFamily.body,
                      fontSize: '13px',
                      color: colors.textSecondary,
                      cursor: 'pointer',
                    }}
                  >
                    choose a different file
                  </button>
                  {importError && (
                    <div
                      style={{
                        fontFamily: typography.fontFamily.body,
                        fontSize: '13px',
                        color: colors.statusError,
                        marginTop: spacing.xs,
                        textAlign: 'center',
                        backgroundColor: colors.statusErrorSurface,
                        padding: spacing.xs,
                        borderRadius: borderRadius.md,
                      }}
                    >
                      {importError}
                    </div>
                  )}
                </>
              ) : (
                <>
                  <p
                    style={{
                      fontFamily: typography.fontFamily.body,
                      fontSize: '12px',
                      color: colors.textSecondary,
                      marginBottom: spacing.sm,
                      lineHeight: 1.5,
                      textAlign: 'center',
                    }}
                  >
                    Upload CSV, Excel (.xlsx, .xls, .csv), or PDF from M-PESA. Use your ID number to unlock protected statements.
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,.txt,.xlsx,.xlsm,.xls,.pdf"
                    onChange={handleFileUpload}
                    style={{ display: 'none' }}
                  />
                  <button
                    onClick={() => !isImporting && fileInputRef.current?.click()}
                    disabled={isImporting}
                    style={{
                      width: '100%',
                      height: '52px',
                      backgroundColor: colors.fillPrimary,
                      border: 'none',
                      borderRadius: borderRadius.button,
                      fontFamily: typography.fontFamily.body,
                      fontSize: '14px',
                      fontWeight: 500,
                      color: colors.textOnPrimary,
                      cursor: isImporting ? 'wait' : 'pointer',
                      opacity: isImporting ? 0.85 : 1,
                    }}
                  >
                    {isImporting ? 'importing...' : 'choose statement file'}
                  </button>
                  <a
                    href={apiClient.sampleStatementUrl()}
                    download
                    style={{
                      display: 'block',
                      marginTop: spacing.sm,
                      fontFamily: typography.fontFamily.body,
                      fontSize: '12px',
                      color: colors.textSecondary,
                      textAlign: 'center',
                      textDecoration: 'underline',
                    }}
                  >
                    no statement handy? download a made-up sample
                  </a>
                  {importError && (
                    <div
                      style={{
                        fontFamily: typography.fontFamily.body,
                        fontSize: '13px',
                        color: colors.statusError,
                        marginTop: spacing.xs,
                        textAlign: 'center',
                        backgroundColor: colors.statusErrorSurface,
                        padding: spacing.xs,
                        borderRadius: borderRadius.sm,
                      }}
                    >
                      {importError}
                    </div>
                  )}
                </>
              )}
            </div>
          ) : (
            <>
          {/* Amount Display */}
          <div style={{ textAlign: 'center', marginBottom: spacing.md }}>
            <div
              style={{
                fontFamily: typography.fontFamily.brand,
                fontSize: typography.fontSize.heroNumber,
                color: colors.textPrimary,
                marginBottom: '8px',
              }}
            >
              <span style={{ fontFamily: typography.fontFamily.body, fontSize: '14px', color: colors.textSecondary }}>
                KES{' '}
              </span>
              {amount || '0'}
            </div>
          </div>

          {/* Amount Preset Buttons */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: spacing.xs,
              padding: `0 ${spacing.sm}`,
              marginBottom: spacing.md,
            }}
          >
            {PRESET_AMOUNTS.map((preset) => (
              <button
                key={preset}
                onClick={() => handleAmountSelect(preset)}
                style={{
                  height: '52px',
                  borderRadius: borderRadius.button,
                  backgroundColor: amount === preset ? colors.fillPrimary : colors.fillSecondary,
                  color: amount === preset ? colors.textOnPrimary : colors.textOnSecondary,
                  fontFamily: typography.fontFamily.body,
                  fontSize: '15px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  transition: `all 150ms ease`,
                  transform: 'scale(1)',
                }}
                onMouseDown={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.transform = 'scale(0.97)';
                }}
                onMouseUp={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1)';
                }}
              >
                {preset}
              </button>
            ))}
            {/* Custom Button */}
            <button
              onClick={() => setShowCustomInput(!showCustomInput)}
              style={{
                height: '52px',
                borderRadius: borderRadius.button,
                border: showCustomInput ? 'none' : `1px solid ${colors.border}`,
                backgroundColor: showCustomInput ? colors.fillPrimary : colors.fillSecondary,
                color: showCustomInput ? colors.textOnPrimary : colors.textOnSecondary,
                fontFamily: typography.fontFamily.body,
                fontSize: '13px',
                fontWeight: 500,
                cursor: 'pointer',
                transition: `all 150ms ease`,
              }}
            >
              + other
            </button>
          </div>

          {/* Custom Amount Input */}
          {showCustomInput && (
            <div style={{ display: 'flex', gap: spacing.xs, padding: `0 ${spacing.sm} ${spacing.md}` }}>
              <input
                type="text"
                inputMode="numeric"
                value={customAmount ?? ''}
                onChange={(e) => handleCustomAmountChange(e.target.value)}
                placeholder="enter amount"
                style={{
                  flex: 1,
                  height: '48px',
                  borderRadius: borderRadius.input,
                  border: `1px solid ${colors.border}`,
                  backgroundColor: colors.surfaceInset,
                  fontFamily: typography.fontFamily.body,
                  fontSize: '14px',
                  color: colors.textPrimary,
                  padding: '12px 16px',
                  outline: 'none',
                }}
              />
              <button
                onClick={handleCustomAmount}
                style={{
                  height: '36px',
                  padding: `0 ${spacing.xs}`,
                  borderRadius: '18px',
                  border: 'none',
                  backgroundColor: colors.accent,
                  color: colors.textPrimary,
                  fontFamily: typography.fontFamily.body,
                  fontSize: '13px',
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                set
              </button>
            </div>
          )}

          {/* Spending Form Fields */}
          {mode === 'spending' && (
            <>
              {/* Category Section */}
              <div style={{ marginBottom: spacing.md, padding: `0 ${spacing.sm}` }}>
                <label
                  style={{
                    display: 'block',
                    fontFamily: typography.fontFamily.body,
                    fontSize: typography.fontSize.micro,
                    fontWeight: typography.fontWeight.regular,
                    color: colors.textPrimary,
                    textTransform: 'uppercase',
                    letterSpacing: '0.8px',
                    marginBottom: '10px',
                  }}
                >
                  where did it go?
                </label>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: spacing.xs,
                  }}
                >
                  {categoriesLoading ? (
                    <div
                      style={{
                        gridColumn: '1 / -1',
                        minHeight: '72px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: spacing.xs,
                      }}
                    >
                      {[0, 1, 2].map(dot => (
                        <span
                          key={dot}
                          style={{
                            width: '6px',
                            height: '6px',
                            borderRadius: '50%',
                            backgroundColor: colors.accent,
                            animation: `pulseDot 900ms ease-in-out ${dot * 120}ms infinite`,
                          }}
                        />
                      ))}
                    </div>
                  ) : spendingCategories.map((cat) => (
                    <button
                      key={cat.name}
                      onClick={() => setSpendingCategory(cat)}
                      style={{
                        height: '72px',
                        borderRadius: borderRadius.card,
                        border: spendingCategory?.id === cat.id ? 'none' : `1px solid ${colors.border}`,
                        backgroundColor: spendingCategory?.id === cat.id ? colors.fillPrimary : colors.fillSecondary,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        cursor: 'pointer',
                        padding: '8px',
                      }}
                    >
                      <div
                        style={{
                          fontSize: '20px',
                          color: spendingCategory?.id === cat.id ? colors.textOnPrimary : colors.textOnSecondary,
                        }}
                      >
                        {(() => { const Icon = categoryIcon(cat.name); return <Icon size={20} strokeWidth={1.75} aria-hidden />; })()}
                      </div>
                      <div
                        style={{
                          fontFamily: typography.fontFamily.body,
                          fontSize: typography.fontSize.micro,
                          fontWeight: 500,
                          color: spendingCategory?.id === cat.id ? colors.textOnPrimary : colors.textOnSecondary,
                        }}
                      >
                        {cat.name}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Spending Type Section */}
              <div style={{ marginBottom: spacing.md, padding: `0 ${spacing.sm}` }}>
                <label
                  style={{
                    display: 'block',
                    fontFamily: typography.fontFamily.body,
                    fontSize: typography.fontSize.micro,
                    fontWeight: typography.fontWeight.regular,
                    color: colors.textPrimary,
                    textTransform: 'uppercase',
                    letterSpacing: '0.8px',
                    marginBottom: '10px',
                  }}
                >
                  what kind of spend?
                </label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
                  {SPENDING_TYPES.map((type) => (
                    <button
                      key={type.label}
                      onClick={() => setSpendingType(type.value)}
                      style={{
                        height: '52px',
                        borderRadius: '14px',
                        border: spendingType === type.value ? 'none' : `1px solid ${colors.border}`,
                        backgroundColor: spendingType === type.value ? colors.fillPrimary : colors.fillSecondary,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        padding: `0 ${spacing.sm}`,
                        cursor: 'pointer',
                      }}
                    >
                      <div
                        style={{
                          fontSize: '20px',
                          color: spendingType === type.value ? colors.textOnPrimary : colors.textOnSecondary,
                        }}
                      >
                        <Glyph name={type.icon} size={20} />
                      </div>
                      <div style={{ flex: 1, textAlign: 'left' }}>
                        <div
                          style={{
                            fontFamily: typography.fontFamily.body,
                            fontSize: '14px',
                            fontWeight: 500,
                            color: spendingType === type.value ? colors.textOnPrimary : colors.textOnSecondary,
                          }}
                        >
                          {type.label}
                        </div>
                      </div>
                      <div
                        style={{
                          fontFamily: typography.fontFamily.body,
                          fontSize: typography.fontSize.micro,
                          color: spendingType === type.value ? colors.textSecondaryOnDark : colors.textSecondary,
                        }}
                      >
                        {type.description}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Note Field */}
              <div style={{ marginBottom: spacing.md, padding: `0 ${spacing.sm}` }}>
                <input
                  type="text"
                  value={spendingNote ?? ''}
                  onChange={(e) => setSpendingNote(e.target.value)}
                  placeholder="add a note (optional)"
                  style={{
                    width: 'calc(100% - 32px)',
                    height: '44px',
                    borderRadius: borderRadius.input,
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.surfaceInset,
                    fontFamily: typography.fontFamily.body,
                    fontSize: '13px',
                    color: colors.textPrimary,
                    padding: '0 16px',
                    outline: 'none',
                  }}
                />
              </div>
            </>
          )}

          {/* Income Form Fields */}
          {mode === 'income' && (
            <>
              {/* Income Source Section */}
              <div style={{ marginBottom: spacing.md, padding: `0 ${spacing.sm}` }}>
                <label
                  style={{
                    display: 'block',
                    fontFamily: typography.fontFamily.body,
                    fontSize: typography.fontSize.micro,
                    fontWeight: typography.fontWeight.regular,
                    color: colors.textPrimary,
                    textTransform: 'uppercase',
                    letterSpacing: '0.8px',
                    marginBottom: '10px',
                  }}
                >
                  where is it from?
                </label>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: spacing.xs,
                  }}
                >
                  {INCOME_SOURCES.map((source) => (
                    <button
                      key={source.name}
                      onClick={() => setIncomeSource(source.value)}
                      style={{
                        height: '72px',
                        borderRadius: borderRadius.card,
                        border: incomeSource === source.value ? 'none' : `1px solid ${colors.border}`,
                        backgroundColor: incomeSource === source.value ? colors.fillPrimary : colors.fillSecondary,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        cursor: 'pointer',
                        padding: '8px',
                      }}
                    >
                      <div
                        style={{
                          fontSize: '20px',
                          color: incomeSource === source.value ? colors.textOnPrimary : colors.textOnSecondary,
                        }}
                      >
                        <Glyph name={source.icon} size={20} />
                      </div>
                      <div
                        style={{
                          fontFamily: typography.fontFamily.body,
                          fontSize: typography.fontSize.micro,
                          fontWeight: 500,
                          color: incomeSource === source.value ? colors.textOnPrimary : colors.textOnSecondary,
                          textAlign: 'center',
                        }}
                      >
                        {source.name}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Error Message */}
          {errorMessage && (
            <div
              style={{
                padding: `${spacing.sm}`,
                marginBottom: spacing.md,
                backgroundColor: colors.statusErrorSurface,
                borderRadius: borderRadius.md,
                fontFamily: typography.fontFamily.body,
                fontSize: '13px',
                color: colors.statusError,
                textAlign: 'center',
                cursor: 'pointer',
              }}
              onClick={() => setErrorMessage('')}
            >
              {errorMessage}
            </div>
          )}

          {/* Submit Button */}
          <div
            style={{
              padding: `0 ${spacing.sm} ${spacing.lg}`,
              display: 'flex',
              flexDirection: 'column',
              gap: spacing.xs,
            }}
          >
            <button
              onClick={handleLog}
              disabled={!canSubmit || isLogging}
              className={isAnimating ? 'log-confirm' : ''}
              style={{
                width: 'calc(100% - 32px)',
                height: '52px',
                borderRadius: borderRadius.button,
                border: 'none',
                backgroundColor: canSubmit && !isLogging ? colors.fillPrimary : colors.fillDisabled,
                color: canSubmit && !isLogging ? colors.textOnPrimary : colors.textOnDisabled,
                fontFamily: typography.fontFamily.body,
                fontSize: '15px',
                fontWeight: 500,
                cursor: mode === 'spending' && categoriesLoading ? 'wait' : canSubmit && !isLogging ? 'pointer' : 'not-allowed',
                transition: `all 150ms ease`,
              }}
            >
              {mode === 'spending' && categoriesLoading ? 'loading...' : mode === 'spending' ? 'logged it' : 'got it'}
            </button>
          </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
