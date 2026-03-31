import React, { useState, useEffect, useCallback } from 'react';
import { Calendar as BigCalendar, momentLocalizer } from 'react-big-calendar';
import moment from 'moment';
import 'moment/locale/pt-br';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import Header from '../components/Header';
import BottomNav from '../components/BottomNav';
import Sidebar from '../components/Sidebar';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import api from '../services/api';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';

moment.locale('pt-br');
const localizer = momentLocalizer(moment);

const AgendaPage = () => {
  const [eventos, setEventos] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [veiculos, setVeiculos] = useState([]);
  const [veiculosFiltrados, setVeiculosFiltrados] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [novoEvento, setNovoEvento] = useState({
    titulo: '',
    cliente_id: '',
    veiculo_id: '',
    descricao: '',
    data_inicio: new Date(),
    data_fim: new Date(Date.now() + 60 * 60 * 1000) // 1 hora depois
  });

  useEffect(() => {
    carregarDados();
  }, []);

  const carregarDados = async () => {
    try {
      const [eventosRes, clientesRes, veiculosRes] = await Promise.all([
        api.get('/agenda'),
        api.get('/clientes'),
        api.get('/veiculos')
      ]);

      setEventos(
        eventosRes.data.map(ev => ({
          ...ev,
          start: new Date(ev.data_inicio),
          end: new Date(ev.data_fim),
          title: ev.titulo
        }))
      );
      setClientes(clientesRes.data);
      setVeiculos(veiculosRes.data);
    } catch (error) {
      toast.error('Erro ao carregar agenda');
    } finally {
      setLoading(false);
    }
  };

  const handleClienteChange = (clienteId) => {
    setNovoEvento({ ...novoEvento, cliente_id: clienteId, veiculo_id: '' });
    const veiculosDoCliente = veiculos.filter(v => v.cliente_id === clienteId);
    setVeiculosFiltrados(veiculosDoCliente);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const response = await api.post('/agenda', {
        ...novoEvento,
        data_inicio: novoEvento.data_inicio.toISOString(),
        data_fim: novoEvento.data_fim.toISOString()
      });

      const novoEventoCalendario = {
        ...response.data,
        start: new Date(response.data.data_inicio),
        end: new Date(response.data.data_fim),
        title: response.data.titulo
      };

      setEventos([...eventos, novoEventoCalendario]);
      setModalOpen(false);
      setNovoEvento({
        titulo: '',
        cliente_id: '',
        veiculo_id: '',
        descricao: '',
        data_inicio: new Date(),
        data_fim: new Date(Date.now() + 60 * 60 * 1000)
      });
      
      toast.success('Evento criado! Uma nova OS foi gerada automaticamente.');
    } catch (error) {
      toast.error('Erro ao criar evento');
    }
  };

  const handleSelectSlot = useCallback(({ start, end }) => {
    setNovoEvento({
      ...novoEvento,
      data_inicio: start,
      data_fim: end
    });
    setModalOpen(true);
  }, [novoEvento]);

  const handleSelectEvent = useCallback((event) => {
    if (event.os_id) {
      window.location.href = `/ordens-servico/${event.os_id}`;
    }
  }, []);

  const eventStyleGetter = (event) => {
    // Buscar a OS relacionada para pegar o status
    const statusColors = {
      Aguardando: { backgroundColor: '#f59e0b', borderColor: '#d97706' },
      'Em Andamento': { backgroundColor: '#3b82f6', borderColor: '#2563eb' },
      Pausada: { backgroundColor: '#f43f5e', borderColor: '#e11d48' },
      'Concluídas': { backgroundColor: '#10b981', borderColor: '#059669' }
    };

    // Cor padrão para eventos sem OS ou status desconhecido
    return {
      style: {
        backgroundColor: '#6366f1',
        borderColor: '#4f46e5',
        borderRadius: '4px',
        opacity: 0.9,
        color: 'white',
        border: '1px solid',
        display: 'block'
      }
    };
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-slate-600">Carregando...</div>
      </div>
    );
  }

  const messages = {
    allDay: 'Dia inteiro',
    previous: 'Anterior',
    next: 'Próximo',
    today: 'Hoje',
    month: 'Mês',
    week: 'Semana',
    day: 'Dia',
    agenda: 'Agenda',
    date: 'Data',
    time: 'Hora',
    event: 'Evento',
    noEventsInRange: 'Não há eventos neste período.',
    showMore: (total) => `+ (${total}) eventos`
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col pb-16 lg:pb-0">
        <Header title="Agenda" subtitle="Calendário de agendamentos" />

        <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
          <div className="mb-6 flex justify-between items-center">
            <div className="flex gap-4 flex-wrap">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-sm bg-amber-500"></div>
                <span className="text-sm text-slate-600">Aguardando</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-sm bg-blue-500"></div>
                <span className="text-sm text-slate-600">Em Andamento</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-sm bg-rose-500"></div>
                <span className="text-sm text-slate-600">Pausada</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-sm bg-emerald-500"></div>
                <span className="text-sm text-slate-600">Concluída</span>
              </div>
            </div>
            <button
              onClick={() => setModalOpen(true)}
              data-testid="btn-novo-evento"
              className="bg-slate-900 text-white px-6 py-2 rounded-sm font-medium hover:bg-slate-800 transition-colors active:scale-[0.98] flex items-center gap-2"
            >
              <Plus size={20} strokeWidth={2} />
              Novo Evento
            </button>
          </div>

          <div className="bg-white rounded-sm border border-slate-200 p-6" style={{ height: 'calc(100vh - 300px)', minHeight: '600px' }}>
            <BigCalendar
              localizer={localizer}
              events={eventos}
              startAccessor="start"
              endAccessor="end"
              style={{ height: '100%' }}
              messages={messages}
              selectable
              onSelectSlot={handleSelectSlot}
              onSelectEvent={handleSelectEvent}
              eventPropGetter={eventStyleGetter}
              views={['month', 'week', 'day', 'agenda']}
              defaultView="month"
            />
          </div>
        </main>

        <BottomNav />
      </div>

      {/* Modal de Novo Evento */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-2xl" data-testid="modal-novo-evento">
          <DialogHeader>
            <DialogTitle className="text-2xl font-semibold text-slate-900">
              Novo Evento
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-6 mt-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Título do Evento*
              </label>
              <input
                type="text"
                required
                value={novoEvento.titulo}
                onChange={(e) => setNovoEvento({ ...novoEvento, titulo: e.target.value })}
                data-testid="input-titulo"
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-sm focus:border-slate-900 focus:ring-1 focus:ring-slate-900 outline-none text-slate-900"
                placeholder="Ex: Revisão completa"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Cliente*
                </label>
                <select
                  required
                  value={novoEvento.cliente_id}
                  onChange={(e) => handleClienteChange(e.target.value)}
                  data-testid="select-cliente"
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-sm focus:border-slate-900 focus:ring-1 focus:ring-slate-900 outline-none text-slate-900"
                >
                  <option value="">Selecione um cliente</option>
                  {clientes.map(cliente => (
                    <option key={cliente.id} value={cliente.id}>
                      {cliente.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Veículo*
                </label>
                <select
                  required
                  value={novoEvento.veiculo_id}
                  onChange={(e) => setNovoEvento({ ...novoEvento, veiculo_id: e.target.value })}
                  data-testid="select-veiculo"
                  disabled={!novoEvento.cliente_id}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-sm focus:border-slate-900 focus:ring-1 focus:ring-slate-900 outline-none text-slate-900 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <option value="">Selecione um veículo</option>
                  {veiculosFiltrados.map(veiculo => (
                    <option key={veiculo.id} value={veiculo.id}>
                      {veiculo.marca} {veiculo.modelo} - {veiculo.placa}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Descrição do Serviço*
              </label>
              <textarea
                required
                value={novoEvento.descricao}
                onChange={(e) => setNovoEvento({ ...novoEvento, descricao: e.target.value })}
                data-testid="input-descricao"
                rows={3}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-sm focus:border-slate-900 focus:ring-1 focus:ring-slate-900 outline-none text-slate-900"
                placeholder="Descreva o serviço a ser realizado..."
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Data/Hora Início*
                </label>
                <input
                  type="datetime-local"
                  required
                  value={moment(novoEvento.data_inicio).format('YYYY-MM-DDTHH:mm')}
                  onChange={(e) => setNovoEvento({ ...novoEvento, data_inicio: new Date(e.target.value) })}
                  data-testid="input-data-inicio"
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-sm focus:border-slate-900 focus:ring-1 focus:ring-slate-900 outline-none text-slate-900"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Data/Hora Fim*
                </label>
                <input
                  type="datetime-local"
                  required
                  value={moment(novoEvento.data_fim).format('YYYY-MM-DDTHH:mm')}
                  onChange={(e) => setNovoEvento({ ...novoEvento, data_fim: new Date(e.target.value) })}
                  data-testid="input-data-fim"
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-sm focus:border-slate-900 focus:ring-1 focus:ring-slate-900 outline-none text-slate-900"
                />
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-sm p-4">
              <p className="text-sm text-blue-800">
                <strong>Nota:</strong> Ao criar este evento, uma Ordem de Serviço será automaticamente gerada com status "Aguardando".
              </p>
            </div>

            <div className="flex gap-4">
              <button
                type="submit"
                data-testid="btn-salvar-evento"
                className="flex-1 bg-slate-900 text-white px-6 py-3 rounded-sm font-medium hover:bg-slate-800 transition-colors active:scale-[0.98]"
              >
                Criar Evento e OS
              </button>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-6 py-3 border border-slate-200 rounded-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Cancelar
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AgendaPage;
