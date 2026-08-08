import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, Filter, Download, Upload, Plus, ChevronDown, ChevronUp,
  Check, X, Edit3, Trash2, MoreHorizontal, AlertTriangle, FileText,
  Calendar, Tag, CreditCard, ArrowUpRight, ArrowDownRight, RefreshCw,
  ChevronLeft, ChevronRight, CheckSquare, Square, Loader2, RotateCcw,
  Repeat, Eye, SplitSquareHorizontal,
} from 'lucide-react';
import {
  getTransactions, getReviewQueue, updateTransaction, addManualTransaction,
  deleteTransaction, bulkDeleteTransactions, bulkUpdateTransactions,
  importCSV, exportCSV, getCategories, createCategory,
} from '../../services/api';
import { createPortal } from 'react-dom';

function ModalPortal({ children }) {
  return createPortal(children, document.body);
}

// Default categories — mirrors backend
const DEFAULT_CATEGORIES = [
  'Food & Dining', 'Groceries', 'Shopping', 'Housing & Rent', 'Utilities',
  'Transportation', 'Fuel', 'Entertainment', 'Health & Medical', 'Insurance',
  'Education', 'Personal Care', 'Clothing', 'Travel', 'Gifts & Donations',
  'Bills & Subscriptions', 'Salary & Income', 'Freelance', 'Investments',
  'Dividends', 'Refunds', 'Cash Withdrawal', 'Bank Transfer',
  'EMI / Loan Payment', 'Taxes', 'Miscellaneous', 'Uncategorized',
];

const SOURCE_BADGES = {
  Manual: { color: 'bg-blue-500/20 text-blue-400 border-blue-500/30', label: 'Manual' },
  'Email-parsed': { color: 'bg-purple-500/20 text-purple-400 border-purple-500/30', label: 'Email' },
  CSV: { color: 'bg-amber-500/20 text-amber-400 border-amber-500/30', label: 'CSV' },
};

// Format currency in INR
const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
};

