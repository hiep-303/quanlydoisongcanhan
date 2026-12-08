import React, { useState, useEffect } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { api } from '../../services/api';
import FinanceOverview from './FinanceOverview';
import BudgetDetailsView from './BudgetDetailsView';
import TransactionsHistoryView from './TransactionsHistoryView';
import IncomeModal from './IncomeModal';
import ExpenseModal from './ExpenseModal';

export default function FinancePage() {
  const outletCtx = useOutletContext();
  const [searchParams, setSearchParams] = useSearchParams();

  // Navigation view: 'overview' | 'budget-details' | 'history'
  const initialView = searchParams.get('view') || 'overview';
  const [currentView, setCurrentView] = useState(initialView);

  // Active modal: null | 'income' | 'expense' | 'transfer' | 'new-transaction'
  const [activeModal, setActiveModal] = useState(null);

  // Real backend data states
  const [transactions, setTransactions] = useState(() => {
    try {
      const cached = localStorage.getItem('lifehub_user_transactions');
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });
  const computeNetWorthFromTxs = (txList = []) => {
    const inc = txList
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + (parseFloat(t.amount) || 0), 0);
    const exp = txList
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + (parseFloat(t.amount) || 0), 0);
    return inc - exp;
  };

  const [budgets, setBudgets] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [goals, setGoals] = useState([]);
  const [netWorth, setNetWorth] = useState(() => computeNetWorthFromTxs(transactions));
  const [loading, setLoading] = useState(true);

  const fetchFinanceData = async () => {
    try {
      setLoading(true);
      const nowMonth = new Date().toISOString().substring(0, 7);
      const [txRes, bgRes, anRes, goalsRes] = await Promise.all([
        api.get('/finance/transactions?limit=200'),
        api.get(`/finance/budgets?monthYear=${nowMonth}`),
        api.get(`/finance/analytics?monthYear=${nowMonth}`),
        api.get('/goals?domain=finance')
      ]);

      if (txRes.success) {
        const apiTxs = Array.isArray(txRes.data) ? txRes.data : [];
        let localGoalTxs = [];
        try {
          const cached = localStorage.getItem('lifehub_user_transactions');
          if (cached) {
            const parsed = JSON.parse(cached);
            if (Array.isArray(parsed)) {
              const apiIds = new Set(apiTxs.map((t) => String(t.id)));
              localGoalTxs = parsed.filter(
                (t) => t && String(t.id).startsWith('tx_goal_') && !apiIds.has(String(t.id))
              );
            }
          }
        } catch {}

        const mergedTxs = [...localGoalTxs, ...apiTxs];
        setTransactions(mergedTxs);
        setNetWorth(computeNetWorthFromTxs(mergedTxs));
        try {
          localStorage.setItem('lifehub_user_transactions', JSON.stringify(mergedTxs));
        } catch {}
      }
      if (bgRes.success) setBudgets(bgRes.data || []);
      if (anRes.success) {
        setAnalytics(anRes.data || null);
      }
      if (goalsRes.success) setGoals(goalsRes.data || []);
    } catch (err) {
      console.error('Lỗi nạp dữ liệu tài chính:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFinanceData();
  }, []);

  // Sync view with URL search param
  const switchView = (viewName) => {
    setCurrentView(viewName);
    if (viewName === 'overview') {
      setSearchParams({});
    } else {
      setSearchParams({ view: viewName });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Transaction save handler
  const handleSaveTransaction = async (payload) => {
    try {
      const numAmount = parseFloat(payload.amount) || 0;
      if (payload.type === 'expense') {
        setNetWorth((prev) => Math.max(0, prev - numAmount));
      } else if (payload.type === 'income') {
        setNetWorth((prev) => prev + numAmount);
      }

      const res = await api.post('/finance/transactions', payload);
      if (res.success) {
        if (res.data) {
          setTransactions((prev) => [res.data, ...prev]);
        }
        await fetchFinanceData();
      }
      return res;
    } catch (err) {
      console.error('Lỗi lưu giao dịch:', err);
      throw err;
    }
  };

  // CSV export handler
  const handleExportCsv = async () => {
    try {
      const nowMonth = new Date().toISOString().substring(0, 7);
      await api.downloadCsv('/reports/export-csv?type=transactions', `sao_ke_giao_dich_${nowMonth}.csv`);
    } catch (err) {
      alert(err.message || 'Lỗi xuất sao kê.');
    }
  };

  return (
    <div className="velox-finance w-full min-h-screen bg-surface text-on-surface">
      {/* 1. Main View: Overview Dashboard (Screen 1) */}
      {currentView === 'overview' && (
        <FinanceOverview
          analytics={analytics}
          budgets={budgets}
          goals={goals}
          netWorth={netWorth}
          onOpenBudgetDetails={() => switchView('budget-details')}
          onOpenExpense={() => setActiveModal('expense')}
          onOpenHistory={() => switchView('history')}
          onOpenIncome={() => setActiveModal('income')}
          onOpenNewTransaction={() => setActiveModal('new-transaction')}
          onOpenSidebar={outletCtx?.openSidebar}
          onOpenTransfer={() => setActiveModal('transfer')}
          transactions={transactions}
        />
      )}

      {/* 2. Stack View: Budget Details (Screen 5) */}
      {currentView === 'budget-details' && (
        <BudgetDetailsView
          analytics={analytics}
          budgets={budgets}
          onAddExpense={() => setActiveModal('expense')}
          onBack={() => switchView('overview')}
          transactions={transactions}
        />
      )}

      {/* 3. Stack View: Transactions History (Screen 6) */}
      {currentView === 'history' && (
        <TransactionsHistoryView
          analytics={analytics}
          onAddTransaction={() => setActiveModal('expense')}
          onBack={() => switchView('overview')}
          onExportCsv={handleExportCsv}
          transactions={transactions}
        />
      )}

      {/* Modal: Ghi nhận Thu nhập & Chi tiêu (Hợp nhất chuyển động mượt mà) */}
      <IncomeModal
        currentBudgets={budgets}
        initialType={activeModal === 'expense' ? 'expense' : 'income'}
        isOpen={activeModal === 'income' || activeModal === 'expense'}
        onClose={() => setActiveModal(null)}
        onSaveSuccess={handleSaveTransaction}
      />
    </div>
  );
}
