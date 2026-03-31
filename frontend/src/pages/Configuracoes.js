import React from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import BottomNav from '../components/BottomNav';
import Sidebar from '../components/Sidebar';
import { useAuth } from '../contexts/AuthContext';
import { LogOut, Settings } from 'lucide-react';

const Configuracoes = () => {
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col pb-16 lg:pb-0">
        <Header title="Configurações" subtitle="Perfil e configurações do sistema" />

        <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
          <div className="space-y-6">
            <div className="bg-white rounded-sm border border-slate-200 p-6">
              <h2 className="text-xl font-semibold text-slate-900 mb-6">Perfil do Administrador</h2>
              <div className="flex items-center gap-4 mb-6">
                <div className="w-20 h-20 rounded-full bg-slate-300 flex items-center justify-center text-slate-700 font-bold text-3xl">
                  {usuario?.nome?.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="text-lg font-semibold text-slate-900">{usuario?.nome}</p>
                  <p className="text-sm text-slate-600">{usuario?.email}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-sm border border-slate-200 p-6">
              <h2 className="text-xl font-semibold text-slate-900 mb-6">Configurações da Empresa</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Nome da Oficina</label>
                  <input
                    type="text"
                    defaultValue="Garagem Fácil"
                    disabled
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-sm text-slate-900"
                  />
                </div>
                <p className="text-sm text-slate-500">Funcionalidade completa em desenvolvimento</p>
              </div>
            </div>

            <div className="bg-white rounded-sm border border-slate-200 p-6">
              <h2 className="text-xl font-semibold text-slate-900 mb-6">Ações</h2>
              <button
                onClick={logout}
                data-testid="btn-logout"
                className="w-full flex items-center justify-center gap-3 px-6 py-3 bg-red-600 text-white rounded-sm font-medium hover:bg-red-700 transition-colors active:scale-[0.98]"
              >
                <LogOut size={20} strokeWidth={2} />
                Sair da Conta
              </button>
            </div>
          </div>
        </main>

        <BottomNav />
      </div>
    </div>
  );
};

export default Configuracoes;
