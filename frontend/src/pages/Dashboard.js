import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import BottomNav from '../components/BottomNav';
import Sidebar from '../components/Sidebar';
import api from '../services/api';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Car, FileText, Clock, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

const COLORS = {
  Aguardando: '#f59e0b',
  'Em Andamento': '#3b82f6',
  Pausada: '#f43f5e',
  'Concluídas': '#10b981'
};

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalData, setModalData] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    carregarDados();
  }, []);

  const carregarDados = async () => {
    try {
      const response = await api.get('/dashboard');
      setStats(response.data);
    } catch (error) {
      toast.error('Erro ao carregar dados do dashboard');
    } finally {
      setLoading(false);
    }
  };

  const abrirModal = (tipo) => {
    if (!stats) return;

    const dadosGraficoBarras = Object.entries(stats.stats_mensais).map(([mes, data]) => ({
      mes,
      abertas: data.abertas,
      concluidas: data.concluidas
    }));

    const dadosGraficoPizza = Object.entries(stats.distribuicao_status).map(([status, valor]) => ({
      name: status,
      value: valor
    }));

    setModalData({
      tipo,
      graficoBarras: dadosGraficoBarras,
      graficoPizza: dadosGraficoPizza,
      tempoMedio: stats.tempo_medio_conclusao_dias,
      custoTotal: stats.custo_total_concluidas
    });
    setModalOpen(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-slate-600">Carregando...</div>
      </div>
    );
  }

  const cards = [
    {
      titulo: 'Veículos Cadastrados',
      valor: stats?.veiculos_cadastrados || 0,
      icon: Car,
      cor: 'bg-blue-100 text-blue-800 border-blue-200',
      testId: 'card-veiculos'
    },
    {
      titulo: 'OS Abertas',
      valor: stats?.os_abertas || 0,
      icon: FileText,
      cor: 'bg-amber-100 text-amber-800 border-amber-200',
      testId: 'card-os-abertas'
    },
    {
      titulo: 'OS Aguardando',
      valor: stats?.os_aguardando || 0,
      icon: Clock,
      cor: 'bg-rose-100 text-rose-800 border-rose-200',
      testId: 'card-os-aguardando'
    },
    {
      titulo: 'OS Concluídas',
      valor: stats?.os_concluidas || 0,
      icon: CheckCircle,
      cor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      testId: 'card-os-concluidas'
    }
  ];

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col pb-16 lg:pb-0">
        <Header title="Garagem Fácil" subtitle="Gestão Automotiva" />
        
        <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {cards.map((card, idx) => {
              const Icon = card.icon;
              return (
                <button
                  key={idx}
                  onClick={() => abrirModal(card.titulo)}
                  data-testid={card.testId}
                  className={`p-6 bg-white border rounded-sm hover:shadow-sm hover:border-slate-300 transition-all text-left ${
                    card.cor.includes('border') ? '' : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className={`w-12 h-12 rounded-sm ${card.cor} flex items-center justify-center`}>
                      <Icon size={24} strokeWidth={2} />
                    </div>
                  </div>
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-400 mb-2">
                    {card.titulo}
                  </p>
                  <p className="text-4xl font-bold text-slate-900">{card.valor}</p>
                </button>
              );
            })}
          </div>

          <div className="bg-white rounded-sm border border-slate-200 p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold tracking-tight text-slate-800">
                Últimas Ordens de Serviço
              </h2>
              <button
                onClick={() => navigate('/ordens-servico')}
                data-testid="btn-ver-todas-os"
                className="text-sm text-blue-600 hover:text-blue-700 font-medium transition-colors"
              >
                Ver todas
              </button>
            </div>

            <div className="space-y-3">
              {stats?.ultimas_os?.length === 0 ? (
                <p className="text-slate-500 text-center py-8">Nenhuma ordem de serviço encontrada</p>
              ) : (
                stats?.ultimas_os?.map((os) => {
                  const statusClasses = {
                    Aguardando: 'bg-amber-100 text-amber-800 border-amber-200',
                    'Em Andamento': 'bg-blue-100 text-blue-800 border-blue-200',
                    Pausada: 'bg-rose-100 text-rose-800 border-rose-200',
                    'Concluídas': 'bg-emerald-100 text-emerald-800 border-emerald-200'
                  };

                  return (
                    <button
                      key={os.id}
                      onClick={() => navigate(`/ordens-servico/${os.id}`)}
                      data-testid={`os-item-${os.codigo}`}
                      className="w-full p-4 border border-slate-200 rounded-sm hover:shadow-sm hover:border-slate-300 transition-all text-left"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3 mb-2">
                            <span className="text-sm font-bold text-slate-900">{os.codigo}</span>
                            <span
                              className={`px-2 py-1 text-xs font-medium rounded-sm border ${statusClasses[os.status]}`}
                            >
                              {os.status}
                            </span>
                          </div>
                          <p className="text-sm font-medium text-slate-700 mb-1">{os.cliente_nome}</p>
                          <p className="text-sm text-slate-500 truncate">{os.descricao}</p>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </main>

        <BottomNav />
      </div>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto" data-testid="modal-graficos">
          <DialogHeader>
            <DialogTitle className="text-2xl font-semibold text-slate-900">
              Estatísticas - {modalData?.tipo}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-8 mt-6">
            <div>
              <h3 className="text-lg font-medium text-slate-800 mb-4">Evolução Mensal</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={modalData?.graficoBarras || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="mes" stroke="#64748b" />
                  <YAxis stroke="#64748b" />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="abertas" fill="#3b82f6" name="Abertas" />
                  <Bar dataKey="concluidas" fill="#10b981" name="Concluídas" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div>
              <h3 className="text-lg font-medium text-slate-800 mb-4">Distribuição por Status</h3>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={modalData?.graficoPizza || []}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={(entry) => `${entry.name}: ${entry.value}`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {modalData?.graficoPizza?.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[entry.name]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 bg-slate-50 rounded-sm border border-slate-200">
                <p className="text-sm text-slate-600 mb-2">Tempo Médio de Conclusão</p>
                <p className="text-3xl font-bold text-slate-900">
                  {modalData?.tempoMedio || 0} dias
                </p>
              </div>
              <div className="p-6 bg-slate-50 rounded-sm border border-slate-200">
                <p className="text-sm text-slate-600 mb-2">Custo Total Acumulado</p>
                <p className="text-3xl font-bold text-slate-900">
                  R$ {modalData?.custoTotal?.toFixed(2) || '0.00'}
                </p>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Dashboard;
