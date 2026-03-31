import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Header from '../components/Header';
import BottomNav from '../components/BottomNav';
import Sidebar from '../components/Sidebar';
import api from '../services/api';
import { ArrowLeft, Plus, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';

const ClienteForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [cliente, setCliente] = useState({ nome: '', telefone: '', email: '' });
  const [veiculos, setVeiculos] = useState([{ placa: '', modelo: '', marca: '', ano: '', cor: '', foto_url: '' }]);

  useEffect(() => {
    if (id) {
      carregarCliente();
    }
  }, [id]);

  const carregarCliente = async () => {
    try {
      const [clienteRes, veiculosRes] = await Promise.all([
        api.get(`/clientes/${id}`),
        api.get(`/veiculos?cliente_id=${id}`)
      ]);
      setCliente(clienteRes.data);
      if (veiculosRes.data.length > 0) {
        setVeiculos(veiculosRes.data);
      }
    } catch (error) {
      toast.error('Erro ao carregar cliente');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      let clienteId = id;

      if (id) {
        await api.put(`/clientes/${id}`, cliente);
        toast.success('Cliente atualizado!');
      } else {
        const response = await api.post('/clientes', cliente);
        clienteId = response.data.id;
        toast.success('Cliente criado!');
      }

      for (const veiculo of veiculos) {
        if (veiculo.placa && veiculo.modelo) {
          const veiculoData = { ...veiculo, cliente_id: clienteId };
          if (veiculo.id) {
            // Atualizar veículo existente não implementado no backend, apenas criar novos
          } else {
            await api.post('/veiculos', veiculoData);
          }
        }
      }

      navigate('/clientes');
    } catch (error) {
      toast.error('Erro ao salvar cliente');
    } finally {
      setLoading(false);
    }
  };

  const adicionarVeiculo = () => {
    setVeiculos([...veiculos, { placa: '', modelo: '', marca: '', ano: '', cor: '', foto_url: '' }]);
  };

  const removerVeiculo = (index) => {
    const novosVeiculos = veiculos.filter((_, i) => i !== index);
    setVeiculos(novosVeiculos.length > 0 ? novosVeiculos : [{ placa: '', modelo: '', marca: '', ano: '', cor: '', foto_url: '' }]);
  };

  const handleVeiculoChange = (index, field, value) => {
    const novosVeiculos = [...veiculos];
    novosVeiculos[index][field] = value;
    setVeiculos(novosVeiculos);
  };

  const handleUploadFoto = async (index, file) => {
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await api.post('/upload', formData);
      const backendUrl = process.env.REACT_APP_BACKEND_URL;
      const fotoUrl = `${backendUrl}${response.data.url}`;
      handleVeiculoChange(index, 'foto_url', fotoUrl);
      toast.success('Foto enviada!');
    } catch (error) {
      toast.error('Erro ao enviar foto');
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col pb-16 lg:pb-0">
        <Header title={id ? 'Editar Cliente' : 'Novo Cliente'} subtitle="Cadastro de cliente e veículos" />

        <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
          <button
            onClick={() => navigate('/clientes')}
            data-testid="btn-voltar"
            className="flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-6 transition-colors"
          >
            <ArrowLeft size={20} />
            Voltar
          </button>

          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="bg-white rounded-sm border border-slate-200 p-6">
              <h2 className="text-xl font-semibold text-slate-900 mb-6">Dados do Cliente</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-2">Nome*</label>
                  <input
                    type="text"
                    required
                    value={cliente.nome}
                    onChange={(e) => setCliente({ ...cliente, nome: e.target.value })}
                    data-testid="input-nome"
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-sm focus:border-slate-900 focus:ring-1 focus:ring-slate-900 outline-none text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Telefone*</label>
                  <input
                    type="text"
                    required
                    value={cliente.telefone}
                    onChange={(e) => setCliente({ ...cliente, telefone: e.target.value })}
                    data-testid="input-telefone"
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-sm focus:border-slate-900 focus:ring-1 focus:ring-slate-900 outline-none text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Email</label>
                  <input
                    type="email"
                    value={cliente.email || ''}
                    onChange={(e) => setCliente({ ...cliente, email: e.target.value })}
                    data-testid="input-email"
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-sm focus:border-slate-900 focus:ring-1 focus:ring-slate-900 outline-none text-slate-900"
                  />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-sm border border-slate-200 p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-semibold text-slate-900">Veículos</h2>
                <button
                  type="button"
                  onClick={adicionarVeiculo}
                  data-testid="btn-adicionar-veiculo"
                  className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium transition-colors"
                >
                  <Plus size={20} />
                  Adicionar Veículo
                </button>
              </div>

              <div className="space-y-6">
                {veiculos.map((veiculo, index) => (
                  <div key={index} className="p-4 border border-slate-200 rounded-sm">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-sm font-medium text-slate-700">Veículo #{index + 1}</h3>
                      {veiculos.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removerVeiculo(index)}
                          data-testid={`btn-remover-veiculo-${index}`}
                          className="text-red-600 hover:text-red-700 transition-colors"
                        >
                          <Trash2 size={18} />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Placa*</label>
                        <input
                          type="text"
                          required
                          value={veiculo.placa}
                          onChange={(e) => handleVeiculoChange(index, 'placa', e.target.value)}
                          data-testid={`input-placa-${index}`}
                          className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-sm focus:border-slate-900 focus:ring-1 focus:ring-slate-900 outline-none text-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Modelo*</label>
                        <input
                          type="text"
                          required
                          value={veiculo.modelo}
                          onChange={(e) => handleVeiculoChange(index, 'modelo', e.target.value)}
                          data-testid={`input-modelo-${index}`}
                          className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-sm focus:border-slate-900 focus:ring-1 focus:ring-slate-900 outline-none text-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Marca*</label>
                        <input
                          type="text"
                          required
                          value={veiculo.marca}
                          onChange={(e) => handleVeiculoChange(index, 'marca', e.target.value)}
                          data-testid={`input-marca-${index}`}
                          className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-sm focus:border-slate-900 focus:ring-1 focus:ring-slate-900 outline-none text-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Ano*</label>
                        <input
                          type="text"
                          required
                          value={veiculo.ano}
                          onChange={(e) => handleVeiculoChange(index, 'ano', e.target.value)}
                          data-testid={`input-ano-${index}`}
                          className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-sm focus:border-slate-900 focus:ring-1 focus:ring-slate-900 outline-none text-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Cor*</label>
                        <input
                          type="text"
                          required
                          value={veiculo.cor}
                          onChange={(e) => handleVeiculoChange(index, 'cor', e.target.value)}
                          data-testid={`input-cor-${index}`}
                          className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-sm focus:border-slate-900 focus:ring-1 focus:ring-slate-900 outline-none text-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Foto do Veículo</label>
                        <div className="flex gap-2">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => e.target.files[0] && handleUploadFoto(index, e.target.files[0])}
                            data-testid={`input-foto-${index}`}
                            className="hidden"
                            id={`foto-${index}`}
                          />
                          <label
                            htmlFor={`foto-${index}`}
                            className="flex-1 px-4 py-2 bg-slate-50 border border-slate-200 rounded-sm cursor-pointer hover:bg-slate-100 transition-colors flex items-center justify-center gap-2 text-slate-700"
                          >
                            <Upload size={18} />
                            <span className="text-sm">Escolher foto</span>
                          </label>
                          {veiculo.foto_url && (
                            <img src={veiculo.foto_url} alt="Preview" className="w-12 h-12 object-cover rounded-sm border border-slate-200" />
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-4">
              <button
                type="submit"
                disabled={loading}
                data-testid="btn-salvar"
                className="flex-1 bg-slate-900 text-white px-6 py-3 rounded-sm font-medium hover:bg-slate-800 transition-colors active:scale-[0.98] disabled:opacity-50"
              >
                {loading ? 'Salvando...' : 'Salvar Cliente'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/clientes')}
                className="px-6 py-3 border border-slate-200 rounded-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Cancelar
              </button>
            </div>
          </form>
        </main>

        <BottomNav />
      </div>
    </div>
  );
};

export default ClienteForm;
