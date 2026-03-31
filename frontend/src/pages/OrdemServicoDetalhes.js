import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import BottomNav from '../components/BottomNav';
import Sidebar from '../components/Sidebar';
import api from '../services/api';
import { ArrowLeft, Upload, Download, Share2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

const OrdemServicoDetalhes = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [os, setOs] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploadingFoto, setUploadingFoto] = useState(false);
  const [configuracoes, setConfiguracoes] = useState(null);

  useEffect(() => {
    carregarDados();
  }, [id]);

  const carregarDados = async () => {
    try {
      const [osRes, configRes] = await Promise.all([
        api.get(`/ordens-servico/${id}`),
        api.get('/configuracoes')
      ]);
      setOs(osRes.data);
      setConfiguracoes(configRes.data);
    } catch (error) {
      toast.error('Erro ao carregar ordem de serviço');
      navigate('/ordens-servico');
    } finally {
      setLoading(false);
    }
  };

  const handleUploadFoto = async (file) => {
    if (!file) return;
    
    setUploadingFoto(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await api.post('/upload', formData);
      const backendUrl = process.env.REACT_APP_BACKEND_URL;
      const fotoUrl = `${backendUrl}${response.data.url}`;
      
      const fotosAtualizadas = [...(os.fotos_servico || []), fotoUrl];
      
      await api.put(`/ordens-servico/${id}`, {
        fotos_servico: fotosAtualizadas
      });
      
      setOs({ ...os, fotos_servico: fotosAtualizadas });
      toast.success('Foto adicionada com sucesso!');
    } catch (error) {
      toast.error('Erro ao fazer upload da foto');
    } finally {
      setUploadingFoto(false);
    }
  };

  const handleRemoverFoto = async (fotoUrl) => {
    try {
      const fotosAtualizadas = os.fotos_servico.filter(f => f !== fotoUrl);
      await api.put(`/ordens-servico/${id}`, {
        fotos_servico: fotosAtualizadas
      });
      setOs({ ...os, fotos_servico: fotosAtualizadas });
      toast.success('Foto removida!');
    } catch (error) {
      toast.error('Erro ao remover foto');
    }
  };

  const handleAlterarStatus = async (novoStatus) => {
    try {
      await api.put(`/ordens-servico/${id}`, { status: novoStatus });
      setOs({ ...os, status: novoStatus });
      toast.success(`Status alterado para ${novoStatus}`);
    } catch (error) {
      toast.error('Erro ao alterar status');
    }
  };

  const gerarPDF = async () => {
    try {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      let yPos = 20;

      // Cabeçalho
      doc.setFontSize(20);
      doc.setTextColor(26, 26, 26);
      doc.text(configuracoes?.nome_oficina || 'Garagem Fácil', pageWidth / 2, yPos, { align: 'center' });
      
      yPos += 8;
      doc.setFontSize(10);
      doc.setTextColor(100, 100, 100);
      if (configuracoes?.telefone) {
        doc.text(`Tel: ${configuracoes.telefone}`, pageWidth / 2, yPos, { align: 'center' });
        yPos += 5;
      }
      if (configuracoes?.endereco) {
        doc.text(configuracoes.endereco, pageWidth / 2, yPos, { align: 'center' });
        yPos += 5;
      }

      yPos += 10;
      doc.setDrawColor(200, 200, 200);
      doc.line(15, yPos, pageWidth - 15, yPos);

      // Informações da OS
      yPos += 10;
      doc.setFontSize(16);
      doc.setTextColor(0, 0, 0);
      doc.text('ORDEM DE SERVIÇO', 15, yPos);
      
      yPos += 8;
      doc.setFontSize(10);
      doc.setTextColor(50, 50, 50);
      doc.text(`Código: ${os.codigo}`, 15, yPos);
      doc.text(`Data: ${new Date(os.criado_em).toLocaleDateString('pt-BR')}`, pageWidth - 60, yPos);
      
      yPos += 8;
      doc.text(`Status: ${os.status}`, 15, yPos);

      // Cliente e Veículo
      yPos += 12;
      doc.setFontSize(12);
      doc.setTextColor(0, 0, 0);
      doc.text('DADOS DO CLIENTE', 15, yPos);
      
      yPos += 7;
      doc.setFontSize(10);
      doc.setTextColor(50, 50, 50);
      doc.text(`Cliente: ${os.cliente_nome}`, 15, yPos);
      
      yPos += 5;
      doc.text(`Veículo: ${os.veiculo_info}`, 15, yPos);

      // Descrição
      yPos += 12;
      doc.setFontSize(12);
      doc.setTextColor(0, 0, 0);
      doc.text('DESCRIÇÃO DO SERVIÇO', 15, yPos);
      
      yPos += 7;
      doc.setFontSize(10);
      doc.setTextColor(50, 50, 50);
      const descricaoLines = doc.splitTextToSize(os.descricao, pageWidth - 30);
      doc.text(descricaoLines, 15, yPos);
      yPos += descricaoLines.length * 5;

      // Peças Utilizadas
      if (os.pecas && os.pecas.length > 0) {
        yPos += 10;
        doc.setFontSize(12);
        doc.setTextColor(0, 0, 0);
        doc.text('PEÇAS UTILIZADAS', 15, yPos);
        
        yPos += 7;
        const pecasData = os.pecas.map(p => [
          p.nome,
          p.quantidade.toString(),
          `R$ ${p.valor_unitario.toFixed(2)}`,
          `R$ ${(p.quantidade * p.valor_unitario).toFixed(2)}`
        ]);

        doc.autoTable({
          head: [['Descrição', 'Qtd', 'Valor Unit.', 'Total']],
          body: pecasData,
          startY: yPos,
          margin: { left: 15, right: 15 },
          headStyles: {
            fillColor: [30, 41, 59],
            textColor: 255,
            fontSize: 9,
            fontStyle: 'bold'
          },
          bodyStyles: {
            textColor: 80,
            fontSize: 9
          },
          columnStyles: {
            1: { halign: 'center' },
            2: { halign: 'right' },
            3: { halign: 'right' }
          }
        });

        yPos = doc.lastAutoTable.finalY + 10;
      }

      // Valor Total
      yPos += 5;
      doc.setFontSize(14);
      doc.setTextColor(26, 26, 26);
      doc.setFont(undefined, 'bold');
      doc.text(`Valor Total: R$ ${os.valor_total.toFixed(2)}`, pageWidth - 15, yPos, { align: 'right' });

      // Fotos (miniaturas)
      if (os.fotos_servico && os.fotos_servico.length > 0) {
        yPos += 15;
        doc.setFontSize(12);
        doc.setFont(undefined, 'normal');
        doc.text('FOTOS DO SERVIÇO', 15, yPos);
        yPos += 7;
        doc.setFontSize(9);
        doc.setTextColor(100, 100, 100);
        doc.text(`${os.fotos_servico.length} foto(s) anexada(s)`, 15, yPos);
      }

      // Rodapé
      const finalY = doc.internal.pageSize.getHeight() - 20;
      doc.setDrawColor(200, 200, 200);
      doc.line(15, finalY, pageWidth - 15, finalY);
      doc.setFontSize(8);
      doc.setTextColor(150, 150, 150);
      doc.text(`Gerado em ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')}`, pageWidth / 2, finalY + 5, { align: 'center' });

      // Salvar PDF
      doc.save(`OS-${os.codigo}.pdf`);
      
      // Atualizar URL do PDF na OS
      const pdfBlob = doc.output('blob');
      const pdfUrl = URL.createObjectURL(pdfBlob);
      await api.put(`/ordens-servico/${id}`, { pdf_url: pdfUrl });
      
      toast.success('PDF gerado com sucesso!');
    } catch (error) {
      toast.error('Erro ao gerar PDF');
      console.error(error);
    }
  };

  const compartilharWhatsApp = () => {
    const mensagem = encodeURIComponent(
      `*Ordem de Serviço ${os.codigo}*\n\n` +
      `Cliente: ${os.cliente_nome}\n` +
      `Veículo: ${os.veiculo_info}\n` +
      `Descrição: ${os.descricao}\n` +
      `Valor Total: R$ ${os.valor_total.toFixed(2)}\n\n` +
      `Status: ${os.status}\n` +
      `Acesse: ${window.location.href}`
    );
    
    window.open(`https://wa.me/?text=${mensagem}`, '_blank');
    toast.success('Abrindo WhatsApp...');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-slate-600">Carregando...</div>
      </div>
    );
  }

  const statusOptions = ['Aguardando', 'Em Andamento', 'Pausada', 'Concluídas'];
  const statusClasses = {
    Aguardando: 'bg-amber-100 text-amber-800 border-amber-200',
    'Em Andamento': 'bg-blue-100 text-blue-800 border-blue-200',
    Pausada: 'bg-rose-100 text-rose-800 border-rose-200',
    'Concluídas': 'bg-emerald-100 text-emerald-800 border-emerald-200'
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col pb-16 lg:pb-0">
        <Header title={`OS ${os.codigo}`} subtitle="Detalhes da ordem de serviço" />

        <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
          <button
            onClick={() => navigate('/ordens-servico')}
            data-testid="btn-voltar"
            className="flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-6 transition-colors"
          >
            <ArrowLeft size={20} />
            Voltar
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Coluna Principal */}
            <div className="lg:col-span-2 space-y-6">
              {/* Informações Básicas */}
              <div className="bg-white rounded-sm border border-slate-200 p-6">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900 mb-2">{os.codigo}</h2>
                    <span className={`px-3 py-1 text-sm font-medium rounded-sm border ${statusClasses[os.status]}`}>
                      {os.status}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={gerarPDF}
                      data-testid="btn-gerar-pdf"
                      className="p-2 border border-slate-200 rounded-sm hover:bg-slate-50 transition-colors"
                      title="Gerar PDF"
                    >
                      <Download size={20} className="text-slate-600" />
                    </button>
                    <button
                      onClick={compartilharWhatsApp}
                      data-testid="btn-whatsapp"
                      className="p-2 border border-slate-200 rounded-sm hover:bg-slate-50 transition-colors"
                      title="Compartilhar via WhatsApp"
                    >
                      <Share2 size={20} className="text-slate-600" />
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-slate-500 mb-1">Cliente</p>
                    <p className="text-base font-medium text-slate-900">{os.cliente_nome}</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500 mb-1">Veículo</p>
                    <p className="text-base font-medium text-slate-900">{os.veiculo_info}</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500 mb-1">Descrição do Serviço</p>
                    <p className="text-base text-slate-700">{os.descricao}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-200">
                    <div>
                      <p className="text-sm text-slate-500 mb-1">Criado em</p>
                      <p className="text-base text-slate-700">
                        {new Date(os.criado_em).toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                    {os.concluido_em && (
                      <div>
                        <p className="text-sm text-slate-500 mb-1">Concluído em</p>
                        <p className="text-base text-slate-700">
                          {new Date(os.concluido_em).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Peças Utilizadas */}
              {os.pecas && os.pecas.length > 0 && (
                <div className="bg-white rounded-sm border border-slate-200 p-6">
                  <h3 className="text-xl font-semibold text-slate-900 mb-4">Peças Utilizadas</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-slate-200">
                          <th className="text-left py-3 px-4 text-sm font-medium text-slate-700">Descrição</th>
                          <th className="text-center py-3 px-4 text-sm font-medium text-slate-700">Qtd</th>
                          <th className="text-right py-3 px-4 text-sm font-medium text-slate-700">Valor Unit.</th>
                          <th className="text-right py-3 px-4 text-sm font-medium text-slate-700">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {os.pecas.map((peca, idx) => (
                          <tr key={idx} className="border-b border-slate-100">
                            <td className="py-3 px-4 text-sm text-slate-900">{peca.nome}</td>
                            <td className="py-3 px-4 text-sm text-slate-700 text-center">{peca.quantidade}</td>
                            <td className="py-3 px-4 text-sm text-slate-700 text-right">
                              R$ {peca.valor_unitario.toFixed(2)}
                            </td>
                            <td className="py-3 px-4 text-sm font-medium text-slate-900 text-right">
                              R$ {(peca.quantidade * peca.valor_unitario).toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="flex justify-end pt-4 border-t border-slate-200 mt-4">
                    <div className="text-right">
                      <p className="text-sm text-slate-600 mb-1">Valor Total</p>
                      <p className="text-2xl font-bold text-slate-900">R$ {os.valor_total.toFixed(2)}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Fotos do Serviço */}
              <div className="bg-white rounded-sm border border-slate-200 p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-semibold text-slate-900">Fotos do Serviço</h3>
                  <label className="cursor-pointer">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => e.target.files[0] && handleUploadFoto(e.target.files[0])}
                      className="hidden"
                      data-testid="input-upload-foto"
                    />
                    <div className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-sm hover:bg-blue-700 transition-colors">
                      <Upload size={18} />
                      <span className="text-sm font-medium">
                        {uploadingFoto ? 'Enviando...' : 'Adicionar Foto'}
                      </span>
                    </div>
                  </label>
                </div>

                {os.fotos_servico && os.fotos_servico.length > 0 ? (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {os.fotos_servico.map((foto, idx) => (
                      <div key={idx} className="relative group">
                        <img
                          src={foto}
                          alt={`Foto ${idx + 1}`}
                          className="w-full h-40 object-cover rounded-sm border border-slate-200"
                        />
                        <button
                          onClick={() => handleRemoverFoto(foto)}
                          data-testid={`btn-remover-foto-${idx}`}
                          className="absolute top-2 right-2 p-2 bg-red-600 text-white rounded-sm opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 border-2 border-dashed border-slate-200 rounded-sm">
                    <Upload size={48} className="mx-auto text-slate-300 mb-4" />
                    <p className="text-slate-500">Nenhuma foto adicionada ainda</p>
                  </div>
                )}
              </div>
            </div>

            {/* Coluna Lateral - Ações */}
            <div className="space-y-6">
              <div className="bg-white rounded-sm border border-slate-200 p-6">
                <h3 className="text-lg font-semibold text-slate-900 mb-4">Alterar Status</h3>
                <div className="space-y-2">
                  {statusOptions.map(status => (
                    <button
                      key={status}
                      onClick={() => handleAlterarStatus(status)}
                      disabled={os.status === status}
                      data-testid={`btn-status-${status.toLowerCase().replace(/\s/g, '-')}`}
                      className={`w-full px-4 py-3 rounded-sm font-medium transition-colors text-left ${
                        os.status === status
                          ? `${statusClasses[status]} cursor-default`
                          : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-sm border border-slate-200 p-6">
                <h3 className="text-lg font-semibold text-slate-900 mb-4">Ações Rápidas</h3>
                <div className="space-y-3">
                  <button
                    onClick={gerarPDF}
                    data-testid="btn-gerar-pdf-sidebar"
                    className="w-full flex items-center gap-3 px-4 py-3 bg-slate-900 text-white rounded-sm hover:bg-slate-800 transition-colors"
                  >
                    <Download size={20} />
                    Gerar PDF
                  </button>
                  <button
                    onClick={compartilharWhatsApp}
                    data-testid="btn-whatsapp-sidebar"
                    className="w-full flex items-center gap-3 px-4 py-3 bg-green-600 text-white rounded-sm hover:bg-green-700 transition-colors"
                  >
                    <Share2 size={20} />
                    Compartilhar
                  </button>
                </div>
              </div>
            </div>
          </div>
        </main>

        <BottomNav />
      </div>
    </div>
  );
};

export default OrdemServicoDetalhes;
