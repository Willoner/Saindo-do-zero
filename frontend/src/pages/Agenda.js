import React from 'react';
import Header from '../components/Header';
import BottomNav from '../components/BottomNav';
import Sidebar from '../components/Sidebar';
import { Calendar } from 'lucide-react';

const Agenda = () => {
  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col pb-16 lg:pb-0">
        <Header title="Agenda" subtitle="Calendário de agendamentos" />

        <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
          <div className="bg-white rounded-sm border border-slate-200 p-12 text-center">
            <Calendar size={64} className="mx-auto text-slate-300 mb-6" strokeWidth={1.5} />
            <h3 className="text-2xl font-semibold text-slate-800 mb-3">Calendário em Desenvolvimento</h3>
            <p className="text-slate-600 mb-6">
              A funcionalidade de agenda com calendário interativo está sendo implementada.
            </p>
            <div className="text-sm text-slate-500">
              <p>Recursos planejados:</p>
              <ul className="mt-3 space-y-2">
                <li>✓ Visualização mensal/semanal</li>
                <li>✓ Criação de eventos</li>
                <li>✓ Geração automática de OS ao criar evento</li>
                <li>✓ Cores por status</li>
              </ul>
            </div>
          </div>
        </main>

        <BottomNav />
      </div>
    </div>
  );
};

export default Agenda;
