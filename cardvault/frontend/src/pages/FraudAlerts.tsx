import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { SkeletonLoader } from '../components/SkeletonLoader';
import { AlertTriangle, ShieldCheck, Check, ShieldAlert } from 'lucide-react';
import toast from 'react-hot-toast';

interface FraudAlert {
  id: string;
  reason: string;
  status: 'PENDING' | 'RESOLVED';
  createdAt: string;
  card: {
    maskedNumber: string;
    user: { name: string; email: string };
  };
  transaction?: {
    amount: number;
    currency: string;
    merchant: string;
    status: string;
  };
}

export const FraudAlerts: React.FC = () => {
  const [alerts, setAlerts] = useState<FraudAlert[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAlerts = async () => {
    try {
      const response = await api.get('/fraud/alerts');
      if (response.data.success) {
        setAlerts(response.data.alerts);
      }
    } catch (error) {
      console.error('Failed to fetch fraud alerts:', error);
      toast.error('Could not load fraud alerts registry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, []);

  const handleResolveAlert = async (id: string) => {
    try {
      const response = await api.patch(`/fraud/alerts/${id}/resolve`);
      if (response.data.success) {
        toast.success(response.data.message);
        setAlerts((prev) =>
          prev.map((a) => (a.id === id ? { ...a, status: 'RESOLVED' } : a))
        );
      }
    } catch (error) {
      console.error('Failed to resolve alert:', error);
      toast.error('Failed to resolve fraud alert.');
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
    return <SkeletonLoader type="table" count={8} />;
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
          Audit and resolve real-time risk alerts and transaction flags.
        </p>
      </div>

      {/* Grid listing */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-bold">
                <th className="pb-3">Flag Trigger Details</th>
                <th className="pb-3">Card Mask / Holder</th>
                <th className="pb-3">Transaction Context</th>
                <th className="pb-3">Logged Date</th>
                <th className="pb-3 text-center">Status</th>
                <th className="pb-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-655 dark:text-slate-300">
              {alerts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No fraud alerts logged in the system.
                  </td>
                </tr>
              ) : (
                alerts.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/20">
                    <td className="py-4 pr-4 max-w-xs">
                      <div className="flex items-start space-x-2">
                        {a.status === 'PENDING' ? (
                          <ShieldAlert className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                        ) : (
                          <ShieldCheck className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                        )}
                        <span className="font-bold text-slate-800 dark:text-white leading-normal">
                          {a.reason}
                        </span>
                      </div>
                    </td>
                    <td className="py-4">
                      <div className="font-mono font-semibold text-slate-700 dark:text-slate-350">
                        {a.card.maskedNumber}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {a.card.user.name}
                      </div>
                    </td>
                    <td className="py-4">
                      {a.transaction ? (
                        <div>
                          <span className="font-bold text-slate-700 dark:text-slate-300">
                            {formatCurrency(a.transaction.amount)}
                          </span>{' '}
                          at{' '}
                          <span className="font-medium">{a.transaction.merchant}</span>
                          <span className="block text-[9px] text-slate-450 uppercase mt-0.5">
                            Status: {a.transaction.status}
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">No transaction details</span>
                      )}
                    </td>
                    <td className="py-4 text-slate-500">
                      {new Date(a.createdAt).toLocaleString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-4 text-center">
                      <span
                        className={`text-[9px] font-bold px-2.5 py-0.5 rounded uppercase tracking-wider ${
                          a.status === 'RESOLVED'
                            ? 'bg-green-100 text-green-700 dark:bg-green-900/35 dark:text-green-400'
                            : 'bg-red-100 text-red-700 dark:bg-red-900/35 dark:text-red-400'
                        }`}
                      >
                        {a.status}
                      </span>
                    </td>
                    <td className="py-4 text-right">
                      {a.status === 'PENDING' ? (
                        <button
                          onClick={() => handleResolveAlert(a.id)}
                          className="bg-brand-blue hover:bg-blue-600 text-white font-bold px-3 py-1.5 rounded-lg text-[10px] shadow-sm transition-colors duration-150"
                        >
                          Mark Resolved
                        </button>
                      ) : (
                        <span className="text-[10px] text-slate-400 italic">Resolved</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