// Format date
const formatDate = (dateStr) => {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now - date;
  const oneDay = 86400000;

  if (diff < oneDay && date.getDate() === now.getDate()) {
    return `Today, ${date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`;
  }
  if (diff < 2 * oneDay && date.getDate() === now.getDate() - 1) {
    return 'Yesterday';
  }
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

export default function Transactions() {
  // Tab state
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'review'

  // Data
  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [categories, setCategories] = useState([]);

  // Add a separate local state for the raw input, debounce it into filters.search
  const [searchInput, setSearchInput] = useState('');

  useEffect(() => {
    const handle = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: searchInput }));
      setPagination((prev) => ({ ...prev, page: 1 }));
    }, 400);
    return () => clearTimeout(handle);
  }, [searchInput]);

  // Generic helper — every filter change should go through this, not setFilters directly
  const updateFilter = (patch) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  // Filters
  const [filters, setFilters] = useState({
    search: '',
    category: '',
    source: '',
    direction: '',
    startDate: '',
    endDate: '',
    sortBy: 'date',
    sortOrder: 'desc',
  });
  const [showFilters, setShowFilters] = useState(false);

  // Selection for bulk actions
  const [selectedIds, setSelectedIds] = useState(new Set());

  // Modals & drawers
  const [detailDrawer, setDetailDrawer] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showBulkCategoryModal, setShowBulkCategoryModal] = useState(false);

  // Fetch categories on mount
  useEffect(() => {
    fetchCategories();
  }, []);

  // Fetch transactions when tab, filters, or page changes
  useEffect(() => {
    fetchTransactions();
    setSelectedIds(new Set());
  }, [activeTab, filters, pagination.page]);

  const fetchCategories = async () => {
    const res = await getCategories();
    if (res.success) {
      setCategories(res.data);
    }
  };

  const fetchTransactions = async () => {
    setIsLoading(true);
    const fetchFn = activeTab === 'review' ? getReviewQueue : getTransactions;
    const res = await fetchFn({
      page: pagination.page,
      limit: pagination.limit,
      ...filters,
    });

    if (res.success) {
      setTransactions(res.data);
      setPagination((prev) => ({ ...prev, ...res.pagination }));
    }
    setIsLoading(false);
  };

  const handleSort = (field) => {
    setFilters((prev) => ({
      ...prev,
      sortBy: field,
      sortOrder: prev.sortBy === field && prev.sortOrder === 'asc' ? 'desc' : 'asc',
    }));
  };

  const handleSelectAll = () => {
    if (selectedIds.size === transactions.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(transactions.map((t) => t.id)));
    }
  };

  const handleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBulkDelete = async () => {
    if (!window.confirm(`Delete ${selectedIds.size} transaction(s)?`)) return;
    const res = await bulkDeleteTransactions([...selectedIds]);
    if (res.success) {
      setSelectedIds(new Set());
      fetchTransactions();
    }
  };

  const handleBulkRecategorize = async (category) => {
    const res = await bulkUpdateTransactions([...selectedIds], { category });
    if (res.success) {
      setSelectedIds(new Set());
      setShowBulkCategoryModal(false);
      fetchTransactions();
    }
  };

  const handleApproveReview = async (id) => {
    const res = await updateTransaction(id, { status: 'confirmed' });
    if (res.success) fetchTransactions();
  };

  const handleBulkApprove = async () => {
    const res = await bulkUpdateTransactions([...selectedIds], { status: 'confirmed' });
    if (res.success) {
      setSelectedIds(new Set());
      fetchTransactions();
    }
  };

  const SortIcon = ({ field }) => {
    if (filters.sortBy !== field) return <ChevronDown size={14} className="opacity-30" />;
    return filters.sortOrder === 'asc' ? <ChevronUp size={14} className="text-[#00F0FF]" /> : <ChevronDown size={14} className="text-[#00F0FF]" />;
  };

  const allCategoryNames = categories.length > 0
    ? categories.map((c) => c.name)
    : DEFAULT_CATEGORIES;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-end mb-2">
        <div>
          <h1 className="text-3xl font-bold mb-1 tracking-tight">Transactions</h1>
          <p className="text-gray-400">Your single source of truth — every rupee in or out.</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => exportCSV(filters)}
            className="bg-white/5 border border-white/10 hover:bg-white/10 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
          >
            <Download size={16} /> Export CSV
          </button>
          <button
            onClick={() => setShowImportModal(true)}
            className="bg-white/5 border border-white/10 hover:bg-white/10 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
          >
            <Upload size={16} /> Import CSV
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-[#00F0FF] text-[#050507] hover:shadow-[0_0_15px_rgba(0,240,255,0.4)] px-4 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2"
          >
            <Plus size={16} /> Add Transaction
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-white/[0.03] border border-white/5 rounded-xl p-1 w-fit">
        <button
          onClick={() => { setActiveTab('all'); setPagination((p) => ({ ...p, page: 1 })); }}
          className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === 'all'
            ? 'bg-white/10 text-white shadow-sm'
            : 'text-gray-400 hover:text-white'
            }`}
        >
          All Transactions
        </button>
        <button
          onClick={() => { setActiveTab('review'); setPagination((p) => ({ ...p, page: 1 })); }}
          className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2 ${activeTab === 'review'
            ? 'bg-amber-500/20 text-amber-400 shadow-sm'
            : 'text-gray-400 hover:text-white'
            }`}
        >
          <AlertTriangle size={14} /> Review Queue
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-4">
        <div className="flex items-center gap-4">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
            <input
              type="text"
              placeholder="Search by merchant, description, or category..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-lg py-2 pl-9 pr-4 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-[#00F0FF] transition-all"
            />
          </div>

          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-all ${showFilters
              ? 'bg-[#00F0FF]/10 border-[#00F0FF]/30 text-[#00F0FF]'
              : 'bg-white/5 border-white/10 text-gray-400 hover:text-white'
              }`}
          >
            <Filter size={16} /> Filters
          </button>

          {/* Active filter count */}
          {(filters.category || filters.source || filters.direction || filters.startDate || filters.endDate || filters.account) && (
            <button
              onClick={() => {
                setFilters((prev) => ({ ...prev, category: '', source: '', direction: '', startDate: '', endDate: '', account: '' }));
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              className="flex items-center gap-1 text-xs text-red-400 hover:text-red-300 transition-colors"
            >
              <RotateCcw size={12} /> Clear filters
            </button>
          )}
        </div>

        {/* Expanded filters */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-4 pt-4 border-t border-white/5">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-gray-400">Start Date</label>
                  <input
                    type="date"
                    value={filters.startDate}
                    onChange={(e) => updateFilter({ startDate: e.target.value })}
                    className="w-full bg-black/40 border border-white/10 rounded-lg py-1.5 px-3 text-sm text-white focus:outline-none focus:border-[#00F0FF] transition-all"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-gray-400">End Date</label>
                  <input
                    type="date"
                    value={filters.endDate}
                    onChange={(e) => updateFilter({ endDate: e.target.value })}
                    className="w-full bg-black/40 border border-white/10 rounded-lg py-1.5 px-3 text-sm text-white focus:outline-none focus:border-[#00F0FF] transition-all"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-gray-400">Category</label>
                  <select
                    value={filters.category}
                    onChange={(e) => updateFilter({ category: e.target.value })}
                    className="w-full bg-black/40 border border-white/10 rounded-lg py-1.5 px-3 text-sm text-white focus:outline-none focus:border-[#00F0FF] transition-all appearance-none"
                  >
                    <option value="">All Categories</option>
                    {allCategoryNames.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-gray-400">Source</label>
                  <select
                    value={filters.source}
                    onChange={(e) => updateFilter({ source: e.target.value })}
                    className="w-full bg-black/40 border border-white/10 rounded-lg py-1.5 px-3 text-sm text-white focus:outline-none focus:border-[#00F0FF] transition-all appearance-none"
                  >
                    <option value="">All Sources</option>
                    <option value="Manual">Manual</option>
                    <option value="Email-parsed">Email-parsed</option>
                    <option value="CSV">CSV Import</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-gray-400">Direction</label>
                  <select
                    value={filters.direction}
                    onChange={(e) => updateFilter({ direction: e.target.value })}
                    className="w-full bg-black/40 border border-white/10 rounded-lg py-1.5 px-3 text-sm text-white focus:outline-none focus:border-[#00F0FF] transition-all appearance-none"
                  >
                    <option value="">All</option>
                    <option value="CREDIT">Credit (Income)</option>
                    <option value="DEBIT">Debit (Expense)</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-gray-400">Account</label>
                  <input
                    type="text"
                    placeholder="e.g. HDFC Savings"
                    value={filters.account || ''}
                    onChange={(e) => updateFilter({ account: e.target.value })}
                    className="w-full bg-black/40 border border-white/10 rounded-lg py-1.5 px-3 text-sm text-white focus:outline-none focus:border-[#00F0FF] transition-all"
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bulk Actions Bar */}
      <AnimatePresence>
        {selectedIds.size > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-[#00F0FF]/5 border border-[#00F0FF]/20 rounded-xl px-5 py-3 flex items-center gap-4"
          >
            <span className="text-sm font-semibold text-[#00F0FF]">
              {selectedIds.size} selected
            </span>
            <div className="h-4 w-px bg-white/10" />
            <button
              onClick={() => setShowBulkCategoryModal(true)}
              className="text-sm text-gray-300 hover:text-white transition-colors flex items-center gap-1.5"
            >
              <Tag size={14} /> Re-categorize
            </button>
            {activeTab === 'review' && (
              <button
                onClick={handleBulkApprove}
                className="text-sm text-green-400 hover:text-green-300 transition-colors flex items-center gap-1.5"
              >
                <Check size={14} /> Approve All
              </button>
            )}
            <button
              onClick={handleBulkDelete}
              className="text-sm text-red-400 hover:text-red-300 transition-colors flex items-center gap-1.5"
            >
              <Trash2 size={14} /> Delete
            </button>
            <button
              onClick={() => setSelectedIds(new Set())}
              className="ml-auto text-sm text-gray-400 hover:text-white transition-colors"
            >
              Clear
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Table */}
      <div className="bg-white/[0.02] border border-white/5 rounded-2xl overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="animate-spin text-[#00F0FF]" size={32} />
          </div>
        ) : transactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-gray-400">
            <FileText size={48} className="mb-4 opacity-40" />
            <p className="text-lg font-medium mb-1">
              {activeTab === 'review' ? 'Review queue is empty' : 'No transactions found'}
            </p>
            <p className="text-sm">
              {activeTab === 'review'
                ? 'All imported transactions have been reviewed.'
                : 'Add your first transaction or import a CSV to get started.'
              }
            </p>
            {activeTab === 'all' && (
              <button
                onClick={() => setShowAddModal(true)}
                className="mt-6 bg-[#00F0FF] text-[#050507] font-bold px-6 py-2.5 rounded-lg text-sm hover:shadow-[0_0_15px_rgba(0,240,255,0.4)] transition-all"
              >
                + Add Transaction
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-gray-400 uppercase bg-black/20 border-b border-white/5">
                  <tr>
                    <th className="px-4 py-3 w-10">
                      <button onClick={handleSelectAll} className="text-gray-400 hover:text-white transition-colors">
                        {selectedIds.size === transactions.length && transactions.length > 0
                          ? <CheckSquare size={16} className="text-[#00F0FF]" />
                          : <Square size={16} />
                        }
                      </button>
                    </th>
                    <th className="px-4 py-3 font-medium cursor-pointer hover:text-white transition-colors" onClick={() => handleSort('date')}>
                      <div className="flex items-center gap-1">Date <SortIcon field="date" /></div>
                    </th>
                    <th className="px-4 py-3 font-medium cursor-pointer hover:text-white transition-colors" onClick={() => handleSort('merchant')}>
                      <div className="flex items-center gap-1">Merchant <SortIcon field="merchant" /></div>
                    </th>
                    <th className="px-4 py-3 font-medium cursor-pointer hover:text-white transition-colors" onClick={() => handleSort('category')}>
                      <div className="flex items-center gap-1">Category <SortIcon field="category" /></div>
                    </th>
                    <th className="px-4 py-3 font-medium">Account</th>
                    <th className="px-4 py-3 font-medium text-right cursor-pointer hover:text-white transition-colors" onClick={() => handleSort('amount')}>
                      <div className="flex items-center gap-1 justify-end">Amount <SortIcon field="amount" /></div>
                    </th>
                    <th className="px-4 py-3 font-medium">Source</th>
                    {activeTab === 'review' && <th className="px-4 py-3 font-medium">Confidence</th>}
                    <th className="px-4 py-3 font-medium w-10"></th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx) => (
                    <tr
                      key={tx.id}
                      className={`border-b border-white/5 hover:bg-white/[0.02] transition-colors group cursor-pointer ${selectedIds.has(tx.id) ? 'bg-[#00F0FF]/5' : ''
                        }`}
                      onClick={() => setDetailDrawer(tx)}
                    >
                      <td className="px-4 py-4" onClick={(e) => e.stopPropagation()}>
                        <button onClick={() => handleSelect(tx.id)} className="text-gray-400 hover:text-white transition-colors">
                          {selectedIds.has(tx.id)
                            ? <CheckSquare size={16} className="text-[#00F0FF]" />
                            : <Square size={16} />
                          }
                        </button>
                      </td>
                      <td className="px-4 py-4 text-gray-300 whitespace-nowrap">{formatDate(tx.date)}</td>
                      <td className="px-4 py-4 font-medium text-white">
                        {tx.merchant || tx.description || '—'}
                      </td>
                      <td className="px-4 py-4">
                        <span className="bg-white/5 border border-white/10 px-2.5 py-1 rounded-md text-xs font-medium text-gray-300">
                          {tx.category}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-gray-400 text-xs">{tx.account || '—'}</td>
                      <td className={`px-4 py-4 text-right font-bold whitespace-nowrap ${tx.transactionType === 'CREDIT' ? 'text-green-400' : 'text-white'
                        }`}>
                        <div className="flex items-center justify-end gap-1.5">
                          {tx.transactionType === 'CREDIT'
                            ? <ArrowUpRight size={14} className="text-green-400" />
                            : <ArrowDownRight size={14} className="text-red-400 opacity-50" />
                          }
                          {tx.transactionType === 'CREDIT' ? '+' : '-'}{formatCurrency(tx.amount)}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-1 rounded border ${SOURCE_BADGES[tx.source]?.color || 'bg-gray-500/20 text-gray-400 border-gray-500/30'
                          }`}>
                          {SOURCE_BADGES[tx.source]?.label || tx.source}
                        </span>
                      </td>
                      {activeTab === 'review' && (
                        <td className="px-4 py-4" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center gap-2">
                            <div className="w-16 h-1.5 bg-white/10 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${tx.confidence >= 0.8 ? 'bg-green-400' : tx.confidence >= 0.5 ? 'bg-amber-400' : 'bg-red-400'
                                  }`}
                                style={{ width: `${tx.confidence * 100}%` }}
                              />
                            </div>
                            <span className="text-xs text-gray-400">{Math.round(tx.confidence * 100)}%</span>
                          </div>
                        </td>
                      )}
                      <td className="px-4 py-4" onClick={(e) => e.stopPropagation()}>
                        {activeTab === 'review' ? (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleApproveReview(tx.id)}
                              className="p-1.5 rounded-lg bg-green-500/10 text-green-400 hover:bg-green-500/20 transition-colors"
                              title="Approve"
                            >
                              <Check size={14} />
                            </button>
                            <button
                              onClick={() => setDetailDrawer(tx)}
                              className="p-1.5 rounded-lg bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white transition-colors"
                              title="Edit"
                            >
                              <Edit3 size={14} />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setDetailDrawer(tx)}
                            className="p-1.5 rounded-lg opacity-0 group-hover:opacity-100 bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white transition-all"
                          >
                            <MoreHorizontal size={14} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-between px-6 py-4 border-t border-white/5">
                <p className="text-sm text-gray-400">
                  Showing {((pagination.page - 1) * pagination.limit) + 1}–{Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    disabled={pagination.page === 1}
                    onClick={() => setPagination((p) => ({ ...p, page: p.page - 1 }))}
                    className="p-2 rounded-lg bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  {Array.from({ length: Math.min(pagination.totalPages, 5) }, (_, i) => {
                    let pageNum;
                    if (pagination.totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (pagination.page <= 3) {
                      pageNum = i + 1;
                    } else if (pagination.page >= pagination.totalPages - 2) {
                      pageNum = pagination.totalPages - 4 + i;
                    } else {
                      pageNum = pagination.page - 2 + i;
                    }
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setPagination((p) => ({ ...p, page: pageNum }))}
                        className={`w-8 h-8 rounded-lg text-sm font-medium transition-all ${pageNum === pagination.page
                          ? 'bg-[#00F0FF]/20 text-[#00F0FF] border border-[#00F0FF]/30'
                          : 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'
                          }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                  <button
                    disabled={pagination.page === pagination.totalPages}
                    onClick={() => setPagination((p) => ({ ...p, page: p.page + 1 }))}
                    className="p-2 rounded-lg bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* ==========================================
          DETAIL DRAWER (Slide-in from right)
         ========================================== */}
      <AnimatePresence>
        {detailDrawer && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
              onClick={() => setDetailDrawer(null)}
            />
            {/* Drawer */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="fixed right-0 top-0 h-full w-full max-w-md bg-[#0a0a0f] border-l border-white/10 z-50 flex flex-col overflow-hidden"
            >
              <DetailDrawerContent
                transaction={detailDrawer}
                categories={allCategoryNames}
                onClose={() => setDetailDrawer(null)}
                onUpdate={async (id, data) => {
                  const res = await updateTransaction(id, data);
                  if (res.success) {
                    fetchTransactions();
                    setDetailDrawer(res.data);
                  }
                  return res;
                }}
                onDelete={async (id) => {
                  const res = await deleteTransaction(id);
                  if (res.success) {
                    setDetailDrawer(null);
                    fetchTransactions();
                  }
                }}
                onApprove={async (id) => {
                  await handleApproveReview(id);
                  setDetailDrawer(null);
                }}
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ==========================================
          ADD TRANSACTION MODAL
         ========================================== */}
      <AnimatePresence>
        {showAddModal && (
          <AddTransactionModal
            categories={allCategoryNames}
            onClose={() => setShowAddModal(false)}
            onSubmit={async (data) => {
              const res = await addManualTransaction(data);
              if (res.success) {
                setShowAddModal(false);
                fetchTransactions();
              }
              return res;
            }}
          />
        )}
      </AnimatePresence>

      {/* ==========================================
          IMPORT CSV MODAL
         ========================================== */}
      <AnimatePresence>
        {showImportModal && (
          <ImportCSVModal
            onClose={() => setShowImportModal(false)}
            onImport={async (file) => {
              const res = await importCSV(file);
              if (res.success) {
                setShowImportModal(false);
                setActiveTab('review');
                fetchTransactions();
              }
              return res;
            }}
          />
        )}
      </AnimatePresence>

      {/* ==========================================
          BULK CATEGORY MODAL
         ========================================== */}
      <AnimatePresence>
        {showBulkCategoryModal && (
          <CategoryPickerModal
            categories={allCategoryNames}
            onClose={() => setShowBulkCategoryModal(false)}
            onSelect={handleBulkRecategorize}
            title={`Re-categorize ${selectedIds.size} transaction(s)`}
          />
        )}
      </AnimatePresence>
    </div>
  );
}


