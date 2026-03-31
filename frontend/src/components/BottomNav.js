import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, FileText, Package, Users, Calendar, Settings } from 'lucide-react';

const BottomNav = () => {
  const location = useLocation();

  const navItems = [
    { path: '/dashboard', icon: Home, label: 'Dashboard', testId: 'nav-dashboard' },
    { path: '/ordens-servico', icon: FileText, label: 'OS', testId: 'nav-os' },
    { path: '/estoque', icon: Package, label: 'Estoque', testId: 'nav-estoque' },
    { path: '/clientes', icon: Users, label: 'Clientes', testId: 'nav-clientes' },
    { path: '/agenda', icon: Calendar, label: 'Agenda', testId: 'nav-agenda' },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 z-50 lg:hidden">
      <div className="flex justify-around items-center h-16">
        {navItems.map((item) => {
          const isActive = location.pathname.startsWith(item.path);
          const Icon = item.icon;
          
          return (
            <Link
              key={item.path}
              to={item.path}
              data-testid={item.testId}
              className={`flex flex-col items-center justify-center flex-1 h-full transition-colors ${
                isActive
                  ? 'text-slate-900 bg-slate-50'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <Icon size={20} strokeWidth={2} />
              <span className="text-xs mt-1 font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
};

export default BottomNav;
