import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import BottomNav from '../components/BottomNav';
import Sidebar from '../components/Sidebar';
import api from '../services/api';
import { Plus } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { toast } from 'sonner';

const OrdensServico = () => {
  const [ordens, setOrdens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusAtivo, setStatusAtivo] = useState('all');
  const navigate = useNavigate();

  useEffect(() => {
    carregarOrdens();
  }, []);

  const carregarOrdens = async () => {
    try {
      const response = await api.get('/ordens-servico');
      setOrdens(response.data);
    } catch (error) {
      toast.error('Erro ao carregar ordens de serviço');
    } finally {
      setLoading(false);
    }
  };

  const filtrarPorStatus = (status) => {
    if (status === 'all') return ordens;
    return ordens.filter(os => os.status === status);
  };

  const statusClasses = {
    Aguardando: 'bg-amber-100 text-amber-800 border-amber-200',
    'Em Andamento': 'bg-blue-100 text-blue-800 border-blue-200',
    Pausada: 'bg-rose-100 text-rose-800 border-rose-200',
    'Concluídas': 'bg-emerald-100 text-emerald-800 border-emerald-200'
  };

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
        <Header title="Ordens de Serviço" subtitle="Gerenciar ordens de serviço" />

        <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
          <div className="mb-6 flex justify-end">
            <button
              onClick={() => toast.info('Funcionalidade em desenvolvimento')}
              data-testid="btn-nova-os"
              className="bg-slate-900 text-white px-6 py-2 rounded-sm font-medium hover:bg-slate-800 transition-colors active:scale-[0.98] flex items-center gap-2"
            >
              <Plus size={20} strokeWidth={2} />
              Nova OS
            </button>
          </div>

          <Tabs defaultValue="all" className="w-full" onValueChange={setStatusAtivo}>
            <TabsList className="grid w-full grid-cols-5 mb-6">
              <TabsTrigger value="all" data-testid="tab-todas">Todas</TabsTrigger>
              <TabsTrigger value="Aguardando" data-testid="tab-aguardando">Aguardando</TabsTrigger>
              <TabsTrigger value="Em Andamento" data-testid="tab-andamento">Em Andamento</TabsTrigger>
              <TabsTrigger value="Pausada" data-testid="tab-pausada">Pausada</TabsTrigger>
              <TabsTrigger value="Concluídas" data-testid="tab-concluidas">Concluídas</TabsTrigger>
            </TabsList>

            {['all', 'Aguardando', 'Em Andamento', 'Pausada', 'Concluídas'].map(status => (
              <TabsContent key={status} value={status} className="space-y-4">
                {filtrarPorStatus(status).length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-slate-500">Nenhuma ordem de serviço encontrada</p>
                  </div>
                ) : (
                  filtrarPorStatus(status).map(os => (
                    <button
                      key={os.id}
                      onClick={() => toast.info('Detalhes da OS em desenvolvimento')}
                      data-testid={`os-${os.codigo}`}
                      className="w-full p-6 bg-white border border-slate-200 rounded-sm hover:shadow-sm hover:border-slate-300 transition-all text-left"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-3">
                            <span className="text-lg font-bold text-slate-900">{os.codigo}</span>
                            <span className={`px-3 py-1 text-xs font-medium rounded-sm border ${statusClasses[os.status]}`}>
                              {os.status}
                            </span>
                          </div>
                          <p className="text-base font-medium text-slate-700 mb-2">{os.cliente_nome}</p>
                          <p className="text-sm text-slate-600 mb-2">{os.veiculo_info}</p>
                          <p className="text-sm text-slate-500">{os.descricao}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-slate-600 mb-1">Valor Total</p>
                          <p className="text-xl font-bold text-slate-900">R$ {os.valor_total.toFixed(2)}</p>
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </TabsContent>
            ))}
          </Tabs>
        </main>

        <BottomNav />
      </div>
    </div>
  );
};

export default OrdensServico;
