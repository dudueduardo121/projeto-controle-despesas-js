(() => {
  'use strict';

  /* ==========================================================================
     Constants & Configuration
     ========================================================================== */

  const STORAGE_KEYS = {
    TRANSACTIONS: 'nosso_saldo_transactions_v2',
    SETTINGS: 'nosso_saldo_settings_v2',
    THEME: 'nosso_saldo_theme',
    CALC_POS: 'nosso_saldo_calc_pos',
    LEGACY: 'transacoes',
  };

  const PARTNER_COLORS = [
    { name: 'Azul', hex: '#2563eb' },
    { name: 'Rosa', hex: '#db2777' },
    { name: 'Esmeralda', hex: '#059669' },
    { name: 'Roxo', hex: '#7c3aed' },
    { name: 'Laranja', hex: '#ea580c' },
    { name: 'Ciano', hex: '#0891b2' },
    { name: 'Âmbar', hex: '#d97706' },
  ];

  const DEFAULT_SETTINGS = {
    partner1: { name: 'Pessoa 1', color: '#2563eb' },
    partner2: { name: 'Pessoa 2', color: '#db2777' },
    splitMode: 'equal', // 'equal' | 'proportional'
  };

  const CATEGORIES = {
    expense: [
      { id: 'moradia', label: 'Moradia', icon: '🏠', color: '#4f46e5' },
      { id: 'alimentacao', label: 'Mercado & Alimentação', icon: '🛒', color: '#0ea5e9' },
      { id: 'contas', label: 'Contas Fixas', icon: '⚡', color: '#f59e0b' },
      { id: 'lazer', label: 'Lazer & Restaurantes', icon: '🍽️', color: '#ec4899' },
      { id: 'transporte', label: 'Transporte', icon: '🚗', color: '#14b8a6' },
      { id: 'saude', label: 'Saúde', icon: '🩺', color: '#ef4444' },
      { id: 'compras', label: 'Compras', icon: '🛍️', color: '#8b5cf6' },
      { id: 'educacao', label: 'Educação', icon: '📚', color: '#06b6d4' },
      { id: 'viagem', label: 'Viagens', icon: '✈️', color: '#f97316' },
      { id: 'investimentos', label: 'Investimentos', icon: '📈', color: '#10b981' },
      { id: 'outros_despesa', label: 'Outras Despesas', icon: '📌', color: '#64748b' },
    ],
    income: [
      { id: 'salario', label: 'Salário', icon: '💼', color: '#059669' },
      { id: 'freelance', label: 'Freelance / Extra', icon: '💻', color: '#10b981' },
      { id: 'rendimentos', label: 'Rendimentos', icon: '📊', color: '#0d9488' },
      { id: 'beneficios', label: 'Benefícios / Vale', icon: '🎟️', color: '#3b82f6' },
      { id: 'presente', label: 'Reembolso / Presente', icon: '🎁', color: '#8b5cf6' },
      { id: 'outros_receita', label: 'Outras Receitas', icon: '✨', color: '#64748b' },
    ],
  };

  const ALL_CATEGORIES_MAP = [...CATEGORIES.expense, ...CATEGORIES.income].reduce((acc, cat) => {
    acc[cat.id] = cat;
    return acc;
  }, {});

  const currencyFormatter = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });

  const MONTH_NAMES = [
    'Janeiro',
    'Fevereiro',
    'Março',
    'Abril',
    'Maio',
    'Junho',
    'Julho',
    'Agosto',
    'Setembro',
    'Outubro',
    'Novembro',
    'Dezembro',
  ];

  /* ==========================================================================
     Application State
     ========================================================================== */

  const now = new Date();

  const state = {
    transactions: [],
    settings: structuredClone ? structuredClone(DEFAULT_SETTINGS) : JSON.parse(JSON.stringify(DEFAULT_SETTINGS)),
    selectedYear: now.getFullYear(),
    selectedMonth: now.getMonth(), // 0-11
    showAllMonths: false,
    scopeFilter: 'all', // 'all' | 'partner1' | 'partner2' | 'shared'
    searchQuery: '',
    quickFilter: 'all', // 'all' | 'pending' | 'paid' | 'income'
    editingId: null,
    draftColors: { partner1: '#2563eb', partner2: '#db2777' },
  };

  /* ==========================================================================
     DOM References
     ========================================================================== */

  const dom = {
    headerCoupleNames: document.getElementById('header-couple-names'),
    btnPrevMonth: document.getElementById('btn-prev-month'),
    btnNextMonth: document.getElementById('btn-next-month'),
    btnToggleAllMonths: document.getElementById('btn-toggle-all-months'),
    currentPeriodLabel: document.getElementById('current-period-label'),
    btnOpenSettings: document.getElementById('btn-open-settings'),
    btnOpenCalc: document.getElementById('btn-open-calc'),
    btnInlineCalc: document.getElementById('btn-inline-calc'),
    btnThemeToggle: document.getElementById('btn-theme-toggle'),
    btnFocusForm: document.getElementById('btn-focus-form'),

    scopeTabs: document.querySelectorAll('.scope-tab'),
    tabAvatarP1: document.getElementById('tab-avatar-p1'),
    tabNameP1: document.getElementById('tab-name-p1'),
    tabAvatarP2: document.getElementById('tab-avatar-p2'),
    tabNameP2: document.getElementById('tab-name-p2'),
    btnSplitBadge: document.getElementById('btn-split-badge'),
    btnOpenInsights: document.getElementById('btn-open-insights'),
    splitModeLabel: document.getElementById('split-mode-label'),

    kpiBalance: document.getElementById('kpi-balance'),
    kpiBalanceMeta: document.getElementById('kpi-balance-meta'),
    kpiIncome: document.getElementById('kpi-income'),
    kpiIncomeMeta: document.getElementById('kpi-income-meta'),
    kpiExpense: document.getElementById('kpi-expense'),
    kpiExpenseMeta: document.getElementById('kpi-expense-meta'),
    kpiSettlementMain: document.getElementById('kpi-settlement-main'),
    kpiSettlementMeta: document.getElementById('kpi-settlement-meta'),

    coupleBreakdownContent: document.getElementById('couple-breakdown-content'),
    categoryBreakdownContent: document.getElementById('category-breakdown-content'),
    categoryChartSubtitle: document.getElementById('category-chart-subtitle'),

    transactionsCount: document.getElementById('transactions-count'),
    transactionsSubtitle: document.getElementById('transactions-subtitle'),
    transactionsList: document.getElementById('transactions-list'),
    emptyState: document.getElementById('empty-state'),
    emptyStateTitle: document.getElementById('empty-state-title'),
    emptyStateDesc: document.getElementById('empty-state-desc'),
    btnLoadDemo: document.getElementById('btn-load-demo'),
    btnClearFilters: document.getElementById('btn-clear-filters'),
    btnExportCsv: document.getElementById('btn-export-csv'),

    filterSearch: document.getElementById('filter-search'),
    quickFilterChips: document.querySelectorAll('.filter-chip'),

    paidProgressBar: document.getElementById('paid-progress-bar'),
    paidProgressLabel: document.getElementById('paid-progress-label'),
    paidProgressRemaining: document.getElementById('paid-progress-remaining'),
    paidProgressbar: document.getElementById('paid-progressbar'),
    paidProgressFill: document.getElementById('paid-progress-fill'),

    formCard: document.getElementById('transaction-form-card'),
    formHeading: document.getElementById('form-heading'),
    formSubheading: document.getElementById('form-subheading'),
    btnCancelEdit: document.getElementById('btn-cancel-edit'),
    txForm: document.getElementById('transaction-form'),
    txId: document.getElementById('tx-id'),
    txTitle: document.getElementById('tx-title'),
    txAmount: document.getElementById('tx-amount'),
    txDate: document.getElementById('tx-date'),
    txCategory: document.getElementById('tx-category'),
    paidStatusGroup: document.getElementById('paid-status-group'),
    txPaid: document.getElementById('tx-paid'),
    txNote: document.getElementById('tx-note'),
    errorTitle: document.getElementById('error-title'),
    errorAmount: document.getElementById('error-amount'),
    errorDate: document.getElementById('error-date'),
    paidByGroup: document.getElementById('paid-by-group'),
    formDotP1: document.getElementById('form-dot-p1'),
    formLabelP1: document.getElementById('form-label-p1'),
    formDotP2: document.getElementById('form-dot-p2'),
    formLabelP2: document.getElementById('form-label-p2'),
    paidbyLabelP1: document.getElementById('paidby-label-p1'),
    paidbyLabelP2: document.getElementById('paidby-label-p2'),
    btnSubmitTx: document.getElementById('btn-submit-tx'),

    settingsModal: document.getElementById('settings-modal'),
    btnCloseSettings: document.getElementById('btn-close-settings'),
    insightsModal: document.getElementById('insights-modal'),
    btnCloseInsights: document.getElementById('btn-close-insights'),
    insightsModalSubtitle: document.getElementById('insights-modal-subtitle'),
    settingsForm: document.getElementById('settings-form'),
    settingP1Name: document.getElementById('setting-p1-name'),
    settingP2Name: document.getElementById('setting-p2-name'),
    p1ColorSwatches: document.getElementById('p1-color-swatches'),
    p2ColorSwatches: document.getElementById('p2-color-swatches'),
    btnExportJson: document.getElementById('btn-export-json'),
    inputImportJson: document.getElementById('input-import-json'),
    btnModalDemo: document.getElementById('btn-modal-demo'),
    btnClearAll: document.getElementById('btn-clear-all'),

    calcModal: document.getElementById('calc-modal'),
    calcDragHandle: document.getElementById('calc-drag-handle'),
    calcBody: document.getElementById('calc-body'),
    calcMiniPreview: document.getElementById('calc-mini-preview'),
    btnMinimizeCalc: document.getElementById('btn-minimize-calc'),
    btnCloseCalc: document.getElementById('btn-close-calc'),
    calcExpression: document.getElementById('calc-expression'),
    calcResult: document.getElementById('calc-result'),
    btnCalcCopy: document.getElementById('btn-calc-copy'),
    calcKeypad: document.getElementById('calc-keypad'),
    btnCalcApply: document.getElementById('btn-calc-apply'),

    toastContainer: document.getElementById('toast-container'),
  };

  /* ==========================================================================
     Utility Helpers
     ========================================================================== */

  function generateId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return `tx_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatCurrency(value) {
    return currencyFormatter.format(Number(value) || 0);
  }

  function getTodayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function formatShortDate(isoDate) {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '';
    const [year, month, day] = isoDate.split('-').map(Number);
    const shortMonths = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
    const currentYear = new Date().getFullYear();
    const suffix = year !== currentYear ? ` ${year}` : '';
    return `${String(day).padStart(2, '0')} ${shortMonths[month - 1]}${suffix}`;
  }

  function getInitials(name) {
    const cleaned = String(name || '').trim();
    if (!cleaned) return '?';
    const parts = cleaned.split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function parseAmount(rawValue) {
    if (typeof rawValue === 'number') return rawValue;
    let cleaned = String(rawValue || '')
      .replace(/[R$\s]/g, '')
      .trim();

    if (!cleaned) return NaN;

    const hasComma = cleaned.includes(',');
    const hasDot = cleaned.includes('.');

    if (hasComma && hasDot) {
      // Determine which one is the decimal separator based on last occurrence
      if (cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')) {
        cleaned = cleaned.replace(/\./g, '').replace(',', '.');
      } else {
        cleaned = cleaned.replace(/,/g, '');
      }
    } else if (hasComma) {
      cleaned = cleaned.replace(',', '.');
    } else if ((cleaned.match(/\./g) || []).length > 1) {
      cleaned = cleaned.replace(/\./g, '');
    }

    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? Math.round(parsed * 100) / 100 : NaN;
  }

  function formatInputAmount(num) {
    return (Number(num) || 0).toFixed(2).replace('.', ',');
  }

  function hexToSoftBg(hex) {
    if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return 'rgba(79, 70, 229, 0.14)';
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, 0.14)`;
  }

  function getCategoryInfo(categoryId, type) {
    if (ALL_CATEGORIES_MAP[categoryId]) return ALL_CATEGORIES_MAP[categoryId];
    return type === 'income'
      ? ALL_CATEGORIES_MAP.outros_receita
      : ALL_CATEGORIES_MAP.outros_despesa;
  }

  function getOwnerMeta(owner) {
    if (owner === 'partner1') {
      return {
        label: state.settings.partner1.name,
        color: state.settings.partner1.color,
        bg: hexToSoftBg(state.settings.partner1.color),
      };
    }
    if (owner === 'partner2') {
      return {
        label: state.settings.partner2.name,
        color: state.settings.partner2.color,
        bg: hexToSoftBg(state.settings.partner2.color),
      };
    }
    return {
      label: 'Casal',
      color: '#7c3aed',
      bg: 'rgba(124, 58, 237, 0.14)',
    };
  }

  function getPaidByLabel(paidBy) {
    if (paidBy === 'partner1') return state.settings.partner1.name;
    if (paidBy === 'partner2') return state.settings.partner2.name;
    return 'Conta Conjunta';
  }

  /* ==========================================================================
     Persistence & Legacy Migration
     ========================================================================== */

  function loadStorage() {
    // Load settings
    try {
      const savedSettings = JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS));
      if (savedSettings && typeof savedSettings === 'object') {
        state.settings = {
          partner1: {
            name: String(savedSettings.partner1?.name || DEFAULT_SETTINGS.partner1.name).slice(0, 24),
            color: savedSettings.partner1?.color || DEFAULT_SETTINGS.partner1.color,
          },
          partner2: {
            name: String(savedSettings.partner2?.name || DEFAULT_SETTINGS.partner2.name).slice(0, 24),
            color: savedSettings.partner2?.color || DEFAULT_SETTINGS.partner2.color,
          },
          splitMode: savedSettings.splitMode === 'proportional' ? 'proportional' : 'equal',
        };
      }
    } catch {
      // Fallback to default settings
    }

    // Load transactions (with automatic legacy migration)
    try {
      const rawV2 = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
      if (rawV2 !== null) {
        const parsed = JSON.parse(rawV2);
        if (Array.isArray(parsed)) {
          state.transactions = parsed.filter(isValidTransaction);
        }
      } else {
        const rawLegacy = localStorage.getItem(STORAGE_KEYS.LEGACY);
        if (rawLegacy) {
          const legacyItems = JSON.parse(rawLegacy);
          if (Array.isArray(legacyItems) && legacyItems.length > 0) {
            const today = getTodayISO();
            state.transactions = legacyItems
              .map((item) => {
                const numericVal = Number(item.valor);
                if (!Number.isFinite(numericVal) || numericVal === 0) return null;
                const isExpense = numericVal < 0;
                return {
                  id: generateId(),
                  title: String(item.nome || 'Transação').trim().slice(0, 80),
                  type: isExpense ? 'expense' : 'income',
                  amount: Math.abs(Math.round(numericVal * 100) / 100),
                  date: today,
                  owner: 'shared',
                  paidBy: isExpense ? 'joint' : null,
                  paid: isExpense ? true : null,
                  category: isExpense ? 'outros_despesa' : 'outros_receita',
                  note: 'Migrado da versão anterior',
                  createdAt: Date.now(),
                };
              })
              .filter(Boolean);
            saveTransactions();
            showToast(`${state.transactions.length} transação(ões) anterior(es) importada(s) com sucesso.`, 'info');
          }
        }
      }
    } catch {
      state.transactions = [];
    }
  }

  function isValidTransaction(tx) {
    return (
      tx &&
      typeof tx === 'object' &&
      typeof tx.id === 'string' &&
      typeof tx.title === 'string' &&
      (tx.type === 'income' || tx.type === 'expense') &&
      typeof tx.amount === 'number' &&
      tx.amount > 0 &&
      typeof tx.date === 'string'
    );
  }

  function saveTransactions() {
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(state.transactions));
  }

  function saveSettings() {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(state.settings));
  }

  /* ==========================================================================
     Theme Management
     ========================================================================== */

  function initTheme() {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const theme = saved || (prefersDark ? 'dark' : 'light');
    applyTheme(theme);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    applyTheme(current === 'dark' ? 'light' : 'dark');
  }

  /* ==========================================================================
     Toast Notifications (with optional Undo action)
     ========================================================================== */

  function showToast(message, variant = 'info', options = {}) {
    const toast = document.createElement('div');
    toast.className = `toast toast-${variant}`;
    toast.setAttribute('role', 'status');

    const textSpan = document.createElement('span');
    textSpan.textContent = message;
    toast.appendChild(textSpan);

    const actions = document.createElement('div');
    actions.className = 'toast-actions';

    let dismissed = false;
    const dismiss = () => {
      if (dismissed) return;
      dismissed = true;
      toast.remove();
    };

    if (options.actionLabel && typeof options.onAction === 'function') {
      const actionBtn = document.createElement('button');
      actionBtn.type = 'button';
      actionBtn.className = 'toast-undo-btn';
      actionBtn.textContent = options.actionLabel;
      actionBtn.addEventListener('click', () => {
        options.onAction();
        dismiss();
      });
      actions.appendChild(actionBtn);
    }

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'toast-close-btn';
    closeBtn.setAttribute('aria-label', 'Fechar notificação');
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', dismiss);
    actions.appendChild(closeBtn);

    toast.appendChild(actions);
    dom.toastContainer.appendChild(toast);

    const duration = options.duration || (options.actionLabel ? 6500 : 3500);
    setTimeout(dismiss, duration);
  }

  /* ==========================================================================
     Financial Filtering & Couple Settlement Math
     ========================================================================== */

  function getPeriodTransactions() {
    if (state.showAllMonths) return [...state.transactions];
    const targetPrefix = `${state.selectedYear}-${String(state.selectedMonth + 1).padStart(2, '0')}`;
    return state.transactions.filter((tx) => tx.date.startsWith(targetPrefix));
  }

  function getScopedTransactions(periodTxs) {
    if (state.scopeFilter === 'all') return periodTxs;
    return periodTxs.filter((tx) => tx.owner === state.scopeFilter);
  }

  function isExpensePaid(tx) {
    return tx.paid !== false;
  }

  function getFilteredListTransactions(scopedTxs) {
    const query = state.searchQuery.trim().toLowerCase();

    const filtered = scopedTxs.filter((tx) => {
      if (state.quickFilter === 'income' && tx.type !== 'income') return false;
      if (state.quickFilter === 'pending') {
        if (tx.type !== 'expense' || isExpensePaid(tx)) return false;
      }
      if (state.quickFilter === 'paid') {
        if (tx.type !== 'expense' || !isExpensePaid(tx)) return false;
      }
      if (query) {
        const catLabel = getCategoryInfo(tx.category, tx.type).label.toLowerCase();
        const ownerLabel = getOwnerMeta(tx.owner).label.toLowerCase();
        const haystack = `${tx.title} ${tx.note || ''} ${catLabel} ${ownerLabel}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    filtered.sort(
      (a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0)
    );

    return filtered;
  }

  function calculateCoupleSettlement(periodTxs) {
    const sharedExpenses = periodTxs.filter((tx) => tx.type === 'expense' && tx.owner === 'shared');
    const totalShared = sharedExpenses.reduce((sum, tx) => sum + tx.amount, 0);

    const paidByP1 = sharedExpenses
      .filter((tx) => tx.paidBy === 'partner1')
      .reduce((sum, tx) => sum + tx.amount, 0);
    const paidByP2 = sharedExpenses
      .filter((tx) => tx.paidBy === 'partner2')
      .reduce((sum, tx) => sum + tx.amount, 0);
    const paidByJoint = sharedExpenses
      .filter((tx) => tx.paidBy !== 'partner1' && tx.paidBy !== 'partner2')
      .reduce((sum, tx) => sum + tx.amount, 0);

    const individuallyPaidShared = paidByP1 + paidByP2;

    const incomeP1 = periodTxs
      .filter((tx) => tx.type === 'income' && tx.owner === 'partner1')
      .reduce((sum, tx) => sum + tx.amount, 0);
    const incomeP2 = periodTxs
      .filter((tx) => tx.type === 'income' && tx.owner === 'partner2')
      .reduce((sum, tx) => sum + tx.amount, 0);

    let ratioP1 = 0.5;
    let ratioP2 = 0.5;
    let usedFallbackEqual = false;

    if (state.settings.splitMode === 'proportional') {
      const combinedPersonalIncome = incomeP1 + incomeP2;
      if (combinedPersonalIncome > 0) {
        ratioP1 = incomeP1 / combinedPersonalIncome;
        ratioP2 = incomeP2 / combinedPersonalIncome;
      } else {
        usedFallbackEqual = true;
      }
    }

    const expectedP1 = individuallyPaidShared * ratioP1;
    const diff = Math.round((paidByP1 - expectedP1) * 100) / 100;

    return {
      totalShared,
      paidByP1,
      paidByP2,
      paidByJoint,
      individuallyPaidShared,
      ratioP1,
      ratioP2,
      usedFallbackEqual,
      diff, // > 0 => P2 owes P1; < 0 => P1 owes P2
    };
  }

  /* ==========================================================================
     Rendering
     ========================================================================== */

  function syncPartnerBranding() {
    const { partner1, partner2, splitMode } = state.settings;

    document.documentElement.style.setProperty('--partner1-color', partner1.color);
    document.documentElement.style.setProperty('--partner2-color', partner2.color);

    dom.headerCoupleNames.textContent = `${partner1.name} & ${partner2.name}`;

    // Tabs
    dom.tabAvatarP1.textContent = getInitials(partner1.name);
    dom.tabAvatarP1.style.backgroundColor = partner1.color;
    dom.tabNameP1.textContent = partner1.name;

    dom.tabAvatarP2.textContent = getInitials(partner2.name);
    dom.tabAvatarP2.style.backgroundColor = partner2.color;
    dom.tabNameP2.textContent = partner2.name;

    // Split pill
    dom.splitModeLabel.textContent =
      splitMode === 'proportional' ? 'Divisão: Proporcional à renda' : 'Divisão: 50% / 50%';

    // Form pills
    dom.formDotP1.style.backgroundColor = partner1.color;
    dom.formLabelP1.textContent = partner1.name;
    dom.formDotP2.style.backgroundColor = partner2.color;
    dom.formLabelP2.textContent = partner2.name;

    dom.paidbyLabelP1.textContent = partner1.name;
    dom.paidbyLabelP2.textContent = partner2.name;
  }

  function renderPeriodHeader() {
    if (state.showAllMonths) {
      dom.currentPeriodLabel.textContent = 'Todos os meses';
      dom.btnToggleAllMonths.classList.add('is-all-mode');
      dom.btnPrevMonth.disabled = true;
      dom.btnNextMonth.disabled = true;
    } else {
      dom.currentPeriodLabel.textContent = `${MONTH_NAMES[state.selectedMonth]} ${state.selectedYear}`;
      dom.btnToggleAllMonths.classList.remove('is-all-mode');
      dom.btnPrevMonth.disabled = false;
      dom.btnNextMonth.disabled = false;
    }
  }

  function renderKPIs(periodTxs, scopedTxs) {
    const incomes = scopedTxs.filter((tx) => tx.type === 'income');
    const expenses = scopedTxs.filter((tx) => tx.type === 'expense');

    const totalIncome = incomes.reduce((sum, tx) => sum + tx.amount, 0);
    const totalExpense = expenses.reduce((sum, tx) => sum + tx.amount, 0);
    const balance = totalIncome - totalExpense;

    // Balance KPI
    dom.kpiBalance.textContent = formatCurrency(balance);
    dom.kpiBalance.classList.toggle('text-income', balance > 0);
    dom.kpiBalance.classList.toggle('text-expense', balance < 0);

    if (totalIncome === 0 && totalExpense === 0) {
      dom.kpiBalanceMeta.textContent = 'Sem movimentações neste filtro';
    } else if (totalIncome > 0) {
      const savingsRate = Math.round(((totalIncome - totalExpense) / totalIncome) * 100);
      if (savingsRate >= 0) {
        dom.kpiBalanceMeta.textContent = `Taxa de economia: ${savingsRate}% da receita`;
      } else {
        dom.kpiBalanceMeta.textContent = `Gastos excederam a receita em ${Math.abs(savingsRate)}%`;
      }
    } else {
      dom.kpiBalanceMeta.textContent = 'Nenhuma receita cadastrada no período';
    }

    // Income KPI
    dom.kpiIncome.textContent = formatCurrency(totalIncome);
    dom.kpiIncomeMeta.textContent =
      incomes.length === 1 ? '1 lançamento' : `${incomes.length} lançamentos`;

    // Expense KPI
    dom.kpiExpense.textContent = formatCurrency(totalExpense);
    if (totalIncome > 0 && totalExpense > 0) {
      const pct = Math.round((totalExpense / totalIncome) * 100);
      dom.kpiExpenseMeta.textContent = `${expenses.length} lanç. • ${pct}% da receita`;
    } else {
      dom.kpiExpenseMeta.textContent =
        expenses.length === 1 ? '1 lançamento' : `${expenses.length} lançamentos`;
    }

    // Settlement KPI (always reflects full couple period so it stays accurate and clear)
    const settlement = calculateCoupleSettlement(periodTxs);
    const p1Name = state.settings.partner1.name;
    const p2Name = state.settings.partner2.name;

    if (settlement.totalShared === 0) {
      dom.kpiSettlementMain.textContent = 'Sem gastos do casal';
      dom.kpiSettlementMeta.textContent = 'Marque despesas como "Casal" para calcular a divisão';
    } else if (Math.abs(settlement.diff) < 0.01) {
      dom.kpiSettlementMain.textContent = 'Tudo quitado ✓';
      dom.kpiSettlementMeta.textContent = `Total compartilhado: ${formatCurrency(settlement.totalShared)}`;
    } else {
      const transferVal = formatCurrency(Math.abs(settlement.diff));
      if (settlement.diff > 0) {
        dom.kpiSettlementMain.textContent = `${p2Name} → ${p1Name}: ${transferVal}`;
      } else {
        dom.kpiSettlementMain.textContent = `${p1Name} → ${p2Name}: ${transferVal}`;
      }
      const ratioText =
        state.settings.splitMode === 'proportional' && !settlement.usedFallbackEqual
          ? `${Math.round(settlement.ratioP1 * 100)}% / ${Math.round(settlement.ratioP2 * 100)}%`
          : '50% / 50%';
      const fallbackHint = settlement.usedFallbackEqual ? ' (sem rendas individuais)' : '';
      dom.kpiSettlementMeta.textContent = `Compartilhadas: ${formatCurrency(settlement.totalShared)} • Regra ${ratioText}${fallbackHint}`;
    }
  }

  function renderCoupleBreakdown(periodTxs) {
    if (periodTxs.length === 0) {
      dom.coupleBreakdownContent.innerHTML =
        '<div class="insight-empty">Adicione receitas e despesas do casal para acompanhar o equilíbrio entre vocês.</div>';
      return;
    }

    const buckets = ['partner1', 'partner2', 'shared'].map((key) => {
      const txs = periodTxs.filter((t) => t.owner === key);
      const income = txs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
      const expense = txs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
      const meta = getOwnerMeta(key);
      return {
        key,
        label: key === 'shared' ? 'Compartilhadas (Casal)' : meta.label,
        color: meta.color,
        initials: key === 'shared' ? '♥' : getInitials(meta.label),
        income,
        expense,
        net: income - expense,
      };
    });

    const totalPeriodExpenses = buckets.reduce((sum, b) => sum + b.expense, 0);

    const rowsHtml = buckets
      .map((b) => {
        const netClass = b.net > 0 ? 'text-income' : b.net < 0 ? 'text-expense' : '';
        const expenseShare =
          totalPeriodExpenses > 0 ? Math.round((b.expense / totalPeriodExpenses) * 100) : 0;

        return `
          <div class="person-stat-row">
            <div class="person-stat-top">
              <div class="person-stat-identity">
                <span class="avatar-dot" style="background:${escapeHtml(b.color)}">${escapeHtml(b.initials)}</span>
                <span>${escapeHtml(b.label)}</span>
              </div>
              <span class="person-stat-net ${netClass}">${formatCurrency(b.net)}</span>
            </div>
            <div class="person-stat-details">
              <span>Receitas: <strong class="text-income">${formatCurrency(b.income)}</strong></span>
              <span>Despesas: <strong class="text-expense">${formatCurrency(b.expense)}</strong> (${expenseShare}%)</span>
            </div>
          </div>
        `;
      })
      .join('');

    // Stacked expense distribution bar
    let barHtml = '';
    if (totalPeriodExpenses > 0) {
      const segments = buckets
        .map((b) => {
          const pct = (b.expense / totalPeriodExpenses) * 100;
          return `<div class="progress-fill" style="width:${pct.toFixed(2)}%;background:${escapeHtml(b.color)}" title="${escapeHtml(b.label)}: ${formatCurrency(b.expense)}"></div>`;
        })
        .join('');

      barHtml = `
        <div class="contribution-bar-wrap">
          <div class="contribution-bar-labels">
            <span>Distribuição das despesas</span>
            <span>${formatCurrency(totalPeriodExpenses)}</span>
          </div>
          <div class="progress-track" aria-hidden="true">${segments}</div>
        </div>
      `;
    }

    dom.coupleBreakdownContent.innerHTML = rowsHtml + barHtml;
  }

  function renderCategoryBreakdown(scopedTxs) {
    const expenses = scopedTxs.filter((tx) => tx.type === 'expense');
    const totalExpenses = expenses.reduce((sum, tx) => sum + tx.amount, 0);

    const scopeName =
      state.scopeFilter === 'all'
        ? 'Visão Geral'
        : state.scopeFilter === 'shared'
        ? 'Despesas Compartilhadas'
        : getOwnerMeta(state.scopeFilter).label;
    dom.categoryChartSubtitle.textContent = `Distribuição em ${scopeName}`;

    if (totalExpenses === 0) {
      dom.categoryBreakdownContent.innerHTML =
        '<div class="insight-empty">Nenhuma despesa registrada neste filtro para gerar o gráfico por categoria.</div>';
      return;
    }

    const totalsByCat = {};
    expenses.forEach((tx) => {
      totalsByCat[tx.category] = (totalsByCat[tx.category] || 0) + tx.amount;
    });

    const sorted = Object.entries(totalsByCat)
      .map(([catId, value]) => ({
        ...getCategoryInfo(catId, 'expense'),
        value,
        pct: (value / totalExpenses) * 100,
      }))
      .sort((a, b) => b.value - a.value);

    // Group beyond top 5 into "Outras" for clean visual hierarchy
    let chartSlices = sorted.slice(0, 5);
    if (sorted.length > 5) {
      const restValue = sorted.slice(5).reduce((s, item) => s + item.value, 0);
      chartSlices.push({
        id: 'rest',
        label: 'Demais categorias',
        icon: '•••',
        color: '#94a3b8',
        value: restValue,
        pct: (restValue / totalExpenses) * 100,
      });
    }

    // SVG Donut calculations
    const radius = 46;
    const circumference = 2 * Math.PI * radius;
    let cumulativeOffset = 0;

    const circlesHtml = chartSlices
      .map((slice) => {
        const strokeLen = (slice.pct / 100) * circumference;
        const dashArray = `${Math.max(strokeLen - 1.5, 0.5)} ${circumference}`;
        const dashOffset = -cumulativeOffset;
        cumulativeOffset += strokeLen;

        return `<circle
          cx="60"
          cy="60"
          r="${radius}"
          fill="transparent"
          stroke="${escapeHtml(slice.color)}"
          stroke-width="15"
          stroke-dasharray="${dashArray}"
          stroke-dashoffset="${dashOffset}"
        ><title>${escapeHtml(slice.label)}: ${formatCurrency(slice.value)} (${Math.round(slice.pct)}%)</title></circle>`;
      })
      .join('');

    const legendHtml = chartSlices
      .map(
        (slice) => `
        <li class="category-legend-item">
          <div class="category-legend-row">
            <span class="category-legend-name">
              <span class="legend-swatch" style="background:${escapeHtml(slice.color)}"></span>
              <span>${escapeHtml(slice.label)}</span>
            </span>
            <span class="category-legend-val">${formatCurrency(slice.value)} · ${Math.round(slice.pct)}%</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${slice.pct.toFixed(1)}%;background:${escapeHtml(slice.color)}"></div>
          </div>
        </li>
      `
      )
      .join('');

    dom.categoryBreakdownContent.innerHTML = `
      <div class="donut-layout">
        <div class="donut-wrap">
          <svg class="donut-svg" viewBox="0 0 120 120" role="img" aria-label="Gráfico de despesas por categoria">
            <circle cx="60" cy="60" r="${radius}" fill="transparent" stroke="var(--bg-muted)" stroke-width="15" />
            ${circlesHtml}
          </svg>
          <div class="donut-center">
            <span class="donut-center-label">Total</span>
            <span class="donut-center-value">${formatCurrency(totalExpenses)}</span>
          </div>
        </div>
        <ul class="category-legend">${legendHtml}</ul>
      </div>
    `;
  }

  function renderPaidProgress(scopedTxs) {
    const expenses = scopedTxs.filter((tx) => tx.type === 'expense');

    if (expenses.length === 0) {
      dom.paidProgressBar.hidden = true;
      return;
    }

    const paidExpenses = expenses.filter(isExpensePaid);
    const pendingExpenses = expenses.filter((tx) => !isExpensePaid(tx));
    const paidCount = paidExpenses.length;
    const totalCount = expenses.length;
    const pct = Math.round((paidCount / totalCount) * 100);
    const pendingAmount = pendingExpenses.reduce((sum, tx) => sum + tx.amount, 0);
    const allPaid = paidCount === totalCount;

    dom.paidProgressBar.hidden = false;
    dom.paidProgressBar.classList.toggle('is-complete', allPaid);

    const noun = totalCount === 1 ? 'despesa quitada' : 'despesas quitadas';
    dom.paidProgressLabel.textContent = `${paidCount} de ${totalCount} ${noun} (${pct}%)`;
    dom.paidProgressRemaining.textContent = allPaid
      ? 'Todas as despesas quitadas ✓'
      : `Falta quitar: ${formatCurrency(pendingAmount)}`;

    dom.paidProgressbar.setAttribute('aria-valuenow', String(pct));
    dom.paidProgressFill.style.width = `${pct}%`;
  }

  function renderTransactionsList(filteredTxs) {
    dom.transactionsCount.textContent = String(filteredTxs.length);

    const hasActiveFilters =
      state.searchQuery.trim() !== '' || state.quickFilter !== 'all';

    if (filteredTxs.length === 0) {
      dom.transactionsList.innerHTML = '';
      dom.emptyState.hidden = false;

      if (hasActiveFilters) {
        dom.emptyStateTitle.textContent = 'Nenhum resultado para os filtros aplicados';
        dom.emptyStateDesc.textContent =
          'Tente limpar a busca ou alterar o filtro de tipo, categoria ou mês.';
        dom.btnClearFilters.hidden = false;
        dom.btnLoadDemo.hidden = state.transactions.length > 0;
      } else {
        dom.emptyStateTitle.textContent = 'Nenhuma transação neste período';
        dom.emptyStateDesc.textContent =
          'Cadastre sua primeira receita ou despesa no formulário ao lado, ou carregue um exemplo pronto para explorar o painel do casal.';
        dom.btnClearFilters.hidden = true;
        dom.btnLoadDemo.hidden = false;
      }
      return;
    }

    dom.emptyState.hidden = true;

    const fragment = document.createDocumentFragment();

    filteredTxs.forEach((tx) => {
      const cat = getCategoryInfo(tx.category, tx.type);
      const ownerMeta = getOwnerMeta(tx.owner);
      const isExpense = tx.type === 'expense';
      const isPaid = isExpense ? isExpensePaid(tx) : null;
      const sign = isExpense ? '−' : '+';

      const li = document.createElement('li');
      const statusClass = isExpense ? (isPaid ? ' tx-expense-paid' : ' tx-expense-pending') : '';
      li.className = `tx-item${statusClass}${state.editingId === tx.id ? ' is-editing' : ''}`;
      li.dataset.id = tx.id;

      const paidByChip =
        isExpense && tx.owner === 'shared'
          ? `<span>•</span><span>Pago por ${escapeHtml(getPaidByLabel(tx.paidBy))}</span>`
          : '';

      const noteHtml = tx.note
        ? `<div class="tx-note" title="${escapeHtml(tx.note)}">${escapeHtml(tx.note)}</div>`
        : '';

      const paidToggleHtml = isExpense
        ? `<button
            type="button"
            class="paid-toggle-btn ${isPaid ? 'is-paid' : 'is-pending'}"
            data-action="toggle-paid"
            data-id="${escapeHtml(tx.id)}"
            aria-pressed="${isPaid}"
            title="${isPaid ? 'Clique para marcar como pendente' : 'Clique para marcar como quitada'}"
          >
            <span class="paid-toggle-icon" aria-hidden="true">
              ${
                isPaid
                  ? '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>'
                  : ''
              }
            </span>
            <span>${isPaid ? 'Quitada' : 'Pendente'}</span>
          </button>`
        : '';

      li.innerHTML = `
        <div class="tx-left">
          <div class="tx-cat-icon" aria-hidden="true" style="background:${hexToSoftBg(cat.color)}">
            ${cat.icon}
          </div>
          <div class="tx-info">
            <div class="tx-title-row">
              <span class="tx-title">${escapeHtml(tx.title)}</span>
              <span class="owner-badge" style="background:${ownerMeta.bg};color:${ownerMeta.color}">
                <span class="owner-badge-dot" style="background:${ownerMeta.color}"></span>
                ${escapeHtml(ownerMeta.label)}
              </span>
            </div>
            <div class="tx-meta">
              <span>${escapeHtml(cat.label)}</span>
              <span>•</span>
              <span>${escapeHtml(formatShortDate(tx.date))}</span>
              ${paidByChip}
            </div>
            ${noteHtml}
          </div>
        </div>
        <div class="tx-right">
          ${paidToggleHtml}
          <span class="tx-amount ${isExpense ? 'text-expense' : 'text-income'}">
            ${sign} ${formatCurrency(tx.amount)}
          </span>
          <div class="tx-actions">
            <button
              type="button"
              class="tx-action-btn edit"
              data-action="edit"
              data-id="${escapeHtml(tx.id)}"
              aria-label="Editar ${escapeHtml(tx.title)}"
              title="Editar transação"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>
            </button>
            <button
              type="button"
              class="tx-action-btn delete"
              data-action="delete"
              data-id="${escapeHtml(tx.id)}"
              aria-label="Excluir ${escapeHtml(tx.title)}"
              title="Excluir transação"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
            </button>
          </div>
        </div>
      `;

      fragment.appendChild(li);
    });

    dom.transactionsList.innerHTML = '';
    dom.transactionsList.appendChild(fragment);
  }

  function renderAll() {
    syncPartnerBranding();
    renderPeriodHeader();

    const periodTxs = getPeriodTransactions();
    const scopedTxs = getScopedTransactions(periodTxs);
    const filteredTxs = getFilteredListTransactions(scopedTxs);

    renderKPIs(periodTxs, scopedTxs);
    renderCoupleBreakdown(periodTxs);
    renderCategoryBreakdown(scopedTxs);
    renderPaidProgress(scopedTxs);
    renderTransactionsList(filteredTxs);
  }

  /* ==========================================================================
     Transaction Form Logic
     ========================================================================== */

  function getSelectedRadioValue(name) {
    const checked = dom.txForm.querySelector(`input[name="${name}"]:checked`);
    return checked ? checked.value : null;
  }

  function setSelectedRadioValue(name, value) {
    const radio = dom.txForm.querySelector(`input[name="${name}"][value="${value}"]`);
    if (radio) radio.checked = true;
  }

  function populateFormCategories(type, preferredId = null) {
    const list = type === 'income' ? CATEGORIES.income : CATEGORIES.expense;
    dom.txCategory.innerHTML = list
      .map((cat) => `<option value="${cat.id}">${cat.icon} ${escapeHtml(cat.label)}</option>`)
      .join('');
    if (preferredId && list.some((c) => c.id === preferredId)) {
      dom.txCategory.value = preferredId;
    }
  }

  function updateFormDynamicState() {
    const type = getSelectedRadioValue('tx-type') || 'expense';
    const owner = getSelectedRadioValue('tx-owner') || 'partner1';

    // Progressive disclosure: show "Quem pagou?" only for Shared Expenses
    const showPaidBy = type === 'expense' && owner === 'shared';
    dom.paidByGroup.hidden = !showPaidBy;

    // Show "Despesa já quitada" switch only for Expenses
    dom.paidStatusGroup.hidden = type !== 'expense';

    // Adapt submit button color & label
    const isEditing = Boolean(state.editingId);
    dom.btnSubmitTx.classList.toggle('btn-submit-expense', type === 'expense');
    dom.btnSubmitTx.classList.toggle('btn-submit-income', type === 'income');

    if (isEditing) {
      dom.btnSubmitTx.textContent = 'Salvar alterações';
    } else {
      dom.btnSubmitTx.textContent = type === 'income' ? 'Adicionar receita' : 'Adicionar despesa';
    }
  }

  function clearFormErrors() {
    dom.errorTitle.textContent = '';
    dom.errorAmount.textContent = '';
    dom.errorDate.textContent = '';
    dom.txTitle.classList.remove('has-error');
    dom.txAmount.classList.remove('has-error');
    dom.txDate.classList.remove('has-error');
  }

  function resetForm(keepContext = true) {
    const currentType = keepContext ? getSelectedRadioValue('tx-type') || 'expense' : 'expense';
    const currentOwner = keepContext ? getSelectedRadioValue('tx-owner') || 'partner1' : 'partner1';

    state.editingId = null;
    dom.txId.value = '';
    dom.txTitle.value = '';
    dom.txAmount.value = '';
    dom.txNote.value = '';
    dom.txDate.value = getDefaultFormDate();
    dom.txPaid.checked = true;

    setSelectedRadioValue('tx-type', currentType);
    setSelectedRadioValue('tx-owner', currentOwner);
    populateFormCategories(currentType);

    dom.formCard.classList.remove('is-editing-mode');
    dom.formHeading.textContent = 'Nova transação';
    dom.formSubheading.textContent = 'Registre receitas ou despesas em segundos';
    dom.btnCancelEdit.hidden = true;

    clearFormErrors();
    updateFormDynamicState();
  }

  function getDefaultFormDate() {
    const today = new Date();
    if (
      !state.showAllMonths &&
      (state.selectedYear !== today.getFullYear() || state.selectedMonth !== today.getMonth())
    ) {
      const m = String(state.selectedMonth + 1).padStart(2, '0');
      return `${state.selectedYear}-${m}-01`;
    }
    return getTodayISO();
  }

  function startEditingTransaction(id) {
    const tx = state.transactions.find((item) => item.id === id);
    if (!tx) return;

    state.editingId = tx.id;
    dom.txId.value = tx.id;
    setSelectedRadioValue('tx-type', tx.type);
    populateFormCategories(tx.type, tx.category);

    dom.txTitle.value = tx.title;
    dom.txAmount.value = formatInputAmount(tx.amount);
    dom.txDate.value = tx.date;
    dom.txNote.value = tx.note || '';
    dom.txPaid.checked = tx.type === 'expense' ? isExpensePaid(tx) : true;

    setSelectedRadioValue('tx-owner', tx.owner);
    if (tx.paidBy) {
      setSelectedRadioValue('tx-paid-by', tx.paidBy);
    }

    dom.formCard.classList.add('is-editing-mode');
    dom.formHeading.textContent = 'Editar transação';
    dom.formSubheading.textContent = `Alterando "${tx.title}"`;
    dom.btnCancelEdit.hidden = false;

    clearFormErrors();
    updateFormDynamicState();
    renderAll();

    dom.formCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    dom.txTitle.focus();
  }

  function handleFormSubmit(event) {
    event.preventDefault();
    clearFormErrors();

    const title = dom.txTitle.value.trim();
    const amount = parseAmount(dom.txAmount.value);
    const date = dom.txDate.value;
    const type = getSelectedRadioValue('tx-type') || 'expense';
    const owner = getSelectedRadioValue('tx-owner') || 'partner1';
    const paidBy = type === 'expense' && owner === 'shared' ? getSelectedRadioValue('tx-paid-by') || 'partner1' : null;
    const paid = type === 'expense' ? Boolean(dom.txPaid.checked) : null;
    const category = dom.txCategory.value;
    const note = dom.txNote.value.trim();

    let firstInvalidField = null;

    if (!title) {
      dom.errorTitle.textContent = 'Informe uma descrição para a transação.';
      dom.txTitle.classList.add('has-error');
      firstInvalidField = firstInvalidField || dom.txTitle;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      dom.errorAmount.textContent = 'Digite um valor maior que zero.';
      dom.txAmount.classList.add('has-error');
      firstInvalidField = firstInvalidField || dom.txAmount;
    }

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      dom.errorDate.textContent = 'Selecione uma data válida.';
      dom.txDate.classList.add('has-error');
      firstInvalidField = firstInvalidField || dom.txDate;
    }

    if (firstInvalidField) {
      firstInvalidField.focus();
      return;
    }

    // Navigate calendar automatically if user added a transaction in a different month
    if (!state.showAllMonths) {
      const [txY, txM] = date.split('-').map(Number);
      if (txY !== state.selectedYear || txM - 1 !== state.selectedMonth) {
        state.selectedYear = txY;
        state.selectedMonth = txM - 1;
      }
    }

    if (state.editingId) {
      const idx = state.transactions.findIndex((tx) => tx.id === state.editingId);
      if (idx !== -1) {
        state.transactions[idx] = {
          ...state.transactions[idx],
          title,
          type,
          amount,
          date,
          owner,
          paidBy,
          paid,
          category,
          note,
        };
        saveTransactions();
        showToast('Transação atualizada com sucesso.', 'success');
      }
      resetForm(true);
    } else {
      const newTx = {
        id: generateId(),
        title,
        type,
        amount,
        date,
        owner,
        paidBy,
        paid,
        category,
        note,
        createdAt: Date.now(),
      };
      state.transactions.unshift(newTx);
      saveTransactions();
      showToast(
        type === 'income'
          ? `Receita "${title}" adicionada.`
          : `Despesa "${title}" adicionada.`,
        'success'
      );
      resetForm(true);
    }

    renderAll();
    dom.txTitle.focus();
  }

  function toggleTransactionPaid(id) {
    const tx = state.transactions.find((item) => item.id === id);
    if (!tx || tx.type !== 'expense') return;

    const nextPaid = !isExpensePaid(tx);
    tx.paid = nextPaid;
    saveTransactions();
    renderAll();

    showToast(
      nextPaid
        ? `"${tx.title}" marcada como quitada ✓`
        : `"${tx.title}" marcada como pendente.`,
      nextPaid ? 'success' : 'info',
      { duration: 2400 }
    );
  }

  function deleteTransaction(id) {
    const idx = state.transactions.findIndex((tx) => tx.id === id);
    if (idx === -1) return;

    const [removed] = state.transactions.splice(idx, 1);
    if (state.editingId === id) {
      resetForm(true);
    }

    saveTransactions();
    renderAll();

    showToast(`"${removed.title}" removida.`, 'error', {
      actionLabel: 'Desfazer',
      onAction: () => {
        state.transactions.splice(idx, 0, removed);
        saveTransactions();
        renderAll();
        showToast('Transação restaurada.', 'success');
      },
    });
  }

  /* ==========================================================================
     Settings Modal, Demo Data & Export / Import
     ========================================================================== */

  function renderColorSwatches(container, partnerKey) {
    const selectedColor = state.draftColors[partnerKey];
    container.innerHTML = PARTNER_COLORS.map(
      (c) => `
      <button
        type="button"
        class="color-swatch-btn${c.hex === selectedColor ? ' is-selected' : ''}"
        style="background:${c.hex}"
        data-partner="${partnerKey}"
        data-color="${c.hex}"
        aria-label="${c.name}"
        aria-checked="${c.hex === selectedColor}"
        role="radio"
        title="${c.name}"
      ></button>
    `
    ).join('');
  }

  function openSettingsModal() {
    dom.settingP1Name.value = state.settings.partner1.name;
    dom.settingP2Name.value = state.settings.partner2.name;
    state.draftColors.partner1 = state.settings.partner1.color;
    state.draftColors.partner2 = state.settings.partner2.color;

    renderColorSwatches(dom.p1ColorSwatches, 'partner1');
    renderColorSwatches(dom.p2ColorSwatches, 'partner2');

    const splitRadio = dom.settingsForm.querySelector(
      `input[name="split-mode"][value="${state.settings.splitMode}"]`
    );
    if (splitRadio) splitRadio.checked = true;

    dom.settingsModal.showModal();
  }

  function handleSettingsSubmit(event) {
    event.preventDefault();
    const name1 = dom.settingP1Name.value.trim() || DEFAULT_SETTINGS.partner1.name;
    const name2 = dom.settingP2Name.value.trim() || DEFAULT_SETTINGS.partner2.name;
    const splitRadio = dom.settingsForm.querySelector('input[name="split-mode"]:checked');

    state.settings = {
      partner1: { name: name1.slice(0, 24), color: state.draftColors.partner1 },
      partner2: { name: name2.slice(0, 24), color: state.draftColors.partner2 },
      splitMode: splitRadio && splitRadio.value === 'proportional' ? 'proportional' : 'equal',
    };

    saveSettings();
    renderAll();
    dom.settingsModal.close();
    showToast('Preferências do casal atualizadas!', 'success');
  }

  function loadDemoData() {
    const y = state.selectedYear;
    const m = String(state.selectedMonth + 1).padStart(2, '0');

    // If couple still has generic names, offer friendly names
    if (
      state.settings.partner1.name === DEFAULT_SETTINGS.partner1.name &&
      state.settings.partner2.name === DEFAULT_SETTINGS.partner2.name
    ) {
      state.settings.partner1.name = 'Ana';
      state.settings.partner2.name = 'Lucas';
      saveSettings();
    }

    const demoTxs = [
      {
        id: generateId(),
        title: 'Salário mensal',
        type: 'income',
        amount: 5800,
        date: `${y}-${m}-01`,
        owner: 'partner1',
        paidBy: null,
        category: 'salario',
        note: 'Salário líquido',
        createdAt: Date.now() - 9000,
      },
      {
        id: generateId(),
        title: 'Salário mensal',
        type: 'income',
        amount: 4600,
        date: `${y}-${m}-01`,
        owner: 'partner2',
        paidBy: null,
        category: 'salario',
        note: 'Salário líquido',
        createdAt: Date.now() - 8500,
      },
      {
        id: generateId(),
        title: 'Aluguel e Condomínio',
        type: 'expense',
        amount: 2450,
        date: `${y}-${m}-05`,
        owner: 'shared',
        paidBy: 'partner1',
        paid: true,
        category: 'moradia',
        note: 'Apartamento',
        createdAt: Date.now() - 8000,
      },
      {
        id: generateId(),
        title: 'Supermercado do mês',
        type: 'expense',
        amount: 1180.5,
        date: `${y}-${m}-08`,
        owner: 'shared',
        paidBy: 'partner2',
        paid: true,
        category: 'alimentacao',
        note: 'Compras mensais',
        createdAt: Date.now() - 7500,
      },
      {
        id: generateId(),
        title: 'Energia + Internet Fibra',
        type: 'expense',
        amount: 340,
        date: `${y}-${m}-10`,
        owner: 'shared',
        paidBy: 'partner1',
        paid: false,
        category: 'contas',
        note: 'Débito automático',
        createdAt: Date.now() - 7000,
      },
      {
        id: generateId(),
        title: 'Jantar comemorativo',
        type: 'expense',
        amount: 265,
        date: `${y}-${m}-12`,
        owner: 'shared',
        paidBy: 'partner2',
        paid: true,
        category: 'lazer',
        note: 'Restaurante italiano',
        createdAt: Date.now() - 6500,
      },
      {
        id: generateId(),
        title: 'Academia e Pilates',
        type: 'expense',
        amount: 220,
        date: `${y}-${m}-06`,
        owner: 'partner1',
        paidBy: null,
        paid: false,
        category: 'saude',
        note: 'Plano mensal',
        createdAt: Date.now() - 6000,
      },
      {
        id: generateId(),
        title: 'Combustível e Estacionamento',
        type: 'expense',
        amount: 310,
        date: `${y}-${m}-14`,
        owner: 'partner2',
        paidBy: null,
        paid: true,
        category: 'transporte',
        note: '',
        createdAt: Date.now() - 5500,
      },
      {
        id: generateId(),
        title: 'Projeto Freelance UX',
        type: 'income',
        amount: 950,
        date: `${y}-${m}-15`,
        owner: 'partner2',
        paidBy: null,
        category: 'freelance',
        note: 'Landing page cliente',
        createdAt: Date.now() - 5000,
      },
      {
        id: generateId(),
        title: 'Reserva de Viagem (Férias)',
        type: 'expense',
        amount: 800,
        date: `${y}-${m}-16`,
        owner: 'shared',
        paidBy: 'joint',
        paid: true,
        category: 'investimentos',
        note: 'Aporte mensal conjunto',
        createdAt: Date.now() - 4500,
      },
    ];

    state.transactions = [...demoTxs, ...state.transactions];
    saveTransactions();
    renderAll();
    showToast('Dados de exemplo carregados! Explore os filtros e o acerto do casal.', 'success');
  }

  function exportCsv() {
    const periodTxs = getPeriodTransactions();
    const scopedTxs = getScopedTransactions(periodTxs);
    const filteredTxs = getFilteredListTransactions(scopedTxs);

    if (filteredTxs.length === 0) {
      showToast('Não há transações filtradas para exportar.', 'error');
      return;
    }

    const csvEscape = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

    const headers = ['Data', 'Descrição', 'Tipo', 'Status', 'Valor (R$)', 'Pertence a', 'Pago por', 'Categoria', 'Observação'];
    const rows = filteredTxs.map((tx) => [
      tx.date,
      tx.title,
      tx.type === 'income' ? 'Receita' : 'Despesa',
      tx.type === 'expense' ? (isExpensePaid(tx) ? 'Quitada' : 'Pendente') : '-',
      (tx.type === 'expense' ? -tx.amount : tx.amount).toFixed(2).replace('.', ','),
      getOwnerMeta(tx.owner).label,
      tx.owner === 'shared' && tx.type === 'expense' ? getPaidByLabel(tx.paidBy) : '-',
      getCategoryInfo(tx.category, tx.type).label,
      tx.note || '',
    ]);

    const csvContent =
      '\uFEFF' + [headers, ...rows].map((row) => row.map(csvEscape).join(';')).join('\r\n');

    downloadFile(
      csvContent,
      `nosso-saldo-${state.showAllMonths ? 'completo' : `${state.selectedYear}-${String(state.selectedMonth + 1).padStart(2, '0')}`}.csv`,
      'text/csv;charset=utf-8;'
    );
    showToast('Planilha CSV exportada com sucesso!', 'success');
  }

  function exportJsonBackup() {
    const payload = {
      version: 2,
      exportedAt: new Date().toISOString(),
      settings: state.settings,
      transactions: state.transactions,
    };
    downloadFile(
      JSON.stringify(payload, null, 2),
      `nosso-saldo-backup-${getTodayISO()}.json`,
      'application/json'
    );
    showToast('Backup JSON baixado com sucesso!', 'success');
  }

  function handleImportJson(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || !Array.isArray(parsed.transactions)) {
          throw new Error('Formato inválido');
        }
        const validTxs = parsed.transactions.filter(isValidTransaction);
        state.transactions = validTxs;
        if (parsed.settings && parsed.settings.partner1 && parsed.settings.partner2) {
          state.settings = {
            partner1: {
              name: String(parsed.settings.partner1.name || DEFAULT_SETTINGS.partner1.name).slice(0, 24),
              color: parsed.settings.partner1.color || DEFAULT_SETTINGS.partner1.color,
            },
            partner2: {
              name: String(parsed.settings.partner2.name || DEFAULT_SETTINGS.partner2.name).slice(0, 24),
              color: parsed.settings.partner2.color || DEFAULT_SETTINGS.partner2.color,
            },
            splitMode: parsed.settings.splitMode === 'proportional' ? 'proportional' : 'equal',
          };
          saveSettings();
        }
        saveTransactions();
        renderAll();
        dom.settingsModal.close();
        showToast(`${validTxs.length} transação(ões) restaurada(s) do backup.`, 'success');
      } catch {
        showToast('Arquivo de backup inválido. Selecione um JSON exportado pelo Nosso Saldo.', 'error');
      } finally {
        event.target.value = '';
      }
    };
    reader.readAsText(file);
  }

  function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  /* ==========================================================================
     Event Listeners
     ========================================================================== */

  function bindEvents() {
    // Period navigation
    dom.btnPrevMonth.addEventListener('click', () => {
      if (state.showAllMonths) return;
      state.selectedMonth -= 1;
      if (state.selectedMonth < 0) {
        state.selectedMonth = 11;
        state.selectedYear -= 1;
      }
      if (!state.editingId) dom.txDate.value = getDefaultFormDate();
      renderAll();
    });

    dom.btnNextMonth.addEventListener('click', () => {
      if (state.showAllMonths) return;
      state.selectedMonth += 1;
      if (state.selectedMonth > 11) {
        state.selectedMonth = 0;
        state.selectedYear += 1;
      }
      if (!state.editingId) dom.txDate.value = getDefaultFormDate();
      renderAll();
    });

    dom.btnToggleAllMonths.addEventListener('click', () => {
      state.showAllMonths = !state.showAllMonths;
      renderAll();
    });

    // Scope Tabs
    dom.scopeTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        state.scopeFilter = tab.dataset.scopeFilter;
        dom.scopeTabs.forEach((t) => {
          const active = t === tab;
          t.classList.toggle('is-active', active);
          t.setAttribute('aria-selected', String(active));
        });
        renderAll();
      });
    });

    // Header actions
    dom.btnThemeToggle.addEventListener('click', toggleTheme);
    dom.btnOpenSettings.addEventListener('click', openSettingsModal);
    dom.btnSplitBadge.addEventListener('click', openSettingsModal);
    dom.btnOpenInsights.addEventListener('click', () => {
      const periodText = state.showAllMonths
        ? 'Todos os meses'
        : `${MONTH_NAMES[state.selectedMonth]} ${state.selectedYear}`;
      dom.insightsModalSubtitle.textContent = `${periodText} • ${state.settings.partner1.name} & ${state.settings.partner2.name}`;
      dom.insightsModal.showModal();
    });
    dom.btnCloseInsights.addEventListener('click', () => dom.insightsModal.close());
    dom.insightsModal.addEventListener('click', (e) => {
      if (e.target === dom.insightsModal) dom.insightsModal.close();
    });
    dom.btnFocusForm.addEventListener('click', () => {
      dom.formCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
      dom.txTitle.focus();
    });

    // Form events
    dom.txForm.addEventListener('change', (e) => {
      if (e.target.name === 'tx-type') {
        populateFormCategories(e.target.value);
        updateFormDynamicState();
      } else if (e.target.name === 'tx-owner') {
        updateFormDynamicState();
      }
    });

    dom.txTitle.addEventListener('input', () => {
      if (dom.errorTitle.textContent) {
        dom.errorTitle.textContent = '';
        dom.txTitle.classList.remove('has-error');
      }
    });

    dom.txAmount.addEventListener('input', () => {
      if (dom.errorAmount.textContent) {
        dom.errorAmount.textContent = '';
        dom.txAmount.classList.remove('has-error');
      }
    });

    dom.txForm.addEventListener('submit', handleFormSubmit);
    dom.btnCancelEdit.addEventListener('click', () => {
      resetForm(true);
      renderAll();
    });

    // List actions (delegated)
    dom.transactionsList.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      const { action, id } = btn.dataset;
      if (action === 'toggle-paid') toggleTransactionPaid(id);
      if (action === 'edit') startEditingTransaction(id);
      if (action === 'delete') deleteTransaction(id);
    });

    // Filters
    dom.filterSearch.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderAll();
    });

    dom.quickFilterChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        state.quickFilter = chip.dataset.quickFilter;
        dom.quickFilterChips.forEach((c) => {
          const active = c === chip;
          c.classList.toggle('is-active', active);
          c.setAttribute('aria-selected', String(active));
        });
        renderAll();
      });
    });

    dom.btnClearFilters.addEventListener('click', () => {
      state.searchQuery = '';
      state.quickFilter = 'all';
      dom.filterSearch.value = '';
      dom.quickFilterChips.forEach((c) => {
        const active = c.dataset.quickFilter === 'all';
        c.classList.toggle('is-active', active);
        c.setAttribute('aria-selected', String(active));
      });
      renderAll();
    });

    // Empty state & Export CSV
    dom.btnLoadDemo.addEventListener('click', loadDemoData);
    dom.btnExportCsv.addEventListener('click', exportCsv);

    // Modal events
    dom.btnCloseSettings.addEventListener('click', () => dom.settingsModal.close());
    dom.settingsModal.addEventListener('click', (e) => {
      if (e.target === dom.settingsModal) dom.settingsModal.close();
    });

    [dom.p1ColorSwatches, dom.p2ColorSwatches].forEach((container) => {
      container.addEventListener('click', (e) => {
        const swatch = e.target.closest('.color-swatch-btn');
        if (!swatch) return;
        const { partner, color } = swatch.dataset;
        state.draftColors[partner] = color;
        renderColorSwatches(container, partner);
      });
    });

    dom.settingsForm.addEventListener('submit', handleSettingsSubmit);
    dom.btnExportJson.addEventListener('click', exportJsonBackup);
    dom.inputImportJson.addEventListener('change', handleImportJson);
    dom.btnModalDemo.addEventListener('click', () => {
      loadDemoData();
      dom.settingsModal.close();
    });

    dom.btnClearAll.addEventListener('click', () => {
      if (state.transactions.length === 0) {
        showToast('Não há transações para apagar.', 'info');
        return;
      }
      const backup = [...state.transactions];
      state.transactions = [];
      resetForm(false);
      saveTransactions();
      renderAll();
      dom.settingsModal.close();

      showToast('Todas as transações foram apagadas.', 'error', {
        actionLabel: 'Desfazer',
        duration: 8000,
        onAction: () => {
          state.transactions = backup;
          saveTransactions();
          renderAll();
          showToast('Todas as transações foram restauradas.', 'success');
        },
      });
    });

    // Keyboard shortcuts: smart routing so typing in expense inputs always works smoothly
    document.addEventListener('keydown', (e) => {
      if (dom.settingsModal.open || dom.insightsModal.open) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const activeTag = document.activeElement?.tagName;
      const isTypingInForm = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT';

      // When floating calculator is open & expanded and user is NOT typing in a page input
      if (calcState.isOpen && !calcState.isMinimized && !isTypingInForm) {
        if (handleCalcKeydown(e)) return;
      }

      if (isTypingInForm) return;

      const key = e.key.toLowerCase();
      if (key === 'n') {
        e.preventDefault();
        dom.txTitle.focus();
      } else if (key === 'c') {
        e.preventDefault();
        toggleCalculatorModal();
      }
    });

    // Floating draggable calculator events
    dom.btnOpenCalc.addEventListener('click', toggleCalculatorModal);
    dom.btnInlineCalc.addEventListener('click', () => openCalculatorModal(true));
    dom.btnMinimizeCalc.addEventListener('click', toggleMinimizeCalculator);
    dom.btnCloseCalc.addEventListener('click', closeCalculatorModal);

    // Double-click header to minimize/expand
    dom.calcDragHandle.addEventListener('dblclick', (e) => {
      if (e.target.closest('button')) return;
      toggleMinimizeCalculator();
    });

    // Click inside calculator moves focus back so physical keyboard controls it immediately
    dom.calcModal.addEventListener('pointerdown', (e) => {
      if (!e.target.closest('button')) {
        dom.calcModal.focus({ preventScroll: true });
      }
    });

    initCalcDragAndDrop();
    window.addEventListener('resize', () => {
      if (calcState.isOpen) clampCalcPosition(false);
    });

    dom.calcKeypad.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      if (btn.dataset.calcDigit !== undefined) {
        calcInputDigit(btn.dataset.calcDigit);
      } else if (btn.dataset.calcOp) {
        calcHandleOperator(btn.dataset.calcOp);
      } else if (btn.dataset.calcAction) {
        const action = btn.dataset.calcAction;
        if (action === 'clear') calcClear();
        if (action === 'backspace') calcBackspace();
        if (action === 'decimal') calcInputDecimal();
        if (action === 'percent') calcPercent();
        if (action === 'equals') calcEvaluate();
      }
    });

    dom.calcModal.querySelectorAll('[data-calc-shortcut]').forEach((chip) => {
      chip.addEventListener('click', () => calcApplyShortcut(chip.dataset.calcShortcut));
    });

    dom.btnCalcCopy.addEventListener('click', copyCalcResult);
    dom.btnCalcApply.addEventListener('click', applyCalcToForm);
  }

  /* ==========================================================================
     Calculator Modal Module
     ========================================================================== */

  const OP_SYMBOLS = { '+': '+', '-': '−', '*': '×', '/': '÷' };

  const calcState = {
    display: '0',
    previous: null,
    operator: null,
    waitingForOperand: false,
    expression: '',
    hasError: false,
    isOpen: false,
    isMinimized: false,
    pos: null,
  };

  function roundCalcNumber(num) {
    return Math.round(num * 1e10) / 1e10;
  }

  function formatCalcNumberBR(num) {
    if (!Number.isFinite(num)) return 'Erro';
    const rounded = roundCalcNumber(num);
    const [intPart, decPart] = String(rounded).split('.');
    const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return decPart !== undefined ? `${formattedInt},${decPart}` : formattedInt;
  }

  function formatCalcDisplayString(raw) {
    if (calcState.hasError) return raw;
    const isNeg = raw.startsWith('-');
    const unsigned = isNeg ? raw.slice(1) : raw;
    const [intPart, decPart] = unsigned.split('.');
    const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const prefix = isNeg ? '−' : '';
    return decPart !== undefined ? `${prefix}${formattedInt},${decPart}` : `${prefix}${formattedInt}`;
  }

  function renderCalculator() {
    const formatted = formatCalcDisplayString(calcState.display);
    dom.calcResult.textContent = formatted;
    dom.calcResult.classList.toggle('is-error', calcState.hasError);
    dom.calcResult.classList.toggle('is-compact', !calcState.hasError && formatted.length > 11);
    dom.calcExpression.textContent = calcState.expression;
    dom.calcMiniPreview.textContent = calcState.isMinimized
      ? `Resultado: ${formatted}`
      : 'Arraste para mover';

    dom.calcKeypad.querySelectorAll('.calc-key-op').forEach((btn) => {
      btn.classList.toggle(
        'is-active',
        calcState.waitingForOperand && calcState.operator === btn.dataset.calcOp
      );
    });
  }

  function calcClear() {
    calcState.display = '0';
    calcState.previous = null;
    calcState.operator = null;
    calcState.waitingForOperand = false;
    calcState.expression = '';
    calcState.hasError = false;
    renderCalculator();
  }

  function calcCompute(a, b, op) {
    switch (op) {
      case '+':
        return roundCalcNumber(a + b);
      case '-':
        return roundCalcNumber(a - b);
      case '*':
        return roundCalcNumber(a * b);
      case '/':
        if (b === 0) return NaN;
        return roundCalcNumber(a / b);
      default:
        return b;
    }
  }

  function calcInputDigit(digit) {
    if (calcState.hasError) calcClear();

    if (calcState.waitingForOperand) {
      calcState.display = digit;
      calcState.waitingForOperand = false;
      if (!calcState.operator) calcState.expression = '';
    } else {
      if (calcState.display.replace(/[^0-9]/g, '').length >= 12) return;
      calcState.display = calcState.display === '0' ? digit : calcState.display + digit;
    }
    renderCalculator();
  }

  function calcInputDecimal() {
    if (calcState.hasError) calcClear();

    if (calcState.waitingForOperand) {
      calcState.display = '0.';
      calcState.waitingForOperand = false;
      if (!calcState.operator) calcState.expression = '';
    } else if (!calcState.display.includes('.')) {
      calcState.display += '.';
    }
    renderCalculator();
  }

  function calcBackspace() {
    if (calcState.hasError) {
      calcClear();
      return;
    }
    if (calcState.waitingForOperand) return;

    if (calcState.display.length <= 1 || (calcState.display.length === 2 && calcState.display.startsWith('-'))) {
      calcState.display = '0';
    } else {
      calcState.display = calcState.display.slice(0, -1);
    }
    renderCalculator();
  }

  function calcHandleOperator(nextOp) {
    if (calcState.hasError) calcClear();
    const currentVal = Number(calcState.display);

    if (calcState.operator && calcState.waitingForOperand) {
      calcState.operator = nextOp;
      calcState.expression = `${formatCalcNumberBR(calcState.previous)} ${OP_SYMBOLS[nextOp]}`;
      renderCalculator();
      return;
    }

    if (calcState.previous === null) {
      calcState.previous = currentVal;
    } else if (calcState.operator) {
      const result = calcCompute(calcState.previous, currentVal, calcState.operator);
      if (!Number.isFinite(result)) {
        calcSetError('Divisão por zero');
        return;
      }
      calcState.display = String(result);
      calcState.previous = result;
    }

    calcState.operator = nextOp;
    calcState.waitingForOperand = true;
    calcState.expression = `${formatCalcNumberBR(calcState.previous)} ${OP_SYMBOLS[nextOp]}`;
    renderCalculator();
  }

  function calcPercent() {
    if (calcState.hasError) return;
    const currentVal = Number(calcState.display);
    let pctResult;

    if (calcState.previous !== null && (calcState.operator === '+' || calcState.operator === '-')) {
      pctResult = roundCalcNumber((calcState.previous * currentVal) / 100);
    } else {
      pctResult = roundCalcNumber(currentVal / 100);
    }

    calcState.display = String(pctResult);
    calcState.waitingForOperand = false;
    renderCalculator();
  }

  function calcEvaluate() {
    if (calcState.hasError || !calcState.operator || calcState.previous === null) return;
    const currentVal = Number(calcState.display);
    const result = calcCompute(calcState.previous, currentVal, calcState.operator);

    if (!Number.isFinite(result)) {
      calcSetError('Divisão por zero');
      return;
    }

    calcState.expression = `${formatCalcNumberBR(calcState.previous)} ${OP_SYMBOLS[calcState.operator]} ${formatCalcNumberBR(currentVal)} =`;
    calcState.display = String(result);
    calcState.previous = null;
    calcState.operator = null;
    calcState.waitingForOperand = true;
    renderCalculator();
  }

  function calcApplyShortcut(shortcut) {
    if (calcState.hasError) calcClear();
    if (calcState.operator && !calcState.waitingForOperand) {
      calcEvaluate();
      if (calcState.hasError) return;
    }

    const currentVal = Number(calcState.display);
    if (!Number.isFinite(currentVal)) return;

    let result = currentVal;
    let expr = '';

    if (shortcut === 'half') {
      result = roundCalcNumber(currentVal / 2);
      expr = `${formatCalcNumberBR(currentVal)} ÷ 2 =`;
    } else if (shortcut === 'plus10') {
      result = roundCalcNumber(currentVal * 1.1);
      expr = `${formatCalcNumberBR(currentVal)} + 10% =`;
    } else if (shortcut === 'minus10') {
      result = roundCalcNumber(currentVal * 0.9);
      expr = `${formatCalcNumberBR(currentVal)} − 10% =`;
    }

    calcState.display = String(result);
    calcState.previous = null;
    calcState.operator = null;
    calcState.waitingForOperand = true;
    calcState.expression = expr;
    renderCalculator();
  }

  function calcSetError(msg) {
    calcState.display = msg;
    calcState.previous = null;
    calcState.operator = null;
    calcState.waitingForOperand = true;
    calcState.hasError = true;
    renderCalculator();
  }

  function loadCalcPosition() {
    if (calcState.pos) return calcState.pos;
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.CALC_POS));
      if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) {
        calcState.pos = { x: saved.x, y: saved.y };
        return calcState.pos;
      }
    } catch {
      // Ignore invalid saved position
    }
    // Default position: left side below header so the right-hand expense form stays visible
    calcState.pos = { x: 24, y: 88 };
    return calcState.pos;
  }

  function saveCalcPosition(x, y) {
    calcState.pos = { x, y };
    try {
      localStorage.setItem(STORAGE_KEYS.CALC_POS, JSON.stringify(calcState.pos));
    } catch {
      // Ignore storage errors
    }
  }

  function applyCalcPosition(x, y) {
    dom.calcModal.style.left = `${Math.round(x)}px`;
    dom.calcModal.style.top = `${Math.round(y)}px`;
  }

  function clampCalcPosition(persist = false) {
    const pos = loadCalcPosition();
    const margin = 12;
    const rect = dom.calcModal.getBoundingClientRect();
    const width = rect.width || 348;
    const height = rect.height || 460;

    const maxX = Math.max(margin, window.innerWidth - width - margin);
    const maxY = Math.max(margin, window.innerHeight - height - margin);

    const clampedX = Math.min(Math.max(margin, pos.x), maxX);
    const clampedY = Math.min(Math.max(margin, pos.y), maxY);

    applyCalcPosition(clampedX, clampedY);
    if (persist) {
      saveCalcPosition(clampedX, clampedY);
    } else {
      calcState.pos = { x: clampedX, y: clampedY };
    }
  }

  function initCalcDragAndDrop() {
    let dragging = false;
    let pointerId = null;
    let offsetX = 0;
    let offsetY = 0;

    dom.calcDragHandle.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      const rect = dom.calcModal.getBoundingClientRect();
      dragging = true;
      pointerId = e.pointerId;
      offsetX = e.clientX - rect.left;
      offsetY = e.clientY - rect.top;

      dom.calcModal.classList.add('is-dragging');
      dom.calcDragHandle.setPointerCapture(pointerId);
      e.preventDefault();
    });

    dom.calcDragHandle.addEventListener('pointermove', (e) => {
      if (!dragging || e.pointerId !== pointerId) return;

      const margin = 12;
      const rect = dom.calcModal.getBoundingClientRect();
      const maxX = Math.max(margin, window.innerWidth - rect.width - margin);
      const maxY = Math.max(margin, window.innerHeight - rect.height - margin);

      const nextX = Math.min(Math.max(margin, e.clientX - offsetX), maxX);
      const nextY = Math.min(Math.max(margin, e.clientY - offsetY), maxY);

      applyCalcPosition(nextX, nextY);
      calcState.pos = { x: nextX, y: nextY };
    });

    const finishDrag = (e) => {
      if (!dragging || e.pointerId !== pointerId) return;
      dragging = false;
      dom.calcModal.classList.remove('is-dragging');
      if (dom.calcDragHandle.hasPointerCapture(pointerId)) {
        dom.calcDragHandle.releasePointerCapture(pointerId);
      }
      pointerId = null;
      if (calcState.pos) {
        saveCalcPosition(calcState.pos.x, calcState.pos.y);
      }
    };

    dom.calcDragHandle.addEventListener('pointerup', finishDrag);
    dom.calcDragHandle.addEventListener('pointercancel', finishDrag);
  }

  function openCalculatorModal(seedFromForm) {
    if (seedFromForm) {
      const existingAmount = parseAmount(dom.txAmount.value);
      if (Number.isFinite(existingAmount) && existingAmount > 0) {
        calcState.display = String(existingAmount);
        calcState.previous = null;
        calcState.operator = null;
        calcState.waitingForOperand = false;
        calcState.expression = '';
        calcState.hasError = false;
      }
      if (calcState.isMinimized) {
        setCalcMinimized(false);
      }
    }

    calcState.isOpen = true;
    dom.calcModal.hidden = false;
    dom.btnOpenCalc.classList.add('is-active');
    dom.btnOpenCalc.setAttribute('aria-expanded', 'true');
    renderCalculator();
    clampCalcPosition(false);
    dom.calcModal.focus({ preventScroll: true });
  }

  function closeCalculatorModal() {
    calcState.isOpen = false;
    dom.calcModal.hidden = true;
    dom.btnOpenCalc.classList.remove('is-active');
    dom.btnOpenCalc.setAttribute('aria-expanded', 'false');
  }

  function toggleCalculatorModal() {
    if (calcState.isOpen) {
      closeCalculatorModal();
    } else {
      openCalculatorModal(false);
    }
  }

  function setCalcMinimized(minimized) {
    calcState.isMinimized = minimized;
    dom.calcBody.hidden = minimized;
    dom.calcModal.classList.toggle('is-minimized', minimized);
    dom.btnMinimizeCalc.setAttribute('aria-label', minimized ? 'Expandir calculadora' : 'Minimizar calculadora');
    dom.btnMinimizeCalc.title = minimized ? 'Expandir' : 'Minimizar';
    dom.btnMinimizeCalc.innerHTML = minimized
      ? '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" x2="14" y1="3" y2="10"/><line x1="3" x2="10" y1="21" y2="14"/></svg>'
      : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/></svg>';
    renderCalculator();
    if (calcState.isOpen) clampCalcPosition(false);
  }

  function toggleMinimizeCalculator() {
    setCalcMinimized(!calcState.isMinimized);
  }

  function flashCalcKey(selector) {
    const btn = dom.calcKeypad.querySelector(selector);
    if (!btn) return;
    btn.classList.add('is-pressed');
    setTimeout(() => btn.classList.remove('is-pressed'), 120);
  }

  function handleCalcKeydown(e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeCalculatorModal();
      return true;
    }

    if (/^[0-9]$/.test(e.key)) {
      e.preventDefault();
      calcInputDigit(e.key);
      flashCalcKey(`[data-calc-digit="${e.key}"]`);
      return true;
    } else if (e.key === ',' || e.key === '.') {
      e.preventDefault();
      calcInputDecimal();
      flashCalcKey('[data-calc-action="decimal"]');
      return true;
    } else if (['+', '-', '*', '/'].includes(e.key)) {
      e.preventDefault();
      calcHandleOperator(e.key);
      flashCalcKey(`[data-calc-op="${e.key}"]`);
      return true;
    } else if (e.key === '%') {
      e.preventDefault();
      calcPercent();
      flashCalcKey('[data-calc-action="percent"]');
      return true;
    } else if (e.key === 'Enter' || e.key === '=') {
      e.preventDefault();
      calcEvaluate();
      flashCalcKey('[data-calc-action="equals"]');
      return true;
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      calcBackspace();
      flashCalcKey('[data-calc-action="backspace"]');
      return true;
    } else if (e.key === 'Delete') {
      e.preventDefault();
      calcClear();
      flashCalcKey('[data-calc-action="clear"]');
      return true;
    }

    return false;
  }

  function copyCalcResult() {
    if (calcState.hasError) return;
    const val = Number(calcState.display);
    const textToCopy = Number.isFinite(val) ? formatInputAmount(val) : calcState.display;

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(textToCopy)
        .then(() => showToast(`Valor ${textToCopy} copiado!`, 'info', { duration: 2000 }))
        .catch(() => showToast('Não foi possível copiar o valor.', 'error'));
    } else {
      showToast(`Resultado: ${textToCopy}`, 'info', { duration: 2500 });
    }
  }

  function applyCalcToForm() {
    if (calcState.hasError) {
      showToast('Limpe o erro antes de usar o valor.', 'error');
      return;
    }

    if (calcState.operator && !calcState.waitingForOperand) {
      calcEvaluate();
      if (calcState.hasError) return;
    }

    const numericVal = Math.abs(Number(calcState.display));
    if (!Number.isFinite(numericVal) || numericVal <= 0) {
      showToast('Calcule um valor maior que zero para preencher a transação.', 'error');
      return;
    }

    const rounded = Math.round(numericVal * 100) / 100;
    dom.txAmount.value = formatInputAmount(rounded);
    dom.errorAmount.textContent = '';
    dom.txAmount.classList.remove('has-error');
    dom.txAmount.focus();
    showToast(`Valor ${formatCurrency(rounded)} preenchido no formulário.`, 'success', { duration: 2500 });
  }

  /* ==========================================================================
     Bootstrap
     ========================================================================== */

  function init() {
    initTheme();
    loadStorage();
    populateFormCategories('expense');
    dom.txDate.value = getTodayISO();
    updateFormDynamicState();
    bindEvents();
    renderAll();
  }

  init();
})();
