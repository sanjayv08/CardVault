import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { CardVisual } from '../components/CardVisual';
import { SkeletonLoader } from '../components/SkeletonLoader';
import {
  ShieldAlert,
  Unlock,
  Lock,
  XCircle,
  KeyRound,
  TrendingDown,
  Clock,
  ChevronLeft,
  Info,
} from 'lucide-react';
import toast from 'react-hot-toast';

interface CardDetail {
  id: string;
  maskedNumber: string;
  type: string;
  network: string;
  status: string;
  creditLimit: number;
  balance: number;
  expiryDate: string;
  user: { name: string; email: string; kycStatus: string };
  program: { name: string; scheme: string; cardType: string };
  transactions: any[];
}

export const CardDetails: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [card, setCard] = useState<CardDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Modals state
  const [confirmModal, setConfirmModal] = useState<{
    open: boolean;
    type: 'BLOCK' | 'UNBLOCK' | 'CLOSE' | '';
  }>({ open: false, type: '' });

  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [newPin, setNewPin] = useState('');

  const fetchCardDetails = async () => {
    try {
      const response = await api.get(`/cards/${id}`);
      if (response.data.success) {
        setCard(response.data.card);
      }
    } catch (error) {
      console.error('Failed to fetch card details:', error);
      toast.error('Card not found or access denied.');
      navigate('/cards');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCardDetails();
  }, [id]);

  const handleStatusChange = async (newStatus: 'ACTIVE' | 'BLOCKED' | 'CLOSED') => {
    setActionLoading(true);
    try {
      const response = await api.patch(`/cards/${id}/status`, { status: newStatus });
      if (response.data.success) {
        toast.success(`Card ${newStatus.toLowerCase()} successfully.`);
        fetchCardDetails();
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update card status.');
    } finally {
      setActionLoading(false);
      setConfirmModal({ open: false, type: '' });
    }
  };

  const handlePinChangeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPin.length !== 4) return toast.error('PIN must be exactly 4 digits.');

    setActionLoading(true);
    try {
      const response = await api.patch(`/cards/${id}/pin`, { pin: newPin });
      if (response.data.success) {
        toast.success(response.data.message);
        setPinModalOpen(false);
        setNewPin('');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update PIN.');
    } finally {
      setActionLoading(false);
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  if (loading || !card) {
    return <SkeletonLoader type="table" count={6} />;
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <button
        onClick={() => navigate('/cards')}
        className="flex items-center space-x-1.5 text-xs font-semibold text-slate-500 hover:text-brand-blue transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
        <span>Back to Cards List</span>
      </button>

      {/* Main card panels layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left column: Visual Card and Lifecycle actions */}
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col items-center justify-between">
          <h3 className="w-full text-left font-bold text-sm text-slate-800 dark:text-white mb-4">
            Card Credentials Info
          </h3>
          
          <CardVisual
            number={card.maskedNumber}
            name={card.user.name}
            expiry={card.expiryDate}
            network={card.network}
            type={card.type}
            status={card.status}
          />

          <div className="w-full mt-6 space-y-4">
            {/* Meta details list */}
            <div className="border border-slate-50 dark:border-slate-850 rounded-xl p-4 space-y-3.5 text-xs text-slate-600 dark:text-slate-400">
              <div className="flex justify-between">
                <span>Card ID Reference</span>
                <span className="font-semibold text-slate-800 dark:text-white font-mono">{card.id.slice(0, 8)}...</span>
              </div>
              <div className="flex justify-between">
                <span>Program Scheme</span>
                <span className="font-semibold text-slate-800 dark:text-white">{card.program.name}</span>
              </div>
              <div className="flex justify-between">
                <span>Network Issuer</span>
                <span className="font-semibold text-slate-800 dark:text-white">{card.network}</span>
              </div>
              <div className="flex justify-between">
                <span>Lifecycle State</span>
                <span className="font-bold text-slate-800 dark:text-white uppercase tracking-wider">{card.status}</span>
              </div>
            </div>

            {/* Action Buttons panel */}
            <div className="grid grid-cols-2 gap-3">
              {card.status === 'ACTIVE' ? (
                <button
                  onClick={() => setConfirmModal({ open: true, type: 'BLOCK' })}
                  disabled={actionLoading}
                  className="flex items-center justify-center space-x-1.5 py-3 rounded-xl bg-red-50 text-red-650 dark:bg-red-900/10 dark:text-red-400 border border-red-100/30 text-xs font-bold transition-all hover:bg-red-100/80 active:scale-[0.98]"
                >
                  <Lock className="w-4 h-4" />
                  <span>Freeze Card</span>
                </button>
              ) : card.status === 'BLOCKED' ? (
                <button
                  onClick={() => setConfirmModal({ open: true, type: 'UNBLOCK' })}
                  disabled={actionLoading}
                  className="flex items-center justify-center space-x-1.5 py-3 rounded-xl bg-green-50 text-green-750 dark:bg-green-900/10 dark:text-green-400 border border-green-100/30 text-xs font-bold transition-all hover:bg-green-100/80 active:scale-[0.98]"
                >
                  <Unlock className="w-4 h-4" />
                  <span>Unfreeze Card</span>
                </button>
              ) : (
                <button
                  disabled
                  className="col-span-2 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 text-xs font-bold cursor-not-allowed select-none"
                >
                  Card Permanently Closed / Expired
                </button>
              )}

              {card.status !== 'CLOSED' && card.status !== 'EXPIRED' && (
                <button
                  onClick={() => setPinModalOpen(true)}
                  disabled={actionLoading}
                  className="flex items-center justify-center space-x-1.5 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-350 hover:bg-slate-50 dark:hover:bg-slate-850 text-xs font-bold transition-all active:scale-[0.98]"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>Set PIN</span>
                </button>
              )}

              {user?.role !== 'CARDHOLDER' && card.status !== 'CLOSED' && (
                <button
                  onClick={() => setConfirmModal({ open: true, type: 'CLOSE' })}
                  disabled={actionLoading}
                  className="col-span-2 flex items-center justify-center space-x-1.5 py-3 rounded-xl bg-stone-100 text-stone-700 dark:bg-stone-850 dark:text-stone-300 text-xs font-bold transition-all hover:bg-stone-200/80 active:scale-[0.98]"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Close Card Permanently</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right 2 Columns: Financial ledger list & detail metrics */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Card Account balances */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 rounded-2xl shadow-sm">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                {card.type === 'Credit' ? 'Utilized credit balance' : 'Available funding balance'}
              </span>
              <h3 className="text-3xl font-extrabold text-slate-850 dark:text-white mt-2">
                {formatCurrency(card.balance)}
              </h3>
              <p className="text-[10px] text-slate-500 mt-2">
                {card.type === 'Credit' ? 'Utilized outstanding debt' : 'Ready deposit funds for simulations'}
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-6 rounded-2xl shadow-sm">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                {card.type === 'Credit' ? 'Credit Limit Allocation' : 'KYC Verification status'}
              </span>
              <h3 className="text-3xl font-extrabold text-slate-850 dark:text-white mt-2">
                {card.type === 'Credit' ? formatCurrency(card.creditLimit) : card.user.kycStatus}
              </h3>
              <p className="text-[10px] text-slate-500 mt-2">
                {card.type === 'Credit' ? 'Configured maximum credit limit' : 'Verified customer KYC status'}
              </p>
            </div>
          </div>

          {/* Transactions list */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-800 dark:text-white mb-6">
              Recent Transactions (Card Ledger)
            </h2>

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
                  {card.transactions.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-400">
                        No transactions registered on this card.
                      </td>
                    </tr>
                  ) : (
                    card.transactions.map((t) => (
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
          </div>

        </div>
      </div>

      {/* Confirmation Modal (Destructive Actions) */}
      {confirmModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden p-6 text-center animate-zoomIn">
            <div className="w-12 h-12 rounded-full bg-red-50 dark:bg-red-900/10 text-red-500 flex items-center justify-center mx-auto mb-4 border border-red-100/35">
              <ShieldAlert className="w-6 h-6 animate-pulse" />
            </div>
            <h3 className="font-extrabold text-base text-slate-800 dark:text-white">
              Confirm action: {confirmModal.type}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
              Are you sure you want to {confirmModal.type.toLowerCase()} this card ending in{' '}
              <span className="font-bold font-mono text-slate-800 dark:text-white">
                {card.maskedNumber.slice(-4)}
              </span>
              ? {confirmModal.type === 'CLOSE' ? 'This cannot be undone.' : ''}
            </p>

            <div className="mt-6 flex space-x-3">
              <button
                onClick={() => setConfirmModal({ open: false, type: '' })}
                className="flex-1 border border-slate-200 dark:border-slate-750 text-slate-500 py-2.5 rounded-xl text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-850"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  const statusMapping: any = {
                    BLOCK: 'BLOCKED',
                    UNBLOCK: 'ACTIVE',
                    CLOSE: 'CLOSED',
                  };
                  handleStatusChange(statusMapping[confirmModal.type]);
                }}
                className="flex-1 bg-red-650 hover:bg-red-700 text-white py-2.5 rounded-xl text-xs font-bold shadow-md shadow-red-500/10"
              >
                Confirm {confirmModal.type}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Set Card PIN */}
      {pinModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden p-6 animate-zoomIn">
            <h3 className="font-bold text-base text-slate-800 dark:text-white mb-2">
              Configure 4-digit PIN
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Enter a new 4-digit numeric code to authorize transactions.
            </p>

            <form onSubmit={handlePinChangeSubmit} className="space-y-4">
              <input
                type="password"
                maxLength={4}
                required
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                placeholder="••••"
                className="block w-full text-center rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-slate-850 dark:text-slate-200 text-xl py-3 tracking-widest focus:border-brand-blue font-mono"
              />

              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setPinModalOpen(false);
                    setNewPin('');
                  }}
                  className="flex-1 border border-slate-200 dark:border-slate-750 text-slate-500 py-2.5 rounded-xl text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-850"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="flex-1 bg-brand-blue hover:bg-blue-600 text-white py-2.5 rounded-xl text-xs font-bold transition-all disabled:opacity-50"
                >
                  Save PIN
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
