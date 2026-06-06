import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { Settings as SettingsIcon, ShieldAlert, KeyRound, User as UserIcon, Bell } from 'lucide-react';
import toast from 'react-hot-toast';

export const Settings: React.FC = () => {
  const { user, refreshUser } = useAuth();

  // Profile forms
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  // Password forms
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Admin Configs
  const [fraudThreshold, setFraudThreshold] = useState<number>(50000);
  const [emailNotifications, setEmailNotifications] = useState(true);

  const [loading, setLoading] = useState(true);
  const [submittingProfile, setSubmittingProfile] = useState(false);
  const [submittingPassword, setSubmittingPassword] = useState(false);
  const [submittingFraud, setSubmittingFraud] = useState(false);

  const fetchSettings = async () => {
    try {
      const response = await api.get('/settings');
      if (response.data.success) {
        const { profile, config } = response.data;
        setName(profile.name);
        setPhone(profile.phone || '');
        setAddress(profile.address || '');
        setFraudThreshold(config.fraudThreshold);
        setEmailNotifications(config.emailNotifications);
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
      toast.error('Could not fetch settings data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingProfile(true);
    try {
      const response = await api.patch('/settings/profile', {
        name,
        phone,
        address,
        emailNotifications,
      });
      if (response.data.success) {
        toast.success(response.data.message);
        await refreshUser();
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSubmittingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      return toast.error('New passwords do not match.');
    }
    if (newPassword.length < 6) {
      return toast.error('New password must be at least 6 characters.');
    }

    setSubmittingPassword(true);
    try {
      const response = await api.patch('/settings/change-password', {
        currentPassword,
        newPassword,
      });
      if (response.data.success) {
        toast.success(response.data.message);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to change password.');
    } finally {
      setSubmittingPassword(false);
    }
  };

  const handleUpdateFraudThreshold = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingFraud(true);
    try {
      const response = await api.put('/settings/fraud-threshold', {
        threshold: fraudThreshold,
      });
      if (response.data.success) {
        toast.success(response.data.message);
        setFraudThreshold(response.data.config.fraudThreshold);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update fraud limits.');
    } finally {
      setSubmittingFraud(false);
    }
  };

  if (loading) {
    return (
      <div className="w-full h-80 flex items-center justify-center text-slate-450">
        <LoaderSpinner />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Grid: Profile settings & Password Change */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Profile Update panel */}
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <h3 className="font-bold text-sm text-slate-800 dark:text-white mb-4 flex items-center space-x-2">
            <UserIcon className="w-4.5 h-4.5 text-brand-blue" />
            <span>Update Profile Details</span>
          </h3>

          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-450 dark:text-slate-400 uppercase mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-slate-850 dark:text-slate-200 text-xs py-3 px-4 focus:border-brand-blue"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-450 dark:text-slate-400 uppercase mb-1.5">
                Phone Number
              </label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-slate-850 dark:text-slate-200 text-xs py-3 px-4 focus:border-brand-blue"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-450 dark:text-slate-400 uppercase mb-1.5">
                Residential Billing Address
              </label>
              <textarea
                required
                rows={3}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-slate-850 dark:text-slate-200 text-xs py-2.5 px-4 focus:border-brand-blue resize-none"
              />
            </div>

            <div className="flex items-center space-x-3 pt-2">
              <input
                type="checkbox"
                id="emailNotifs"
                checked={emailNotifications}
                onChange={(e) => setEmailNotifications(e.target.checked)}
                className="w-4.5 h-4.5 text-brand-blue border-slate-300 rounded focus:ring-brand-blue"
              />
              <label htmlFor="emailNotifs" className="text-xs text-slate-655 dark:text-slate-400 font-medium cursor-pointer">
                Subscribe to transaction email logs
              </label>
            </div>

            <button
              type="submit"
              disabled={submittingProfile}
              className="w-full py-3 px-4 rounded-xl text-xs font-bold text-white bg-brand-blue hover:bg-blue-600 disabled:opacity-50 transition-colors"
            >
              {submittingProfile ? 'Saving...' : 'Save Profile Details'}
            </button>
          </form>
        </div>

        {/* Change Password panel */}
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <h3 className="font-bold text-sm text-slate-800 dark:text-white mb-4 flex items-center space-x-2">
            <KeyRound className="w-4.5 h-4.5 text-brand-blue" />
            <span>Update Secret Password</span>
          </h3>

          <form onSubmit={handleChangePassword} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-450 dark:text-slate-400 uppercase mb-1.5">
                Current Password
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-slate-850 dark:text-slate-200 text-xs py-3 px-4 focus:border-brand-blue"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-450 dark:text-slate-400 uppercase mb-1.5">
                New Password
              </label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-slate-850 dark:text-slate-200 text-xs py-3 px-4 focus:border-brand-blue"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-450 dark:text-slate-400 uppercase mb-1.5">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-transparent text-slate-850 dark:text-slate-200 text-xs py-3 px-4 focus:border-brand-blue"
              />
            </div>

            <button
              type="submit"
              disabled={submittingPassword}
              className="w-full py-3 px-4 rounded-xl text-xs font-bold text-white bg-brand-blue hover:bg-blue-600 disabled:opacity-50 transition-colors"
            >
              {submittingPassword ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>
      </div>

      {/* Admin Panel Configurations */}
      {user?.role === 'ADMIN' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <h3 className="font-bold text-sm text-slate-800 dark:text-white mb-4 flex items-center space-x-2">
            <ShieldAlert className="w-4.5 h-4.5 text-red-500" />
            <span>Global Fraud Risk Control Settings</span>
          </h3>

          <form onSubmit={handleUpdateFraudThreshold} className="space-y-6">
            <div className="space-y-3">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500 dark:text-slate-400 font-medium">
                  High-Value Transaction Flag Threshold (INR)
                </span>
                <span className="font-mono font-bold text-slate-800 dark:text-white text-sm bg-slate-50 dark:bg-slate-800 px-3 py-1 rounded-lg">
                  ₹{fraudThreshold.toLocaleString('en-IN')}
                </span>
              </div>
              <input
                type="range"
                min={5000}
                max={200000}
                step={5000}
                value={fraudThreshold}
                onChange={(e) => setFraudThreshold(parseInt(e.target.value))}
                className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-brand-blue"
              />
              <span className="text-[10px] text-slate-400 block leading-normal">
                Any transaction simulation whose amount equals or exceeds this limit will immediately trigger a PENDING status Fraud Alert logged under the RISK registry visible to issuers and admins.
              </span>
            </div>

            <button
              type="submit"
              disabled={submittingFraud}
              className="w-full sm:w-auto px-6 py-3 rounded-xl text-xs font-bold text-white bg-slate-800 hover:bg-slate-700 disabled:opacity-50 transition-colors"
            >
              {submittingFraud ? 'Saving Limits...' : 'Save Global Risk Settings'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

const LoaderSpinner = () => (
  <svg className="w-8 h-8 animate-spin text-brand-blue" fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
  </svg>
);
