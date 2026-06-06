import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  CreditCard,
  Users,
  AlertTriangle,
  TrendingUp,
  Settings,
  LogOut,
  HelpCircle,
  Terminal,
} from 'lucide-react';

interface SidebarProps {
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

interface SidebarLink {
  to: string;
  label: string;
  icon: any;
  end?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, setMobileOpen }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const getNavLinks = (): SidebarLink[] => {
    if (!user) return [];

    const role = user.role;
    const baseLinks: SidebarLink[] = [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
    ];

    if (role === 'ADMIN') {
      return [
        ...baseLinks,
        { to: '/cards', label: 'Cards', icon: CreditCard },
        { to: '/cardholders', label: 'Cardholders', icon: Users },
        { to: '/transactions', label: 'Transactions', icon: TrendingUp },
        { to: '/fraud', label: 'Fraud Alerts', icon: AlertTriangle },
      ];
    }

    if (role === 'ISSUER') {
      return [
        ...baseLinks,
        { to: '/programs', label: 'Card Programs', icon: CreditCard },
        { to: '/cards', label: 'Cards', icon: CreditCard },
        { to: '/cardholders', label: 'Cardholders', icon: Users },
        { to: '/fraud', label: 'Fraud Alerts', icon: AlertTriangle },
      ];
    }

    if (role === 'CARDHOLDER') {
      return [
        ...baseLinks,
        { to: '/cards', label: 'My Cards', icon: CreditCard },
        { to: '/transactions', label: 'Transactions', icon: TrendingUp },
        { to: '/simulate', label: 'Simulate Charge', icon: Terminal },
      ];
    }

    return baseLinks;
  };

  const links: SidebarLink[] = [
    ...getNavLinks(),
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-navy-900 text-slate-300">
      {/* Brand logo */}
      <div className="flex items-center space-x-3 px-6 py-5 border-b border-navy-800">
        <div className="w-9 h-9 rounded-lg bg-brand-blue flex items-center justify-center text-white shadow-md shadow-brand-blue/20">
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <rect width="20" height="14" x="2" y="5" rx="2" />
            <line x1="2" x2="22" y1="10" y2="10" />
          </svg>
        </div>
        <span className="font-extrabold text-xl tracking-tight text-white font-sans">
          Card<span className="text-brand-blue">Vault</span>
        </span>
      </div>

      {/* User profile brief */}
      <div className="px-6 py-4 flex items-center space-x-3 border-b border-navy-800 bg-navy-950/20">
        <div className="w-10 h-10 rounded-full bg-brand-blue/10 border border-brand-blue/30 flex items-center justify-center font-bold text-brand-blue select-none">
          {user?.name.charAt(0)}
        </div>
        <div className="truncate">
          <div className="text-sm font-semibold text-white truncate">{user?.name}</div>
          <div className="text-[10px] font-bold text-brand-blue uppercase tracking-wider">
            {user?.role}
          </div>
        </div>
      </div>

      {/* Navigation list */}
      <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center space-x-3.5 px-4 py-3 rounded-xl font-medium text-sm transition-all duration-150 ${
                  isActive
                    ? 'bg-brand-blue text-white shadow-lg shadow-brand-blue/15'
                    : 'hover:bg-navy-800/60 hover:text-white'
                }`
              }
            >
              <Icon className="w-4.5 h-4.5" />
              <span>{link.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Footer / Logout */}
      <div className="p-4 border-t border-navy-800">
        <button
          onClick={handleLogout}
          className="w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium text-slate-400 hover:bg-navy-800/40 hover:text-red-400 transition-colors duration-150"
        >
          <LogOut className="w-4.5 h-4.5 text-slate-400 group-hover:text-red-400" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-shrink-0 w-64 h-screen fixed inset-y-0 left-0 border-r border-navy-950 z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile Drawer Panel */}
      <div
        className={`fixed inset-y-0 left-0 w-64 z-50 transform lg:hidden transition-transform duration-300 ease-in-out ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {sidebarContent}
      </div>
    </>
  );
};
