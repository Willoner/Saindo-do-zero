import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import BottomNav from '../components/BottomNav';
import Sidebar from '../components/Sidebar';
import api from '../services/api';
import { Plus, Search, Phone, Car } from 'lucide-react';
import { toast } from 'sonner';

const Clientes = () => {
  const [clientes, setClientes] = useState([]);
  const [clientesFiltrados, setClientesFiltrados] = useState([]);
  const [veiculosPorCliente, setVeiculosPorCliente] = useState({});
  const [busca, setBusca] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    carregarDados();
  }, []);

  useEffect(() => {
    const filtrados = clientes.filter(
      (cliente) =>
        cliente.nome.toLowerCase().includes(busca.toLowerCase()) ||
        cliente.telefone.includes(busca)
    );
    setClientesFiltrados(filtrados);
  }, [busca, clientes]);

  const carregarDados = async () => {
    try {
      const [clientesRes, veiculosRes] = await Promise.all([
        api.get('/clientes'),
        api.get('/veiculos')
      ]);

      setClientes(clientesRes.data);
      setClientesFiltrados(clientesRes.data);

      const veiculosMap = {};
      veiculosRes.data.forEach((veiculo) => {
        if (!veiculosMap[veiculo.cliente_id]) {
          veiculosMap[veiculo.cliente_id] = [];
        }
        veiculosMap[veiculo.cliente_id].push(veiculo);
      });
      setVeiculosPorCliente(veiculosMap);
    } catch (error) {
      toast.error('Erro ao carregar clientes');
    } finally {
      setLoading(false);
    }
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
        <Header title="Clientes" subtitle="Gerenciar clientes e veículos" />

        <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
          <div className="mb-6 flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
            <div className="relative flex-1 w-full sm:max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
              <input
                type="text"
                placeholder="Buscar por nome ou telefone..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                data-testid="input-busca-clientes"
                className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-sm focus:border-slate-900 focus:ring-1 focus:ring-slate-900 outline-none transition-colors text-slate-900"
              />
            </div>
            <button
              onClick={() => navigate('/clientes/novo')}
              data-testid="btn-novo-cliente"
              className="bg-slate-900 text-white px-6 py-2 rounded-sm font-medium hover:bg-slate-800 transition-colors active:scale-[0.98] flex items-center gap-2 w-full sm:w-auto justify-center"
            >
              <Plus size={20} strokeWidth={2} />
              Novo Cliente
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {clientesFiltrados.length === 0 ? (
              <div className="col-span-full text-center py-12">
                <p className="text-slate-500">
                  {busca ? 'Nenhum cliente encontrado' : 'Nenhum cliente cadastrado'}
                </p>
              </div>
            ) : (
              clientesFiltrados.map((cliente) => {
                const qtdVeiculos = veiculosPorCliente[cliente.id]?.length || 0;
                return (
                  <button
                    key={cliente.id}
                    onClick={() => navigate(`/clientes/${cliente.id}`)}
                    data-testid={`cliente-card-${cliente.id}`}
                    className="p-6 bg-white border border-slate-200 rounded-sm hover:shadow-sm hover:border-slate-300 transition-all text-left"
                  >
                    <h3 className="text-lg font-semibold text-slate-900 mb-3">{cliente.nome}</h3>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <Phone size={16} strokeWidth={2} />
                        <span>{cliente.telefone}</span>
                      </div>
                      {cliente.email && (
                        <div className="text-sm text-slate-600">{cliente.email}</div>
                      )}
                      <div className="flex items-center gap-2 text-sm text-slate-600 mt-3 pt-3 border-t border-slate-200">
                        <Car size={16} strokeWidth={2} />
                        <span className="font-medium">
                          {qtdVeiculos} {qtdVeiculos === 1 ? 'veículo' : 'veículos'}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </main>

        <BottomNav />
      </div>
    </div>
  );
};

export default Clientes;
