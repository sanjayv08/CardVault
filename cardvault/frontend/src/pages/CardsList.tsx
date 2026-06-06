import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { CardVisual } from '../components/CardVisual';
import { SkeletonLoader } from '../components/SkeletonLoader';
import { Link } from 'react-router-dom';
import { Plus, SlidersHorizontal, CreditCard, ChevronRight, X } from 'lucide-react';
import toast from 'react-hot-toast';

interface Card {
  id: string;
  maskedNumber: string;
  type: string;
  network: string;
  status: string;
  creditLimit: number;
  balance: number;
  expiryDate: string;
  user: { name: string; email: string };
  program: { name: string; scheme: string; cardType: string };
}

export const CardsList: React.FC = () => {
  const { user } = useAuth();
  const [cards, setCards] = useState<Card[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [programFilter, setProgramFilter] = useState('');
  const [programs, setPrograms] = useState<any[]>([]);

  // Modals
  const [issueModalOpen, setIssueModalOpen] = useState(false);
  const [virtualModalOpen, setVirtualModalOpen] = useState(false);

  // Issue Form State
  const [selectedHolder, setSelectedHolder] = useState('');
  const [selectedProgram, setSelectedProgram] = useState('');
  const [issueType, setIssueType] = useState('Credit');
  const [creditLimit, setCreditLimit] = useState(0);
  const [balance, setBalance] = useState(0);
  const [pin, setPin] = useState('');

  // Dropdown list data for modal
  const [cardholders, setCardholders] = useState<any[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const fetchCards = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.append('status', statusFilter);
      if (typeFilter) params.append('type', typeFilter);
      if (programFilter) params.append('programId', programFilter);

      const response = await api.get(`/cards?${params.toString()}`);
      if (response.data.success) {
        setCards(response.data.cards);
      }
    } catch (error) {
      console.error('Failed to fetch cards:', error);
      toast.error('Failed to retrieve cards.');
    } finally {
      setLoading(false);
    }
  };

  const fetchDependencies = async () => {
    try {
      const programsRes = await api.get('/programs');
      if (programsRes.data.success) {
        setPrograms(programsRes.data.programs);
      }

      if (user?.role !== 'CARDHOLDER') {
        const holdersRes = await api.get('/cardholders');
        if (holdersRes.data.success) {
          // Only verified ones can receive card issues
          const verified = holdersRes.data.cardholders.filter(
            (h: any) => h.kycStatus === 'VERIFIED'
          );
          setCardholders(verified);
        }
      }
    } catch (error) {
      console.error('Failed to fetch modal dependency data:', error);
    }
  };

  useEffect(() => {
    fetchCards();
  }, [statusFilter, typeFilter, programFilter]);

  useEffect(() => {
    fetchDependencies();
  }, [user]);

  const handleIssueCardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHolder || !selectedProgram || !issueType) {
      return toast.error('Please fill in cardholder, program and card type.');
    }

    setSubmitting(true);
    try {
      const payload: any = {
        userId: selectedHolder,
        programId: selectedProgram,
        type: issueType,
      };

      if (issueType === 'Credit') {
        payload.creditLimit = parseFloat(creditLimit.toString());
      } else {
        payload.balance = parseFloat(balance.toString());
      }

      if (pin) payload.pin = pin;

      const response = await api.post('/cards', payload);
      if (response.data.success) {
        toast.success(response.data.message);
        setIssueModalOpen(false);
        fetchCards();
        resetIssueForm();
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to issue card.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGenerateVirtualCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProgram) return toast.error('Please choose a card program.');

    setSubmitting(true);
    try {
      const response = await api.post('/cards/virtual', {
        programId: selectedProgram,
        balance: parseFloat(balance.toString()) || 5000, // default testing balance
      });
      if (response.data.success) {
        toast.success(response.data.message);
        setVirtualModalOpen(false);
        fetchCards();
        setSelectedProgram('');
        setBalance(0);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to generate virtual card.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetIssueForm = () => {
    setSelectedHolder('');
    setSelectedProgram('');
    setIssueType('Credit');
    setCreditLimit(0);
    setBalance(0);
    setPin('');
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            Manage, filter, and issue card form-factors.
          </p>
        </div>
        <div className="flex space-x-3">
          {user?.role === 'CARDHOLDER' ? (
            <button
              onClick={() => setVirtualModalOpen(true)}
              className="flex items-center space-x-2 bg-brand-blue hover:bg-blue-600 text-white font-bold px-4 py-2.5 rounded-xl text-xs shadow-md shadow-brand-blue/15 transition-all duration-150 active:scale-[0.98]"
            >
              <Plus className="w-4 h-4" />
              <span>Create Virtual Card</span>
            </button>
          ) : (
            <button
              onClick={() => setIssueModalOpen(true)}
              className="flex items-center space-x-2 bg-brand-blue hover:bg-blue-600 text-white font-bold px-4 py-2.5 rounded-xl text-xs shadow-md shadow-brand-blue/15 transition-all duration-150 active:scale-[0.98]"
            >
              <Plus className="w-4 h-4" />
              <span>Issue New Card</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-wrap gap-4 items-center">
        <div className="flex items-center space-x-2 text-slate-500 dark:text-slate-400 text-xs font-semibold">
          <SlidersHorizontal className="w-4 h-4" />
          <span>Filters:</span>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold px-3 py-2 rounded-xl focus:outline-none focus:border-brand-blue"
        >
          <option value="">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="ACTIVE">Active</option>
          <option value="BLOCKED">Blocked</option>
          <option value="EXPIRED">Expired</option>
          <option value="CLOSED">Closed</option>
        </select>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold px-3 py-2 rounded-xl focus:outline-none focus:border-brand-blue"
        >
          <option value="">All Types</option>
          <option value="Credit">Credit</option>
          <option value="Debit">Debit</option>
          <option value="Prepaid">Prepaid</option>
          <option value="Virtual">Virtual</option>
        </select>

        <select
          value={programFilter}
          onChange={(e) => setProgramFilter(e.target.value)}
          className="bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold px-3 py-2 rounded-xl focus:outline-none focus:border-brand-blue"
        >
          <option value="">All Programs</option>
          {programs.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.scheme})
            </option>
          ))}
        </select>

        {(statusFilter || typeFilter || programFilter) && (
          <button
            onClick={() => {
              setStatusFilter('');
              setTypeFilter('');
              setProgramFilter('');
            }}
            className="text-[10px] font-bold text-red-500 hover:text-red-600 transition-colors uppercase tracking-wider ml-auto"
          >
            Clear Filters
          </button>
        )}
      </div>

      {/* Cards Display */}
      {loading ? (
        <SkeletonLoader type="card" count={3} />
      ) : cards.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-16 text-center shadow-sm">
          <div className="w-16 h-16 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
            <CreditCard className="w-8 h-8" />
          </div>
          <h3 className="text-base font-bold text-slate-800 dark:text-white">No cards found</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 max-w-sm mx-auto">
            Try adjusting your filters or issue a new card to get started.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {cards.map((c) => (
            <div
              key={c.id}
              className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col justify-between items-center group relative overflow-hidden transition-all duration-200 hover:shadow-md"
            >
              {/* Premium Card Display */}
              <CardVisual
                number={c.maskedNumber}
                name={c.user.name}
                expiry={c.expiryDate}
                network={c.network}
                type={c.type}
                status={c.status}
              />

              {/* Card Meta Stats */}
              <div className="w-full mt-5 grid grid-cols-2 gap-4 border-t border-slate-50 dark:border-slate-800 pt-4 text-xs">
                <div>
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                    {c.type === 'Credit' ? 'Utilized Limit' : 'Available Balance'}
                  </span>
                  <span className="font-bold text-slate-700 dark:text-slate-200 mt-1 block">
                    {formatCurrency(c.balance)}
                  </span>
                </div>
                {c.type === 'Credit' && (
                  <div>
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                      Credit Limit
                    </span>
                    <span className="font-bold text-slate-700 dark:text-slate-200 mt-1 block">
                      {formatCurrency(c.creditLimit)}
                    </span>
                  </div>
                )}
                {user?.role !== 'CARDHOLDER' && (
                  <div className={c.type !== 'Credit' ? 'col-span-2' : ''}>
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                      Cardholder
                    </span>
                    <span className="font-bold text-slate-700 dark:text-slate-200 mt-0.5 block truncate">
                      {c.user.name}
                    </span>
                  </div>
                )}
              </div>

              {/* Action overlay link */}
              <Link
                to={`/cards/${c.id}`}
                className="w-full mt-4 flex items-center justify-center space-x-1.5 py-2.5 rounded-xl border border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-655 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-850 hover:text-brand-blue transition-all"
              >
                <span>View Lifecycle & Controls</span>
                <ChevronRight className="w-4.5 h-4.5" />
              </Link>
            </div>
          ))}
        </div>
      )}

      {/* Modal: Issue Card (ADMIN/ISSUER) */}
      {issueModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-zoomIn">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/50">
              <h3 className="font-bold text-base text-slate-800 dark:text-white">Issue Card Credentials</h3>
              <button
                onClick={() => setIssueModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleIssueCardSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  Select Cardholder (Verified KYC Only)
                </label>
                <select
                  required
                  value={selectedHolder}
                  onChange={(e) => setSelectedHolder(e.target.value)}
                  className="block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-slate-850 dark:text-slate-200 text-xs py-3 px-4 focus:border-brand-blue"
                >
                  <option value="">Choose Cardholder</option>
                  {cardholders.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} ({h.email})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  Card Program / BIN Scheme
                </label>
                <select
                  required
                  value={selectedProgram}
                  onChange={(e) => setSelectedProgram(e.target.value)}
                  className="block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-slate-850 dark:text-slate-200 text-xs py-3 px-4 focus:border-brand-blue"
                >
                  <option value="">Choose Program</option>
                  {programs.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.scheme} - {p.cardType})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    Form Factor Type
                  </label>
                  <select
                    value={issueType}
                    onChange={(e) => setIssueType(e.target.value)}
                    className="block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-slate-850 dark:text-slate-200 text-xs py-3 px-4 focus:border-brand-blue"
                  >
                    <option value="Credit">Credit</option>
                    <option value="Debit">Debit</option>
                    <option value="Prepaid">Prepaid</option>
                    <option value="Virtual">Virtual</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    Default 4-digit PIN
                  </label>
                  <input
                    type="password"
                    maxLength={4}
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="1234 (optional)"
                    className="block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-slate-850 dark:text-slate-200 text-xs py-3 px-4 focus:border-brand-blue font-mono"
                  />
                </div>
              </div>

              {issueType === 'Credit' ? (
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    Credit Limit (INR)
                  </label>
                  <input
                    type="number"
                    required
                    value={creditLimit}
                    onChange={(e) => setCreditLimit(parseInt(e.target.value) || 0)}
                    className="block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-slate-850 dark:text-slate-200 text-xs py-3 px-4 focus:border-brand-blue"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    Initial Deposit Balance (INR)
                  </label>
                  <input
                    type="number"
                    required
                    value={balance}
                    onChange={(e) => setBalance(parseInt(e.target.value) || 0)}
                    className="block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-slate-850 dark:text-slate-200 text-xs py-3 px-4 focus:border-brand-blue"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full mt-2 flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-md text-xs font-bold text-white bg-brand-blue hover:bg-blue-600 focus:outline-none disabled:opacity-50 transition-all duration-150"
              >
                {submitting ? 'Issuing Card...' : 'Issue Card Credential'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Instant Virtual Card Generator (CARDHOLDER) */}
      {virtualModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-zoomIn">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/50">
              <h3 className="font-bold text-base text-slate-800 dark:text-white">Create Virtual Card</h3>
              <button
                onClick={() => setVirtualModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleGenerateVirtualCard} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  Select Card Program
                </label>
                <select
                  required
                  value={selectedProgram}
                  onChange={(e) => setSelectedProgram(e.target.value)}
                  className="block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-slate-850 dark:text-slate-200 text-xs py-3 px-4 focus:border-brand-blue"
                >
                  <option value="">Choose Program</option>
                  {programs.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.scheme} - {p.cardType})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  Initial Deposit Funding (INR)
                </label>
                <input
                  type="number"
                  required
                  value={balance}
                  onChange={(e) => setBalance(parseInt(e.target.value) || 0)}
                  placeholder="e.g. 5000"
                  className="block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-slate-850 dark:text-slate-200 text-xs py-3 px-4 focus:border-brand-blue"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  This card will start in an ACTIVE state immediately. Default PIN is '0000'.
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full mt-2 flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-md text-xs font-bold text-white bg-brand-blue hover:bg-blue-600 focus:outline-none disabled:opacity-50 transition-all duration-150"
              >
                {submitting ? 'Generating...' : 'Generate & Activate Virtual Card'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
