import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Wrench } from 'lucide-react';
import { toast } from 'sonner';

const Login = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        await login(email, senha);
        toast.success('Login realizado com sucesso!');
      } else {
        await register(nome, email, senha);
        toast.success('Cadastro realizado com sucesso!');
      }
      navigate('/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao processar solicitação');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-sm bg-slate-900 mb-4">
            <Wrench size={32} className="text-white" strokeWidth={2} />
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 mb-2">Garagem Fácil</h1>
          <p className="text-base text-slate-600">Gestão Automotiva</p>
        </div>

        <div className="bg-white rounded-sm border border-slate-200 p-8">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-800 mb-6">
            {isLogin ? 'Entrar' : 'Criar Conta'}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            {!isLogin && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2" htmlFor="nome">
                  Nome
                </label>
                <input
                  id="nome"
                  type="text"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  required={!isLogin}
                  data-testid="input-nome"
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-sm focus:border-slate-900 focus:ring-1 focus:ring-slate-900 outline-none transition-colors text-slate-900"
                  placeholder="Seu nome completo"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2" htmlFor="email">
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                data-testid="input-email"
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-sm focus:border-slate-900 focus:ring-1 focus:ring-slate-900 outline-none transition-colors text-slate-900"
                placeholder="seu@email.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2" htmlFor="senha">
                Senha
              </label>
              <input
                id="senha"
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                required
                data-testid="input-senha"
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-sm focus:border-slate-900 focus:ring-1 focus:ring-slate-900 outline-none transition-colors text-slate-900"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              data-testid="btn-submit"
              className="w-full bg-slate-900 text-white px-6 py-3 rounded-sm font-medium hover:bg-slate-800 transition-colors active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Processando...' : isLogin ? 'Entrar' : 'Criar Conta'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={() => setIsLogin(!isLogin)}
              data-testid="btn-toggle-mode"
              className="text-sm text-slate-600 hover:text-slate-900 transition-colors"
            >
              {isLogin ? 'Não tem uma conta? Criar conta' : 'Já tem uma conta? Entrar'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
