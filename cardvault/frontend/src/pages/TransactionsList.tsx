import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { SkeletonLoader } from '../components/SkeletonLoader';
import { Search, SlidersHorizontal, FileSpreadsheet, TrendingUp, Info } from 'lucide-react';
import toast from 'react-hot-toast';

interface Transaction {
  id: string;
  amount: number;
  currency: string;
  merchant: string;
  category: string;
  status: string;
  createdAt: string;
  card: { maskedNumber: string; type: string; user?: { name: string } };
}

export const TransactionsList: React.FC = () => {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [cards, setCards] = useState<any[]>([]);
  const [selectedCardId, setSelectedCardId] = useState('');

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.append('status', statusFilter);
      if (categoryFilter) params.append('category', categoryFilter);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      if (selectedCardId) params.append('cardId', selectedCardId);

      const response = await api.get(`/transactions?${params.toString()}`);
      if (response.data.success) {
        setTransactions(response.data.transactions);
      }
    } catch (error) {
      console.error('Failed to fetch transactions:', error);
      toast.error('Could not retrieve transaction history.');
    } finally {
      setLoading(false);
    }
  };

  const fetchCards = async () => {
    try {
      const response = await api.get('/cards');
      if (response.data.success) {
        setCards(response.data.cards);
      }
    } catch (error) {
      console.error('Failed to fetch cards:', error);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [statusFilter, categoryFilter, startDate, endDate, selectedCardId]);

  useEffect(() => {
    fetchCards();
  }, []);

  const handleExportCSV = async () => {
    try {
      toast.loading('Preparing CSV export...', { id: 'csv-export' });
      const response = await api.get('/transactions/export', { responseType: 'blob' });
      
      const blob = new Blob([response.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `transactions_export_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      toast.success('CSV Export downloaded successfully!', { id: 'csv-export' });
    } catch (error) {
      console.error('Export CSV error:', error);
      toast.error('Failed to export ledger to CSV file.', { id: 'csv-export' });
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  const filteredTransactions = transactions.filter((t) =>
    t.merchant.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.card.maskedNumber.includes(searchTerm)
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            Search, filter, and audit all transaction activities.
          </p>
        </div>
        <button
          onClick={handleExportCSV}
          className="flex items-center space-x-2 bg-slate-800 hover:bg-slate-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs shadow-sm transition-all duration-150 active:scale-[0.98]"
        >
          <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
          <span>Export ledger as CSV</span>
        </button>
      </div>

      {/* Filter toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
        
        {/* Search */}
        <div className="flex items-center space-x-3 border-b border-slate-50 dark:border-slate-800 pb-3">
          <Search className="w-5 h-5 text-slate-400 flex-shrink-0" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by merchant name, masked card number..."
            className="bg-transparent text-slate-800 dark:text-white placeholder-slate-400 w-full focus:outline-none text-sm"
          />
        </div>

        {/* Dropdowns */}
        <div className="flex flex-wrap gap-4 items-center">
          <div className="flex items-center space-x-2 text-slate-500 dark:text-slate-400 text-xs font-semibold">
            <SlidersHorizontal className="w-4 h-4" />
            <span>Refine:</span>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold px-3 py-2 rounded-xl focus:outline-none focus:border-brand-blue"
          >
            <option value="">All Statuses</option>
            <option value="APPROVED">Approved</option>
            <option value="DECLINED">Declined</option>
            <option value="PENDING">Pending</option>
            <option value="REVERSED">Reversed</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold px-3 py-2 rounded-xl focus:outline-none focus:border-brand-blue"
          >
            <option value="">All Categories</option>
            <option value="Shopping">Shopping</option>
            <option value="Food">Food</option>
            <option value="Travel">Travel</option>
            <option value="Utilities">Utilities</option>
            <option value="Others">Others</option>
          </select>

          <select
            value={selectedCardId}
            onChange={(e) => setSelectedCardId(e.target.value)}
            className="bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold px-3 py-2 rounded-xl focus:outline-none focus:border-brand-blue max-w-xs"
          >
            <option value="">All Cards</option>
            {cards.map((c) => (
              <option key={c.id} value={c.id}>
                {c.maskedNumber} ({c.type})
              </option>
            ))}
          </select>

          {/* Date range filters */}
          <div className="flex items-center space-x-2 text-xs">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-slate-700 dark:text-slate-200 px-3 py-1.5 rounded-xl focus:outline-none focus:border-brand-blue"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-slate-700 dark:text-slate-200 px-3 py-1.5 rounded-xl focus:outline-none focus:border-brand-blue"
            />
          </div>

          {(statusFilter || categoryFilter || selectedCardId || startDate || endDate) && (
            <button
              onClick={() => {
                setStatusFilter('');
                setCategoryFilter('');
                setSelectedCardId('');
                setStartDate('');
                setEndDate('');
              }}
              className="text-[10px] font-bold text-red-500 hover:text-red-650 transition-colors uppercase tracking-wider ml-auto"
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Ledger Table */}
      {loading ? (
        <SkeletonLoader type="table" count={8} />
      ) : filteredTransactions.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-16 text-center shadow-sm">
          <div className="w-16 h-16 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
            <TrendingUp className="w-8 h-8" />
          </div>
          <h3 className="text-base font-bold text-slate-800 dark:text-white">No transactions found</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 max-w-sm mx-auto">
            Try adjusting your search criteria or simulate a transaction from the Cardholder panel.
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-bold">
                  <th className="pb-3">Merchant</th>
                  <th className="pb-3">Category</th>
                  <th className="pb-3">Card Mask / Holder</th>
                  <th className="pb-3">Timestamp Date</th>
                  <th className="pb-3 text-right">Amount</th>
                  <th className="pb-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-655 dark:text-slate-300">
                {filteredTransactions.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/20">
                    <td className="py-3.5 font-semibold text-slate-850 dark:text-white">
                      {t.merchant}
                    </td>
                    <td className="py-3.5">{t.category}</td>
                    <td className="py-3.5">
                      <div className="font-mono">{t.card.maskedNumber}</div>
                      {t.card.user && (
                        <div className="text-[10px] text-slate-450 dark:text-slate-400 mt-0.5">
                          {t.card.user.name} ({t.card.type})
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 text-slate-500">
                      {new Date(t.createdAt).toLocaleString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3.5 text-right font-bold font-mono text-slate-800 dark:text-white">
                      {formatCurrency(t.amount)}
                    </td>
                    <td className="py-3.5 text-right">
                      <span
                        className={`text-[9px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
                          t.status === 'APPROVED'
                            ? 'bg-green-100 text-green-700 dark:bg-green-900/35 dark:text-green-400'
                            : t.status === 'DECLINED'
                            ? 'bg-red-100 text-red-700 dark:bg-red-900/35 dark:text-red-400'
                            : t.status === 'REVERSED'
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/35 dark:text-amber-400'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-850 dark:text-slate-400'
                        }`}
                      >
                        {t.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
