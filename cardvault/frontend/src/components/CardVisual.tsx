import React from 'react';

interface CardVisualProps {
  number: string;
  name: string;
  expiry: string;
  network: string;
  type: string;
  status: string;
}

export const CardVisual: React.FC<CardVisualProps> = ({
  number,
  name,
  expiry,
  network,
  type,
  status,
}) => {
  // Select gradient based on card type / scheme
  let gradientClass = 'from-slate-900 to-slate-800'; // Default
  if (type.toLowerCase() === 'virtual') {
    gradientClass = 'from-indigo-950 via-slate-900 to-purple-950 border border-slate-700/50 backdrop-blur-md';
  } else if (type.toLowerCase() === 'credit') {
    gradientClass = 'from-amber-600 via-amber-800 to-stone-900';
  } else if (type.toLowerCase() === 'debit') {
    gradientClass = 'from-teal-600 via-teal-800 to-slate-900';
  } else if (type.toLowerCase() === 'prepaid') {
    gradientClass = 'from-cyan-600 via-blue-800 to-indigo-950';
  }

  // Format card number with spacing for display
  // e.g. "4111-XXXX-XXXX-8821" -> "4111 XXXX XXXX 8821"
  const formattedNumber = number.replace(/-/g, ' ');

  // Network Logo SVG / Area
  const renderNetworkLogo = () => {
    const scheme = network.toLowerCase();
    if (scheme === 'visa') {
      return (
        <span className="italic font-extrabold text-white text-2xl tracking-wider select-none">
          VISA
        </span>
      );
    }
    if (scheme === 'mastercard') {
      return (
        <div className="flex items-center -space-x-2 select-none">
          <div className="w-8 h-8 rounded-full bg-red-500 opacity-90" />
          <div className="w-8 h-8 rounded-full bg-amber-500 opacity-90" />
        </div>
      );
    }
    if (scheme === 'rupay') {
      return (
        <span className="font-extrabold text-white text-xl tracking-tight select-none">
          RuPay<span className="text-orange-400 font-bold">❯</span>
        </span>
      );
    }
    return <span className="font-bold text-white tracking-widest">{network.toUpperCase()}</span>;
  };

  // Status Badge Overlay for Card
  const getStatusBadge = () => {
    const s = status.toUpperCase();
    if (s === 'BLOCKED') {
      return (
        <div className="absolute top-2 right-2 bg-red-600/95 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-lg animate-pulse uppercase tracking-wider">
          Blocked
        </div>
      );
    }
    if (s === 'PENDING') {
      return (
        <div className="absolute top-2 right-2 bg-yellow-500/95 text-slate-900 text-[10px] font-bold px-2 py-0.5 rounded shadow-lg uppercase tracking-wider">
          Pending
        </div>
      );
    }
    if (s === 'EXPIRED') {
      return (
        <div className="absolute top-2 right-2 bg-slate-600/95 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-lg uppercase tracking-wider">
          Expired
        </div>
      );
    }
    if (s === 'CLOSED') {
      return (
        <div className="absolute top-2 right-2 bg-stone-700/95 text-stone-300 text-[10px] font-bold px-2 py-0.5 rounded shadow-lg uppercase tracking-wider">
          Closed
        </div>
      );
    }
    return null;
  };

  // Format expiry date string
  const formatExpiry = (expStr: string) => {
    try {
      const date = new Date(expStr);
      if (isNaN(date.getTime())) return '12/29';
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = String(date.getFullYear()).slice(-2);
      return `${month}/${year}`;
    } catch {
      return '12/29';
    }
  };

  return (
    <div className={`relative w-80 h-48 rounded-2xl bg-gradient-to-tr ${gradientClass} text-white p-6 shadow-xl overflow-hidden transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl`}>
      {/* Background graphic elements */}
      <div className="absolute -right-10 -bottom-10 w-40 h-40 rounded-full bg-white/5 blur-2xl pointer-events-none" />
      <div className="absolute -left-10 -top-10 w-32 h-32 rounded-full bg-black/10 blur-xl pointer-events-none" />
      
      {getStatusBadge()}

      {/* Top row: Type & Network */}
      <div className="flex justify-between items-start mb-6">
        <div>
          <span className="text-[10px] uppercase font-bold tracking-widest bg-white/10 px-2.5 py-0.5 rounded-full border border-white/10 backdrop-blur">
            {type}
          </span>
        </div>
        <div className="h-8 flex items-center">
          {renderNetworkLogo()}
        </div>
      </div>

      {/* Chip & contactless wave */}
      <div className="flex items-center space-x-3 mb-6">
        {/* Metallic Chip */}
        <div className="w-10 h-8 rounded-md bg-gradient-to-r from-yellow-300 via-amber-200 to-yellow-400 border border-amber-300/50 flex flex-col justify-between p-1.5 shadow">
          <div className="flex justify-between">
            <div className="w-2.5 h-1.5 border-r border-b border-amber-600/30" />
            <div className="w-2.5 h-1.5 border-l border-b border-amber-600/30" />
          </div>
          <div className="w-full h-1 border-t border-b border-amber-600/30" />
          <div className="flex justify-between">
            <div className="w-2.5 h-1.5 border-r border-t border-amber-600/30" />
            <div className="w-2.5 h-1.5 border-l border-t border-amber-600/30" />
          </div>
        </div>
        
        {/* Contactless Wave icon */}
        <svg className="w-5 h-5 text-white/50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M5 18a8 8 0 0 1 0-12" />
          <path d="M8.5 15.5a4.5 4.5 0 0 1 0-7" />
          <path d="M12 13a1 1 0 0 1 0-2" />
        </svg>
      </div>

      {/* Masked Card Number */}
      <div className="text-xl font-mono tracking-widest mb-6 font-semibold select-all text-slate-100 drop-shadow-md">
        {formattedNumber}
      </div>

      {/* Bottom row: Cardholder Name & Expiry */}
      <div className="flex justify-between items-end">
        <div className="truncate pr-4">
          <div className="text-[8px] uppercase tracking-widest text-slate-400 font-medium">Cardholder</div>
          <div className="text-xs uppercase font-semibold tracking-wide font-sans truncate max-w-[180px]">
            {name}
          </div>
        </div>
        <div className="flex-shrink-0 text-right">
          <div className="text-[8px] uppercase tracking-widest text-slate-400 font-medium">Expires</div>
          <div className="text-xs font-mono font-semibold tracking-wider">
            {formatExpiry(expiry)}
          </div>
        </div>
      </div>
    </div>
  );
};
