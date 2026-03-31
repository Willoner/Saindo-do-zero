import React from 'react';
import { Settings } from 'lucide-react';
import { Link } from 'react-router-dom';

const Header = ({ title, subtitle }) => {
  return (
    <header className="sticky top-0 backdrop-blur-xl bg-white/80 border-b border-slate-200 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">{title}</h1>
          {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
        </div>
        <Link
          to="/configuracoes"
          data-testid="header-settings-btn"
          className="lg:hidden p-2 rounded-sm hover:bg-slate-100 transition-colors"
        >
          <Settings size={24} className="text-slate-600" strokeWidth={2} />
        </Link>
      </div>
    </header>
  );
};

export default Header;
