import React, { useState, useEffect } from 'react';
import Header from '../components/Header';
import BottomNav from '../components/BottomNav';
import Sidebar from '../components/Sidebar';
import api from '../services/api';
import { Plus, Search, Package } from 'lucide-react';
import { toast } from 'sonner';

const Estoque = () => {
  const [itens, setItens] = useState([]);
  const [busca, setBusca] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    carregarEstoque();
  }, []);

  const carregarEstoque = async () => {
    try {
      const response = await api.get('/estoque');
      setItens(response.data);
    } catch (error) {
      toast.error('Erro ao carregar estoque');
    } finally {
      setLoading(false);
    }
  };

  const itensFiltrados = itens.filter(item =>
    item.nome.toLowerCase().includes(busca.toLowerCase()) ||
    item.codigo.toLowerCase().includes(busca.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-slate-600">Carregando...</div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col pb-16 lg:pb-0">
        <Header title="Estoque" subtitle="Gerenciar peças e componentes" />

        <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
          <div className="mb-6 flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
            <div className="relative flex-1 w-full sm:max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
              <input
                type="text"
                placeholder="Buscar por nome ou código..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                data-testid="input-busca-estoque"
                className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-sm focus:border-slate-900 focus:ring-1 focus:ring-slate-900 outline-none transition-colors text-slate-900"
              />
            </div>
            <button
              onClick={() => toast.info('Funcionalidade em desenvolvimento')}
              data-testid="btn-novo-item"
              className="bg-slate-900 text-white px-6 py-2 rounded-sm font-medium hover:bg-slate-800 transition-colors active:scale-[0.98] flex items-center gap-2 w-full sm:w-auto justify-center"
            >
              <Plus size={20} strokeWidth={2} />
              Nova Peça
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {itensFiltrados.length === 0 ? (
              <div className="col-span-full text-center py-12">
                <Package size={48} className="mx-auto text-slate-300 mb-4" />
                <p className="text-slate-500">
                  {busca ? 'Nenhum item encontrado' : 'Nenhum item no estoque'}
                </p>
              </div>
            ) : (
              itensFiltrados.map(item => (
                <div
                  key={item.id}
                  data-testid={`item-${item.codigo}`}
                  className="p-6 bg-white border border-slate-200 rounded-sm hover:shadow-sm hover:border-slate-300 transition-all"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-12 h-12 rounded-sm bg-blue-100 flex items-center justify-center">
                      <Package size={24} className="text-blue-600" strokeWidth={2} />
                    </div>
                    <span className={`px-2 py-1 text-xs font-medium rounded-sm ${
                      item.quantidade < 5 ? 'bg-red-100 text-red-800 border border-red-200' : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                    }`}>
                      {item.quantidade < 5 ? 'Baixo' : 'OK'}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900 mb-2">{item.nome}</h3>
                  <p className="text-sm text-slate-600 mb-3">Código: {item.codigo}</p>
                  <div className="flex justify-between items-center pt-3 border-t border-slate-200">
                    <div>
                      <p className="text-xs text-slate-500">Quantidade</p>
                      <p className="text-xl font-bold text-slate-900">{item.quantidade}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-500">Valor Unit.</p>
                      <p className="text-lg font-semibold text-slate-900">R$ {item.valor_unitario.toFixed(2)}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </main>

        <BottomNav />
      </div>
    </div>
  );
};

export default Estoque;
