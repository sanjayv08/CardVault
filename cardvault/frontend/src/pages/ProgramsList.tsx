import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { SkeletonLoader } from '../components/SkeletonLoader';
import { CreditCard, Plus, ArrowUpRight, X } from 'lucide-react';
import toast from 'react-hot-toast';

interface CardProgram {
  id: string;
  name: string;
  cardType: string;
  scheme: string;
  defaultLimit: number;
  maxCards: number;
  createdAt: string;
  cardsIssued: number;
  totalSpend: number;
  issuer: { name: string; email: string };
}

export const ProgramsList: React.FC = () => {
  const { user } = useAuth();
  const [programs, setPrograms] = useState<CardProgram[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal creation state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form states
  const [name, setName] = useState('');
  const [cardType, setCardType] = useState('Credit');
  const [scheme, setScheme] = useState('Visa');
  const [defaultLimit, setDefaultLimit] = useState(50000);
  const [maxCards, setMaxCards] = useState(100);

  const fetchPrograms = async () => {
    try {
      const response = await api.get('/programs');
      if (response.data.success) {
        setPrograms(response.data.programs);
      }
    } catch (error) {
      console.error('Failed to fetch programs:', error);
      toast.error('Could not load card programs list.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPrograms();
  }, []);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) return toast.error('Program name is required.');

    setSubmitting(true);
    try {
      const response = await api.post('/programs', {
        name,
        cardType,
        scheme,
        defaultLimit: parseFloat(defaultLimit.toString()),
        maxCards: parseInt(maxCards.toString()),
      });

      if (response.data.success) {
        toast.success(response.data.message);
        setCreateModalOpen(false);
        fetchPrograms();
        // Reset form
        setName('');
        setCardType('Credit');
        setScheme('Visa');
        setDefaultLimit(50000);
        setMaxCards(100);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to create program.');
    } finally {
      setSubmitting(false);
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  if (loading) {
    return <SkeletonLoader type="table" count={5} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            Monitor and construct customizable card programs and BIN schemes.
          </p>
        </div>
        {(user?.role === 'ISSUER' || user?.role === 'ADMIN') && (
          <button
            onClick={() => setCreateModalOpen(true)}
            className="flex items-center space-x-2 bg-brand-blue hover:bg-blue-600 text-white font-bold px-4 py-2.5 rounded-xl text-xs shadow-md shadow-brand-blue/15 transition-all duration-150 active:scale-[0.98]"
          >
            <Plus className="w-4 h-4" />
            <span>Create Card Program</span>
          </button>
        )}
      </div>

      {/* Grid listing */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-bold">
                <th className="pb-3">Program Name</th>
                <th className="pb-3">Network Scheme</th>
                <th className="pb-3">Issuer Manager</th>
                <th className="pb-3 text-right">Default Limit</th>
                <th className="pb-3 text-center">Cards Issued</th>
                <th className="pb-3 text-right">Total Spends</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-655 dark:text-slate-300">
              {programs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No programs registered in the system.
                  </td>
                </tr>
              ) : (
                programs.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/20">
                    <td className="py-4">
                      <div className="font-bold text-slate-850 dark:text-white">{p.name}</div>
                      <div className="text-[10px] text-slate-450 dark:text-slate-400 mt-0.5">
                        Type: {p.cardType}
                      </div>
                    </td>
                    <td className="py-4">
                      <span className="font-semibold text-slate-800 dark:text-white">
                        {p.scheme}
                      </span>
                    </td>
                    <td className="py-4">
                      <div className="font-medium">{p.issuer.name}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">{p.issuer.email}</div>
                    </td>
                    <td className="py-4 text-right font-mono font-semibold text-slate-700 dark:text-slate-350">
                      {formatCurrency(p.defaultLimit)}
                    </td>
                    <td className="py-4 text-center font-bold text-slate-750 dark:text-slate-200">
                      {p.cardsIssued} <span className="text-[10px] text-slate-400 font-normal">/ {p.maxCards}</span>
                    </td>
                    <td className="py-4 text-right font-bold font-mono text-slate-850 dark:text-white">
                      {formatCurrency(p.totalSpend)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Program Creation Modal */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-zoomIn">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/50">
              <h3 className="font-bold text-base text-slate-800 dark:text-white">Create Card Program</h3>
              <button
                onClick={() => setCreateModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  Program Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Visa Signature Credit"
                  className="block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-slate-850 dark:text-slate-200 text-xs py-3 px-4 focus:border-brand-blue"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    Card Type
                  </label>
                  <select
                    value={cardType}
                    onChange={(e) => setCardType(e.target.value)}
                    className="block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-slate-850 dark:text-slate-200 text-xs py-3 px-4 focus:border-brand-blue"
                  >
                    <option value="Credit">Credit</option>
                    <option value="Debit">Debit</option>
                    <option value="Prepaid">Prepaid</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    Network Scheme
                  </label>
                  <select
                    value={scheme}
                    onChange={(e) => setScheme(e.target.value)}
                    className="block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-slate-850 dark:text-slate-200 text-xs py-3 px-4 focus:border-brand-blue"
                  >
                    <option value="Visa">Visa</option>
                    <option value="Mastercard">Mastercard</option>
                    <option value="RuPay">RuPay</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    Default Credit Limit (INR)
                  </label>
                  <input
                    type="number"
                    required
                    value={defaultLimit}
                    onChange={(e) => setDefaultLimit(parseInt(e.target.value) || 0)}
                    className="block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-slate-850 dark:text-slate-200 text-xs py-3 px-4 focus:border-brand-blue"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    Max Cards Issuable
                  </label>
                  <input
                    type="number"
                    required
                    value={maxCards}
                    onChange={(e) => setMaxCards(parseInt(e.target.value) || 1)}
                    className="block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-slate-850 dark:text-slate-200 text-xs py-3 px-4 focus:border-brand-blue"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full mt-2 flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-md text-xs font-bold text-white bg-brand-blue hover:bg-blue-600 focus:outline-none disabled:opacity-50 transition-all duration-150"
              >
                {submitting ? 'Creating...' : 'Create Card Program'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
