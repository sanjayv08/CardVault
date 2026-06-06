import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { CardVisual } from '../components/CardVisual';
import { SkeletonLoader } from '../components/SkeletonLoader';
import { Link } from 'react-router-dom';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  CreditCard,
  Users,
  AlertTriangle,
  TrendingUp,
  Clock,
  ArrowUpRight,
  ArrowDownLeft,
  CheckCircle,
  XCircle,
  FileSpreadsheet,
} from 'lucide-react';
import toast from 'react-hot-toast';

interface DashboardStats {
  // Admin stats
  totalCards?: number;
  activeCards?: number;
  blockedCards?: number;
  pendingCards?: number;
  kycPending?: number;
  totalVolume?: number;
  recentAlerts?: any[];
  topCardholders?: any[];

  // Issuer stats
  pendingApprovals?: any[];

  // Cardholder stats
  cardCount?: number;
  balance?: number;
  creditAvailable?: number;
  totalSpend?: number;
  recentTransactions?: any[];
}

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [chartData, setChartData] = useState<any[]>([]);
  const [chartRange, setChartRange] = useState<'7d' | '30d' | '90d'>('7d');
  const [loading, setLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(true);
  const [myCards, setMyCards] = useState<any[]>([]);

  const fetchStats = async () => {
    try {
      const response = await api.get('/dashboard/stats');
      if (response.data.success) {
        setStats(response.data.stats);
      }
    } catch (error) {
      console.error('Failed to fetch stats:', error);
      toast.error('Could not load dashboard statistics.');
    } finally {
      setLoading(false);
    }
  };

  const fetchChartData = async () => {
    setChartLoading(true);
    try {
      const response = await api.get(`/dashboard/chart?range=${chartRange}`);
      if (response.data.success) {
        setChartData(response.data.chartData);
      }
    } catch (error) {
      console.error('Failed to fetch chart data:', error);
    } finally {
      setChartLoading(false);
    }
  };

  const fetchMyCards = async () => {
    if (user?.role === 'CARDHOLDER') {
      try {
        const response = await api.get('/cards');
        if (response.data.success) {
          setMyCards(response.data.cards.slice(0, 3)); // show top 3 cards
        }
      } catch (error) {
        console.error('Failed to fetch cards:', error);
      }
    }
  };

  useEffect(() => {
    fetchStats();
    fetchMyCards();
  }, []);

  useEffect(() => {
    fetchChartData();
  }, [chartRange]);

  const handleApproveCard = async (cardId: string) => {
    try {
      const response = await api.patch(`/cards/${cardId}/status`, { status: 'ACTIVE' });
      if (response.data.success) {
        toast.success('Card approved and activated.');
        fetchStats(); // refresh dashboard
      }
    } catch (error) {
      toast.error('Failed to approve card.');
    }
  };

  if (loading || !stats) {
    return (
      <div className="space-y-6">
        <SkeletonLoader type="stats" count={4} />
        <SkeletonLoader type="chart" />
        <SkeletonLoader type="table" count={5} />
      </div>
    );
  }

  // Format currency helper
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  // Render role-specific stats
  const renderStatsGrid = () => {
    if (user?.role === 'ADMIN') {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 rounded-2xl shadow-sm flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Total Cards</p>
              <h3 className="text-3xl font-extrabold text-slate-800 dark:text-white mt-2">
                {stats.totalCards}
              </h3>
            </div>
            <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-900/20 text-brand-blue flex items-center justify-center">
              <CreditCard className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 rounded-2xl shadow-sm flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Active / Blocked</p>
              <h3 className="text-3xl font-extrabold text-slate-800 dark:text-white mt-2">
                {stats.activeCards} <span className="text-sm font-normal text-slate-400">/ {stats.blockedCards}</span>
              </h3>
            </div>
            <div className="w-12 h-12 rounded-xl bg-teal-50 dark:bg-teal-900/20 text-teal-500 flex items-center justify-center">
              <CheckCircle className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 rounded-2xl shadow-sm flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">KYC Pending</p>
              <h3 className="text-3xl font-extrabold text-slate-800 dark:text-white mt-2">
                {stats.kycPending}
              </h3>
            </div>
            <div className="w-12 h-12 rounded-xl bg-yellow-50 dark:bg-yellow-900/20 text-yellow-500 flex items-center justify-center">
              <Users className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 rounded-2xl shadow-sm flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Volume</p>
              <h3 className="text-2xl font-extrabold text-slate-800 dark:text-white mt-2 truncate">
                {formatCurrency(stats.totalVolume || 0)}
              </h3>
            </div>
            <div className="w-12 h-12 rounded-xl bg-purple-50 dark:bg-purple-900/20 text-purple-500 flex items-center justify-center">
              <TrendingUp className="w-6 h-6" />
            </div>
          </div>
        </div>
      );
    }

    if (user?.role === 'ISSUER') {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 rounded-2xl shadow-sm flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Cards Managed</p>
              <h3 className="text-3xl font-extrabold text-slate-800 dark:text-white mt-2">
                {stats.totalCards}
              </h3>
            </div>
            <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-900/20 text-brand-blue flex items-center justify-center">
              <CreditCard className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 rounded-2xl shadow-sm flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Active / Closed</p>
              <h3 className="text-3xl font-extrabold text-slate-800 dark:text-white mt-2">
                {stats.activeCards} <span className="text-sm font-normal text-slate-400">/ {stats.totalCards! - stats.activeCards! - stats.blockedCards! - stats.pendingCards!}</span>
              </h3>
            </div>
            <div className="w-12 h-12 rounded-xl bg-teal-50 dark:bg-teal-900/20 text-teal-500 flex items-center justify-center">
              <CheckCircle className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 rounded-2xl shadow-sm flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Pending Cards</p>
              <h3 className="text-3xl font-extrabold text-slate-800 dark:text-white mt-2">
                {stats.pendingCards}
              </h3>
            </div>
            <div className="w-12 h-12 rounded-xl bg-yellow-50 dark:bg-yellow-900/20 text-yellow-500 flex items-center justify-center">
              <Clock className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 rounded-2xl shadow-sm flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Issuer Volume</p>
              <h3 className="text-2xl font-extrabold text-slate-800 dark:text-white mt-2 truncate">
                {formatCurrency(stats.totalVolume || 0)}
              </h3>
            </div>
            <div className="w-12 h-12 rounded-xl bg-purple-50 dark:bg-purple-900/20 text-purple-500 flex items-center justify-center">
              <TrendingUp className="w-6 h-6" />
            </div>
          </div>
        </div>
      );
    }

    if (user?.role === 'CARDHOLDER') {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 rounded-2xl shadow-sm flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Total Cards</p>
              <h3 className="text-3xl font-extrabold text-slate-800 dark:text-white mt-2">
                {stats.cardCount}
              </h3>
            </div>
            <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-900/20 text-brand-blue flex items-center justify-center">
              <CreditCard className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 rounded-2xl shadow-sm flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Debit Balance</p>
              <h3 className="text-2xl font-extrabold text-slate-800 dark:text-white mt-2">
                {formatCurrency(stats.balance || 0)}
              </h3>
            </div>
            <div className="w-12 h-12 rounded-xl bg-teal-50 dark:bg-teal-900/20 text-teal-500 flex items-center justify-center">
              <TrendingUp className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 rounded-2xl shadow-sm flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Credit Available</p>
              <h3 className="text-2xl font-extrabold text-slate-800 dark:text-white mt-2">
                {formatCurrency(stats.creditAvailable || 0)}
              </h3>
            </div>
            <div className="w-12 h-12 rounded-xl bg-purple-50 dark:bg-purple-900/20 text-purple-500 flex items-center justify-center">
              <TrendingUp className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 rounded-2xl shadow-sm flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Total Spend</p>
              <h3 className="text-2xl font-extrabold text-slate-800 dark:text-white mt-2">
                {formatCurrency(stats.totalSpend || 0)}
              </h3>
            </div>
            <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-900/20 text-indigo-500 flex items-center justify-center">
              <TrendingUp className="w-6 h-6" />
            </div>
          </div>
        </div>
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. KPIs */}
      {renderStatsGrid()}

      {/* 2. Charts and Main Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Chart */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-base font-bold text-slate-800 dark:text-white">Transaction Spending Volume</h2>
            <div className="flex space-x-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
              {(['7d', '30d', '90d'] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setChartRange(r)}
                  className={`text-[11px] font-bold px-3 py-1.5 rounded-lg transition-all ${
                    chartRange === r
                      ? 'bg-white dark:bg-slate-700 text-brand-blue shadow'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {r.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <div className="w-full h-72">
            {chartLoading ? (
              <div className="w-full h-full animate-shimmer rounded" />
            ) : chartData.length === 0 ? (
              <div className="w-full h-full flex flex-col justify-center items-center text-slate-400 text-xs">
                No approved transactions found in this range.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1e293b',
                      border: 'none',
                      borderRadius: '8px',
                      color: 'white',
                      fontSize: '11px',
                    }}
                    labelStyle={{ fontWeight: 'bold', color: '#60a5fa' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="amount"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorAmount)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Right Column: Mini List */}
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col">
          {user?.role === 'CARDHOLDER' ? (
            <>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-base font-bold text-slate-800 dark:text-white">My Cards</h2>
                <Link
                  to="/cards"
                  className="text-xs font-semibold text-brand-blue hover:text-blue-600 transition-colors"
                >
                  Manage Cards →
                </Link>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto pr-1">
                {myCards.length === 0 ? (
                  <div className="text-center py-12 text-slate-400 text-xs flex flex-col justify-center h-full">
                    No cards assigned yet.
                  </div>
                ) : (
                  myCards.map((c) => (
                    <div
                      key={c.id}
                      className="border border-slate-100 dark:border-slate-800 rounded-xl p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-850/50 transition-colors"
                    >
                      <div>
                        <p className="text-sm font-bold text-slate-800 dark:text-white">
                          {c.program.name}
                        </p>
                        <p className="text-xs text-slate-500 font-mono mt-0.5">{c.maskedNumber}</p>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
                          c.status === 'ACTIVE'
                            ? 'bg-green-100 text-green-700 dark:bg-green-900/35 dark:text-green-400'
                            : 'bg-red-100 text-red-700 dark:bg-red-900/35 dark:text-red-400'
                        }`}
                      >
                        {c.status}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </>
          ) : (
            <>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-base font-bold text-slate-800 dark:text-white">Recent Fraud Alerts</h2>
                <Link
                  to="/fraud"
                  className="text-xs font-semibold text-brand-blue hover:text-blue-600 transition-colors"
                >
                  View Alerts Log →
                </Link>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto pr-1">
                {stats.recentAlerts && stats.recentAlerts.length === 0 ? (
                  <div className="text-center py-12 text-slate-400 text-xs flex flex-col justify-center h-full">
                    No active fraud alerts detected.
                  </div>
                ) : (
                  stats.recentAlerts?.map((a) => (
                    <div
                      key={a.id}
                      className="border border-slate-100 dark:border-slate-800 rounded-xl p-4 flex flex-col justify-between hover:bg-slate-50 dark:hover:bg-slate-850/50 transition-colors"
                    >
                      <div className="flex items-start space-x-2">
                        <AlertTriangle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                            {a.reason}
                          </p>
                          <p className="text-[10px] text-slate-500 mt-1">
                            Card: {a.card.maskedNumber} | Holder: {a.card.user.name}
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 flex justify-between items-center border-t border-slate-50 dark:border-slate-800 pt-2 text-[10px]">
                        <span className="text-slate-400">
                          {new Date(a.createdAt).toLocaleDateString()}
                        </span>
                        <span
                          className={`font-bold uppercase tracking-wider ${
                            a.status === 'PENDING' ? 'text-red-500' : 'text-slate-400'
                          }`}
                        >
                          {a.status}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* 3. Bottom Table: Transactions / Pending Approvals */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
        {user?.role === 'CARDHOLDER' ? (
          <>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-base font-bold text-slate-800 dark:text-white">Recent Activity</h2>
              <Link
                to="/transactions"
                className="text-xs font-semibold text-brand-blue hover:text-blue-600 transition-colors"
              >
                Full Ledger →
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-bold">
                    <th className="pb-3">Merchant</th>
                    <th className="pb-3">Category</th>
                    <th className="pb-3">Date</th>
                    <th className="pb-3 text-right">Amount</th>
                    <th className="pb-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-650 dark:text-slate-300">
                  {stats.recentTransactions && stats.recentTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-400">
                        No transactions recorded yet.
                      </td>
                    </tr>
                  ) : (
                    stats.recentTransactions?.map((t) => (
                      <tr key={t.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/20">
                        <td className="py-3.5 font-semibold text-slate-800 dark:text-white">
                          {t.merchant}
                        </td>
                        <td className="py-3.5">{t.category}</td>
                        <td className="py-3.5">
                          {new Date(t.createdAt).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                          })}
                        </td>
                        <td className="py-3.5 text-right font-bold font-mono">
                          {formatCurrency(t.amount)}
                        </td>
                        <td className="py-3.5 text-right">
                          <span
                            className={`text-[9px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
                              t.status === 'APPROVED'
                                ? 'bg-green-100 text-green-700 dark:bg-green-900/35 dark:text-green-400'
                                : t.status === 'DECLINED'
                                ? 'bg-red-100 text-red-700 dark:bg-red-900/35 dark:text-red-400'
                                : 'bg-slate-100 text-slate-700 dark:bg-slate-850 dark:text-slate-400'
                            }`}
                          >
                            {t.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        ) : user?.role === 'ISSUER' ? (
          <>
            <h2 className="text-base font-bold text-slate-800 dark:text-white mb-6">
              Cards Pending Approval
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-bold">
                    <th className="pb-3">Cardholder</th>
                    <th className="pb-3">Program</th>
                    <th className="pb-3">Masked Number</th>
                    <th className="pb-3">Type</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-650 dark:text-slate-300">
                  {stats.pendingApprovals && stats.pendingApprovals.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-400">
                        No pending card approvals.
                      </td>
                    </tr>
                  ) : (
                    stats.pendingApprovals?.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/20">
                        <td className="py-3.5">
                          <div className="font-semibold text-slate-800 dark:text-white">
                            {c.user.name}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">{c.user.email}</div>
                        </td>
                        <td className="py-3.5 font-medium">{c.program.name}</td>
                        <td className="py-3.5 font-mono">{c.maskedNumber}</td>
                        <td className="py-3.5">
                          <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-[10px] font-bold uppercase">
                            {c.type}
                          </span>
                        </td>
                        <td className="py-3.5 text-right">
                          <button
                            onClick={() => handleApproveCard(c.id)}
                            className="bg-brand-blue hover:bg-blue-600 text-white font-bold px-3 py-1.5 rounded-lg text-[10px] shadow-sm transition-colors duration-150"
                          >
                            Approve Card
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          /* Admin Bottom: Top Cardholders by Spend */
          <>
            <h2 className="text-base font-bold text-slate-800 dark:text-white mb-6">
              Top Customer Cardholders (by approved spend)
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-bold">
                    <th className="pb-3">Cardholder Name</th>
                    <th className="pb-3">Email Address</th>
                    <th className="pb-3">Represented Card</th>
                    <th className="pb-3 text-right">Total Volume Spend</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-650 dark:text-slate-300">
                  {stats.topCardholders && stats.topCardholders.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-slate-400">
                        No transactions simulated yet.
                      </td>
                    </tr>
                  ) : (
                    stats.topCardholders?.map((h, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/20">
                        <td className="py-3.5 font-semibold text-slate-800 dark:text-white">
                          {h.name}
                        </td>
                        <td className="py-3.5">{h.email}</td>
                        <td className="py-3.5 font-mono">{h.maskedNumber}</td>
                        <td className="py-3.5 text-right font-bold font-mono">
                          {formatCurrency(h.totalSpend)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
