import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { SkeletonLoader } from '../components/SkeletonLoader';
import { UserCheck, ShieldAlert, Plus, Check, X, Search, FileText } from 'lucide-react';
import toast from 'react-hot-toast';

interface Cardholder {
  id: string;
  name: string;
  email: string;
  kycStatus: 'PENDING' | 'VERIFIED' | 'REJECTED';
  phone: string;
  address: string;
  createdAt: string;
  _count: { cards: number };
}

export const CardholdersList: React.FC = () => {
  const { user } = useAuth();
  const [cardholders, setCardholders] = useState<Cardholder[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Search state
  const [searchTerm, setSearchTerm] = useState('');

  // Modals state
  const [onboardModalOpen, setOnboardModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Onboard form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  const fetchCardholders = async () => {
    try {
      const response = await api.get('/cardholders');
      if (response.data.success) {
        setCardholders(response.data.cardholders);
      }
    } catch (error) {
      console.error('Failed to fetch cardholders:', error);
      toast.error('Could not load cardholders ledger.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCardholders();
  }, []);

  const handleOnboardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !phone || !address) {
      return toast.error('All fields are required.');
    }

    setSubmitting(true);
    try {
      const response = await api.post('/cardholders', { name, email, phone, address });
      if (response.data.success) {
        toast.success(response.data.message);
        setOnboardModalOpen(false);
        fetchCardholders();
        // Reset form
        setName('');
        setEmail('');
        setPhone('');
        setAddress('');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to onboard cardholder.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleKycUpdate = async (id: string, newStatus: 'VERIFIED' | 'REJECTED') => {
    try {
      const response = await api.patch(`/cardholders/${id}/kyc`, { kycStatus: newStatus });
      if (response.data.success) {
        toast.success(response.data.message);
        setCardholders((prev) =>
          prev.map((c) => (c.id === id ? { ...c, kycStatus: newStatus } : c))
        );
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update KYC status.');
    }
  };

  const filteredCardholders = cardholders.filter(
    (c) =>
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.phone.includes(searchTerm)
  );

  if (loading) {
    return <SkeletonLoader type="table" count={8} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            Register and audit customer profiles and KYC status.
          </p>
        </div>
        <button
          onClick={() => setOnboardModalOpen(true)}
          className="flex items-center space-x-2 bg-brand-blue hover:bg-blue-600 text-white font-bold px-4 py-2.5 rounded-xl text-xs shadow-md shadow-brand-blue/15 transition-all duration-150 active:scale-[0.98]"
        >
          <Plus className="w-4 h-4" />
          <span>Onboard Cardholder</span>
        </button>
      </div>

      {/* Control Search Panel */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex items-center space-x-3">
        <Search className="w-5 h-5 text-slate-400 flex-shrink-0" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search cardholders by name, email, phone..."
          className="bg-transparent text-slate-800 dark:text-white placeholder-slate-400 w-full focus:outline-none text-sm"
        />
      </div>

      {/* Table grid layout */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-bold">
                <th className="pb-3">Name & Email</th>
                <th className="pb-3">Phone</th>
                <th className="pb-3">Address</th>
                <th className="pb-3 text-center">KYC Status</th>
                <th className="pb-3 text-center">Cards Issued</th>
                <th className="pb-3 text-right">Verification Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-655 dark:text-slate-300">
              {filteredCardholders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No cardholders matching criteria found.
                  </td>
                </tr>
              ) : (
                filteredCardholders.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/20">
                    <td className="py-4">
                      <div className="font-bold text-slate-850 dark:text-white">{c.name}</div>
                      <div className="text-[10px] text-slate-450 dark:text-slate-400 font-mono mt-0.5">{c.email}</div>
                    </td>
                    <td className="py-4 font-semibold text-slate-700 dark:text-slate-300">
                      {c.phone}
                    </td>
                    <td className="py-4 truncate max-w-[200px]" title={c.address}>
                      {c.address}
                    </td>
                    <td className="py-4 text-center">
                      <span
                        className={`text-[9px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
                          c.kycStatus === 'VERIFIED'
                            ? 'bg-green-100 text-green-700 dark:bg-green-900/35 dark:text-green-400'
                            : c.kycStatus === 'PENDING'
                            ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/35 dark:text-yellow-400'
                            : 'bg-red-100 text-red-700 dark:bg-red-900/35 dark:text-red-400'
                        }`}
                      >
                        {c.kycStatus}
                      </span>
                    </td>
                    <td className="py-4 text-center font-bold text-slate-750 dark:text-slate-200">
                      {c._count.cards}
                    </td>
                    <td className="py-4 text-right">
                      {user?.role === 'ADMIN' && c.kycStatus === 'PENDING' ? (
                        <div className="flex justify-end space-x-2">
                          <button
                            onClick={() => handleKycUpdate(c.id, 'VERIFIED')}
                            className="bg-green-500 hover:bg-green-600 text-white p-1.5 rounded-lg flex items-center justify-center shadow-sm transition-colors"
                            title="Verify KYC"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleKycUpdate(c.id, 'REJECTED')}
                            className="bg-red-500 hover:bg-red-600 text-white p-1.5 rounded-lg flex items-center justify-center shadow-sm transition-colors"
                            title="Reject KYC"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-400 italic">No actions available</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Onboarding Modal */}
      {onboardModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-zoomIn">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/50">
              <h3 className="font-bold text-base text-slate-800 dark:text-white">Onboard Cardholder</h3>
              <button
                onClick={() => setOnboardModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleOnboardSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  Full Customer Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. John Doe"
                  className="block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-slate-850 dark:text-slate-200 text-xs py-3 px-4 focus:border-brand-blue"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. john@example.com"
                  className="block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-slate-850 dark:text-slate-200 text-xs py-3 px-4 focus:border-brand-blue"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  Phone Number
                </label>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. +919876543210"
                  className="block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-slate-850 dark:text-slate-200 text-xs py-3 px-4 focus:border-brand-blue"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  Residential Billing Address
                </label>
                <textarea
                  required
                  rows={3}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. Apartment, Street, City, Country"
                  className="block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-slate-850 dark:text-slate-200 text-xs py-2.5 px-4 focus:border-brand-blue resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full mt-2 flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-md text-xs font-bold text-white bg-brand-blue hover:bg-blue-600 focus:outline-none disabled:opacity-50 transition-all duration-150"
              >
                {submitting ? 'Onboarding...' : 'Onboard Profile (PENDING KYC)'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