// ==========================================
// SUB-COMPONENT: Detail Drawer Content
// ==========================================
function DetailDrawerContent({ transaction, categories, onClose, onUpdate, onDelete, onApprove }) {
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    category: transaction.category,
    merchant: transaction.merchant || '',
    description: transaction.description || '',
    isRecurring: transaction.isRecurring,
    amount: transaction.amount,
    transactionType: transaction.transactionType,
  });
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    await onUpdate(transaction.id, editData);
    setIsSaving(false);
    setIsEditing(false);
  };

  return (
    <>
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-white/10">
        <h3 className="text-lg font-bold">Transaction Details</h3>
        <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors">
          <X size={18} />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Amount display */}
        <div className="text-center py-4">
          <div className={`text-4xl font-bold ${transaction.transactionType === 'CREDIT' ? 'text-green-400' : 'text-white'}`}>
            {transaction.transactionType === 'CREDIT' ? '+' : '-'}{formatCurrency(transaction.amount)}
          </div>
          <p className="text-gray-400 mt-2">{formatDate(transaction.date)}</p>
        </div>

        {/* Info fields */}
        <div className="space-y-4">
          <DetailField label="Merchant" value={isEditing ? (
            <input
              value={editData.merchant}
              onChange={(e) => setEditData((p) => ({ ...p, merchant: e.target.value }))}
              className="w-full bg-black/40 border border-white/10 rounded-lg py-1.5 px-3 text-sm text-white focus:outline-none focus:border-[#00F0FF]"
            />
          ) : (transaction.merchant || '—')} />

          <DetailField label="Category" value={isEditing ? (
            <select
              value={editData.category}
              onChange={(e) => setEditData((p) => ({ ...p, category: e.target.value }))}
              className="w-full bg-black/40 border border-white/10 rounded-lg py-1.5 px-3 text-sm text-white focus:outline-none focus:border-[#00F0FF] appearance-none"
            >
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          ) : (
            <span className="bg-white/5 border border-white/10 px-2.5 py-1 rounded-md text-xs font-medium text-gray-300 inline-block">
              {transaction.category}
            </span>
          )} />

          <DetailField label="Description" value={isEditing ? (
            <textarea
              value={editData.description}
              onChange={(e) => setEditData((p) => ({ ...p, description: e.target.value }))}
              rows={2}
              className="w-full bg-black/40 border border-white/10 rounded-lg py-1.5 px-3 text-sm text-white focus:outline-none focus:border-[#00F0FF] resize-none"
            />
          ) : (transaction.description || '—')} />

          <DetailField label="Account" value={transaction.account || '—'} />

          <DetailField label="Source" value={
            <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-1 rounded border ${SOURCE_BADGES[transaction.source]?.color || 'bg-gray-500/20 text-gray-400 border-gray-500/30'
              }`}>
              {SOURCE_BADGES[transaction.source]?.label || transaction.source}
            </span>
          } />

          {transaction.sourceRef && (
            <DetailField label="Source Reference" value={
              <span className="text-xs text-gray-400">{transaction.sourceRef}</span>
            } />
          )}

          <DetailField label="Recurring" value={isEditing ? (
            <button
              onClick={() => setEditData((p) => ({ ...p, isRecurring: !p.isRecurring }))}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium border transition-all ${editData.isRecurring
                ? 'bg-[#00F0FF]/10 border-[#00F0FF]/30 text-[#00F0FF]'
                : 'bg-white/5 border-white/10 text-gray-400'
                }`}
            >
              <Repeat size={14} /> {editData.isRecurring ? 'Yes' : 'No'}
            </button>
          ) : (
            <span className="flex items-center gap-1.5 text-sm">
              <Repeat size={14} className={transaction.isRecurring ? 'text-[#00F0FF]' : 'text-gray-500'} />
              {transaction.isRecurring ? 'Yes' : 'No'}
            </span>
          )} />

          {transaction.status === 'pending_review' && (
            <DetailField label="Confidence" value={
              <div className="flex items-center gap-3">
                <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${transaction.confidence >= 0.8 ? 'bg-green-400' : transaction.confidence >= 0.5 ? 'bg-amber-400' : 'bg-red-400'
                      }`}
                    style={{ width: `${transaction.confidence * 100}%` }}
                  />
                </div>
                <span className="text-sm font-medium text-gray-300">{Math.round(transaction.confidence * 100)}%</span>
              </div>
            } />
          )}
        </div>
      </div>

      {/* Actions footer */}
      <div className="p-6 border-t border-white/10 space-y-3">
        {isEditing ? (
          <div className="flex gap-3">
            <button
              onClick={() => setIsEditing(false)}
              className="flex-1 bg-white/5 border border-white/10 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-white/10 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="flex-1 bg-[#00F0FF] text-[#050507] py-2.5 rounded-xl text-sm font-bold hover:shadow-[0_0_15px_rgba(0,240,255,0.4)] transition-all flex justify-center items-center gap-2"
            >
              {isSaving ? <Loader2 className="animate-spin" size={16} /> : 'Save Changes'}
            </button>
          </div>
        ) : (
          <>
            <div className="flex gap-3">
              <button
                onClick={() => setIsEditing(true)}
                className="flex-1 bg-white/5 border border-white/10 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-white/10 transition-colors flex justify-center items-center gap-2"
              >
                <Edit3 size={14} /> Edit
              </button>
              {transaction.status === 'pending_review' && (
                <button
                  onClick={() => onApprove(transaction.id)}
                  className="flex-1 bg-green-500/20 border border-green-500/30 text-green-400 py-2.5 rounded-xl text-sm font-bold hover:bg-green-500/30 transition-colors flex justify-center items-center gap-2"
                >
                  <Check size={14} /> Approve
                </button>
              )}
            </div>
            <button
              onClick={() => {
                if (window.confirm('Delete this transaction?')) {
                  onDelete(transaction.id);
                }
              }}
              className="w-full bg-red-500/10 border border-red-500/20 text-red-400 py-2.5 rounded-xl text-sm font-medium hover:bg-red-500/20 transition-colors flex justify-center items-center gap-2"
            >
              <Trash2 size={14} /> Delete Transaction
            </button>
          </>
        )}
      </div>
    </>
  );
}

function DetailField({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="text-sm text-gray-400 shrink-0 pt-0.5">{label}</span>
      <div className="text-sm text-white text-right flex-1">{value}</div>
    </div>
  );
}


// ==========================================
// SUB-COMPONENT: Add Transaction Modal
// ==========================================
function AddTransactionModal({ categories, onClose, onSubmit }) {
  const [formData, setFormData] = useState({
    amount: '',
    transactionType: 'DEBIT',
    category: 'Uncategorized',
    merchant: '',
    account: '',
    description: '',
    date: new Date().toISOString().split('T')[0],
    isRecurring: false,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.amount) {
      setError('Amount is required.');
      return;
    }
    setIsLoading(true);
    setError('');
    const res = await onSubmit(formData);
    setIsLoading(false);
    if (!res.success) {
      setError(res.message);
    }
  };

  return (
    <ModalPortal>
      {/* Backdrop: Keep this semi-transparent but slightly darker for contrast */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/75 backdrop-blur-md z-40" // Increased opacity and blur
        onClick={onClose}
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <div
          /* CHANGED: Removed /50 to make the modal background completely solid */
          className="bg-[#0a0a0f] border border-white/10 rounded-2xl p-6 w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold">Add Transaction</h3>
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors">
              <X size={18} />
            </button>
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm p-3 rounded-xl mb-4">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Type toggle */}
            <div className="flex gap-2 bg-white/[0.03] rounded-xl p-1 border border-white/5">
              <button
                type="button"
                onClick={() => setFormData((p) => ({ ...p, transactionType: 'DEBIT' }))}
                className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${formData.transactionType === 'DEBIT'
                  ? 'bg-red-500/20 text-red-400'
                  : 'text-gray-400 hover:text-white'
                  }`}
              >
                <ArrowDownRight size={14} className="inline mr-1" /> Expense
              </button>
              <button
                type="button"
                onClick={() => setFormData((p) => ({ ...p, transactionType: 'CREDIT' }))}
                className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${formData.transactionType === 'CREDIT'
                  ? 'bg-green-500/20 text-green-400'
                  : 'text-gray-400 hover:text-white'
                  }`}
              >
                <ArrowUpRight size={14} className="inline mr-1" /> Income
              </button>
            </div>

            {/* Amount */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-400">Amount (₹)</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-bold">₹</span>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={formData.amount}
                  onChange={(e) => setFormData((p) => ({ ...p, amount: e.target.value }))}
                  placeholder="0.00"
                  /* CHANGED: Made inputs slightly darker (bg-black/60) to contrast against solid modal */
                  className="w-full bg-black/60 border border-white/10 rounded-lg py-2.5 pl-8 pr-4 text-white text-lg font-bold focus:outline-none focus:border-[#00F0FF] transition-all"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-gray-400">Date</label>
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData((p) => ({ ...p, date: e.target.value }))}
                  className="w-full bg-black/60 border border-white/10 rounded-lg py-2 px-3 text-sm text-white focus:outline-none focus:border-[#00F0FF] transition-all"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-gray-400">Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData((p) => ({ ...p, category: e.target.value }))}
                  className="w-full bg-black/60 border border-white/10 rounded-lg py-2 px-3 text-sm text-white focus:outline-none focus:border-[#00F0FF] transition-all appearance-none"
                >
                  {categories.map((c) => (
                    <option key={c} value={c} className="bg-[#0a0a0f] text-white">
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-400">Merchant / Payee</label>
              <input
                type="text"
                value={formData.merchant}
                onChange={(e) => setFormData((p) => ({ ...p, merchant: e.target.value }))}
                placeholder="e.g. Amazon, Swiggy, Employer Name"
                className="w-full bg-black/60 border border-white/10 rounded-lg py-2 px-3 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-[#00F0FF] transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-400">Account</label>
              <input
                type="text"
                value={formData.account}
                onChange={(e) => setFormData((p) => ({ ...p, account: e.target.value }))}
                placeholder="e.g. HDFC Savings, Paytm Wallet"
                className="w-full bg-black/60 border border-white/10 rounded-lg py-2 px-3 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-[#00F0FF] transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-400">Description (optional)</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
                placeholder="Any notes about this transaction..."
                rows={2}
                className="w-full bg-black/60 border border-white/10 rounded-lg py-2 px-3 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-[#00F0FF] transition-all resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-[#00F0FF] text-[#050507] font-bold py-3 rounded-xl hover:shadow-[0_0_15px_rgba(0,240,255,0.4)] transition-all flex justify-center items-center gap-2 disabled:opacity-70"
            >
              {isLoading ? <Loader2 className="animate-spin" size={18} /> : 'Add Transaction'}
            </button>
          </form>
        </div>
      </motion.div>
    </ModalPortal>
  );
}


// ==========================================
// SUB-COMPONENT: Import CSV Modal
// ==========================================
function ImportCSVModal({ onClose, onImport }) {
  const [file, setFile] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && (droppedFile.type === 'text/csv' || droppedFile.name.endsWith('.csv'))) {
      setFile(droppedFile);
      setError('');
    } else {
      setError('Please drop a CSV file.');
    }
  };

  const handleImport = async () => {
    if (!file) return;
    setIsLoading(true);
    setError('');
    const res = await onImport(file);
    setIsLoading(false);
    if (res.success) {
      setResult(res);
    } else {
      setError(res.message);
    }
  };

  return (
    <ModalPortal>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
        onClick={onClose}
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <div
          className="bg-[#0a0a0f] border border-white/10 rounded-2xl p-6 w-full max-w-md shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold">Import CSV</h3>
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors">
              <X size={18} />
            </button>
          </div>

          {result ? (
            <div className="text-center py-6">
              <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Check size={32} className="text-green-400" />
              </div>
              <h4 className="text-lg font-bold mb-2">Import Successful!</h4>
              <p className="text-gray-400 text-sm">{result.message}</p>
              <p className="text-xs text-gray-500 mt-2">Imported items are in the Review Queue for your approval.</p>
              <button
                onClick={onClose}
                className="mt-6 bg-[#00F0FF] text-[#050507] font-bold px-8 py-2.5 rounded-xl text-sm hover:shadow-[0_0_15px_rgba(0,240,255,0.4)] transition-all"
              >
                Go to Review Queue
              </button>
            </div>
          ) : (
            <>
              <div
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${isDragging
                  ? 'border-[#00F0FF] bg-[#00F0FF]/5'
                  : file
                    ? 'border-green-500/30 bg-green-500/5'
                    : 'border-white/10 hover:border-white/20 hover:bg-white/[0.02]'
                  }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv"
                  className="hidden"
                  onChange={(e) => {
                    setFile(e.target.files[0]);
                    setError('');
                  }}
                />
                {file ? (
                  <div className="flex items-center justify-center gap-3">
                    <FileText size={24} className="text-green-400" />
                    <div className="text-left">
                      <p className="text-sm font-medium text-white">{file.name}</p>
                      <p className="text-xs text-gray-400">{(file.size / 1024).toFixed(1)} KB</p>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); setFile(null); }}
                      className="p-1 rounded hover:bg-white/10 text-gray-400"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <>
                    <Upload size={32} className="mx-auto mb-3 text-gray-500" />
                    <p className="text-sm text-gray-300 mb-1">Drag & drop your CSV file here</p>
                    <p className="text-xs text-gray-500">or click to browse</p>
                  </>
                )}
              </div>

              <div className="mt-4 bg-white/[0.03] border border-white/5 rounded-lg p-3">
                <p className="text-xs text-gray-400 font-medium mb-1">Supported columns:</p>
                <p className="text-xs text-gray-500">Date, Merchant/Narration, Amount (or Credit/Debit), Category, Account, Notes</p>
              </div>

              {error && (
                <div className="mt-4 bg-red-500/10 border border-red-500/20 text-red-400 text-sm p-3 rounded-xl">
                  {error}
                </div>
              )}

              <button
                onClick={handleImport}
                disabled={!file || isLoading}
                className="w-full mt-4 bg-[#00F0FF] text-[#050507] font-bold py-3 rounded-xl hover:shadow-[0_0_15px_rgba(0,240,255,0.4)] transition-all flex justify-center items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? <Loader2 className="animate-spin" size={18} /> : 'Import & Review'}
              </button>
            </>
          )}
        </div>
      </motion.div>
    </ModalPortal>
  );
}


// ==========================================
// SUB-COMPONENT: Category Picker Modal
// ==========================================
function CategoryPickerModal({ categories, onClose, onSelect, title }) {
  const [search, setSearch] = useState('');

  const filtered = categories.filter((c) =>
    c.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <ModalPortal>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
        onClick={onClose}
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <div
          className="bg-[#0a0a0f] border border-white/10 rounded-2xl p-6 w-full max-w-sm shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <h3 className="text-lg font-bold mb-4">{title}</h3>

          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={14} />
            <input
              type="text"
              placeholder="Search categories..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-lg py-2 pl-9 pr-4 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-[#00F0FF] transition-all"
            />
          </div>

          <div className="max-h-64 overflow-y-auto space-y-1 custom-scrollbar">
            {filtered.map((c) => (
              <button
                key={c}
                onClick={() => onSelect(c)}
                className="w-full text-left px-3 py-2 rounded-lg text-sm text-gray-300 hover:bg-white/5 hover:text-white transition-colors"
              >
                {c}
              </button>
            ))}
            {filtered.length === 0 && (
              <p className="text-sm text-gray-500 text-center py-4">No categories found</p>
            )}
          </div>

          <button
            onClick={onClose}
            className="w-full mt-4 bg-white/5 border border-white/10 text-white py-2 rounded-xl text-sm font-medium hover:bg-white/10 transition-colors"
          >
            Cancel
          </button>
        </div>
      </motion.div>
    </ModalPortal>
  );
}
