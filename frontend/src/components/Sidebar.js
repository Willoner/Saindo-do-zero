import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Home, FileText, Package, Users, Calendar, Settings, LogOut } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const Sidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { usuario, logout } = useAuth();

  const navItems = [
    { path: '/dashboard', icon: Home, label: 'Dashboard', testId: 'sidebar-dashboard' },
    { path: '/ordens-servico', icon: FileText, label: 'Ordens de Serviço', testId: 'sidebar-os' },
    { path: '/estoque', icon: Package, label: 'Estoque', testId: 'sidebar-estoque' },
    { path: '/clientes', icon: Users, label: 'Clientes', testId: 'sidebar-clientes' },
    { path: '/agenda', icon: Calendar, label: 'Agenda', testId: 'sidebar-agenda' },
    { path: '/configuracoes', icon: Settings, label: 'Configurações', testId: 'sidebar-config' },
  ];

  return (
    <div className="hidden lg:flex w-64 border-r border-slate-200 h-screen sticky top-0 bg-slate-50 flex-col">
      <div className="p-6 border-b border-slate-200">
        <h1 className="text-2xl font-bold text-slate-900">Garagem Fácil</h1>
        <p className="text-sm text-slate-500 mt-1">Gestão Automotiva</p>
      </div>
      
      <nav className="flex-1 p-4">
        {navItems.map((item) => {
          const isActive = location.pathname.startsWith(item.path);
          const Icon = item.icon;
          
          return (
            <Link
              key={item.path}
              to={item.path}
              data-testid={item.testId}
              className={`flex items-center gap-3 px-4 py-3 mb-2 rounded-sm transition-colors ${
                isActive
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon size={20} strokeWidth={2} />
              <span className="font-medium text-sm">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200">
        <div className="flex items-center gap-3 px-4 py-3 mb-2">
          <div className="w-8 h-8 rounded-full bg-slate-300 flex items-center justify-center text-slate-700 font-bold text-sm">
            {usuario?.nome?.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-900 truncate">{usuario?.nome}</p>
            <p className="text-xs text-slate-500 truncate">{usuario?.email}</p>
          </div>
        </div>
        <button
          onClick={logout}
          data-testid="sidebar-logout-btn"
          className="flex items-center gap-3 px-4 py-3 w-full rounded-sm text-slate-600 hover:bg-red-50 hover:text-red-600 transition-colors"
        >
          <LogOut size={20} strokeWidth={2} />
          <span className="font-medium text-sm">Sair</span>
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
