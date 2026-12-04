'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Instagram,
  KeyRound,
  Layers,
  PauseCircle,
  PlayCircle,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  Smartphone,
  Trash2,
  Users,
  Webhook,
} from 'lucide-react';
import type { HubProjectItem } from './HubProjectsPanel';

export interface StackTenantItem {
  id: string;
  stackProjectId: string;
  slug: string;
  name: string;
  externalId?: string;
  phoneNumberId?: string;
  igUserId?: string;
  fiscalEmitterId?: string;
  status: 'active' | 'paused';
  connectJwt: string;
  createdAt: string;
}

interface StacksWorkspacePanelProps {
  stackProject: HubProjectItem;
  allowedModules: Array<'whatsapp' | 'instagram' | 'fiscal'>;
  onBack: () => void;
  onOpenFiscal?: (projectId: string) => void;
}

export default function StacksWorkspacePanel({
  stackProject,
  allowedModules,
  onBack,
  onOpenFiscal,
}: StacksWorkspacePanelProps) {
  const [users, setUsers] = useState<StackTenantItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  // Adicionar novo usuário na Stack
  const [userName, setUserName] = useState('');
  const [userExternalId, setUserExternalId] = useState('');
  const [creatingUser, setCreatingUser] = useState(false);

  const stackModules =
    stackProject.modules && stackProject.modules.length > 0
      ? stackProject.modules.filter((m) => allowedModules.includes(m))
      : allowedModules;

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const resp = await fetch(
        `/api/stacks/tenants?projectId=${encodeURIComponent(stackProject.id)}`,
        { cache: 'no-store' }
      );
      const data = await resp.json();
      setUsers(Array.isArray(data.tenants) ? data.tenants : []);
    } catch {
      setError('Não foi possível carregar os usuários desta Stack.');
    } finally {
      setLoading(false);
    }
  }, [stackProject.id]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const activeUsersCount = users.filter((u) => u.status === 'active').length;
  const unitPrice = stackModules.includes('fiscal') ? 4 : 6;
  const estimatedDemand = activeUsersCount * unitPrice;

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName.trim()) return;
    setCreatingUser(true);
    setError('');
    setNotice('');
    try {
      const resp = await fetch(
        `/api/stacks/tenants?projectId=${encodeURIComponent(stackProject.id)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: userName.trim(),
            externalId: userExternalId.trim() || undefined,
          }),
        }
      );
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        setError(data.error || 'Erro ao adicionar usuário na Stack.');
        return;
      }
      setUserName('');
      setUserExternalId('');
      setNotice(`Usuário "${data.tenant.name}" criado com link /conectar isolado.`);
      await loadUsers();
    } catch {
      setError('Falha ao adicionar usuário.');
    } finally {
      setCreatingUser(false);
    }
  };

  const handleToggleStatus = async (user: StackTenantItem) => {
    const nextStatus = user.status === 'active' ? 'paused' : 'active';
    await fetch(
      `/api/stacks/tenants/${encodeURIComponent(user.id)}?projectId=${encodeURIComponent(stackProject.id)}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      }
    );
    await loadUsers();
  };

  const handleDeleteUser = async (user: StackTenantItem) => {
    if (!confirm(`Remover o usuário "${user.name}" desta Stack?`)) return;
    await fetch(
      `/api/stacks/tenants/${encodeURIComponent(user.id)}?projectId=${encodeURIComponent(stackProject.id)}`,
      { method: 'DELETE' }
    );
    await loadUsers();
  };

  const copyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const siteOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://automatas.tech';

  const filteredUsers = users.filter(
    (u) =>
      !search.trim() ||
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.slug.toLowerCase().includes(search.toLowerCase()) ||
      (u.externalId || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Barra superior da Stack (sem opção de criar nova Stack) */}
      <div className="bg-zinc-950 border border-violet-500/40 rounded-3xl p-5 space-y-4 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Voltar para Projetos</span>
            </button>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-violet-500/20 text-violet-200 border border-violet-500/40">
                <Layers className="w-3.5 h-3.5" /> Stack Multi-Clientes
              </span>
              <h2 className="text-xl font-bold text-white">{stackProject.name}</h2>
              <code className="text-xs px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400">
                {stackProject.slug}
              </code>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {stackModules.includes('fiscal') && onOpenFiscal && (
              <button
                type="button"
                onClick={() => onOpenFiscal(stackProject.id)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border border-amber-500/35 flex items-center gap-1.5 cursor-pointer"
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>API Fiscal da Stack</span>
              </button>
            )}
            <button
              type="button"
              onClick={loadUsers}
              className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 cursor-pointer"
              title="Atualizar usuários"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Metadados Master da Stack + Consumo Sob Demanda */}
        <div className="grid md:grid-cols-3 gap-3 pt-2 border-t border-zinc-800/80">
          <div className="md:col-span-2 flex flex-wrap items-center gap-4 text-xs text-zinc-400">
            <span className="flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-violet-400" />
              API Key Master:{' '}
              <code className="text-zinc-200 font-mono">{stackProject.apiKeyPrefix}</code>
            </span>
            <span className="flex items-center gap-1.5">
              <Webhook className="w-3.5 h-3.5 text-sky-400" />
              Webhook Único:{' '}
              <code className="text-zinc-200 font-mono">
                {stackProject.webhookUrl || 'Não configurado'}
              </code>
            </span>
            <div className="flex items-center gap-1.5">
              {stackModules.includes('whatsapp') && (
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  WhatsApp
                </span>
              )}
              {stackModules.includes('instagram') && (
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-pink-500/15 text-pink-300 border border-pink-500/30">
                  Instagram
                </span>
              )}
              {stackModules.includes('fiscal') && (
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  API Fiscal
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between md:justify-end gap-3 text-xs">
            <div className="flex items-center gap-1.5 text-zinc-300">
              <Users className="w-4 h-4 text-violet-400" />
              <strong>{activeUsersCount}</strong> usuário(s) ativo(s)
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-semibold">
              ~R$ {estimatedDemand}/mês
            </span>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-red-950/40 border border-red-500/40 text-xs text-red-200">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-3.5 rounded-2xl bg-emerald-950/40 border border-emerald-500/40 text-xs text-emerald-200">
          {notice}
        </div>
      )}

      {/* Formulário: Adicionar Usuário à Stack */}
      <form
        onSubmit={handleCreateUser}
        className="p-5 rounded-3xl border border-slate-800 bg-slate-900/60 space-y-3"
      >
        <div className="text-xs font-bold text-slate-200 flex items-center gap-2">
          <Plus className="w-4 h-4 text-violet-400" />
          <span>Adicionar Novo Usuário na Stack ({stackProject.name})</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            value={userName}
            onChange={(e) => setUserName(e.target.value)}
            placeholder="Nome do usuário / unidade (ex.: Barbearia do Silva)"
            required
            className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-violet-500"
          />
          <input
            value={userExternalId}
            onChange={(e) => setUserExternalId(e.target.value)}
            placeholder="ID externo no seu sistema (opcional, ex.: user_042)"
            className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-violet-500"
          />
          <button
            type="submit"
            disabled={creatingUser}
            className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{creatingUser ? 'Criando Usuário...' : 'Adicionar Usuário'}</span>
          </button>
        </div>
      </form>

      {/* Busca + Lista de Usuários (visual espelhando a tela de Projetos) */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-violet-400" />
            <span>Usuários da Stack ({users.length})</span>
          </h3>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar usuário..."
              className="pl-8 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:border-violet-500 outline-none"
            />
          </div>
        </div>

        {filteredUsers.length === 0 ? (
          <div className="p-8 rounded-3xl border border-dashed border-slate-800 text-center text-xs text-slate-500">
            Nenhum usuário cadastrado nesta Stack ainda. Adicione o primeiro usuário acima (ex.:{' '}
            <em>Barbearia do Silva</em>) para gerenciar conexões e credenciais isoladas.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {filteredUsers.map((user) => {
              const connectUrl = `${siteOrigin}/conectar?token=${encodeURIComponent(user.connectJwt)}`;
              return (
                <div
                  key={user.id}
                  className="p-5 rounded-3xl border border-slate-800 bg-slate-900/70 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-sm font-bold text-white">{user.name}</h4>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                          {user.slug}
                        </span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded font-semibold ${
                            user.status === 'active'
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                              : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                          }`}
                        >
                          {user.status === 'active' ? 'Ativo' : 'Pausado'}
                        </span>
                        {user.externalId && (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-400">
                            ID: {user.externalId}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1.5 flex flex-wrap items-center gap-3">
                        <span>
                          Header Webhook:{' '}
                          <code className="text-violet-300 font-mono">
                            X-Automatas-Tenant-Id: {user.slug}
                          </code>
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {stackModules.includes('whatsapp') && (
                        <a
                          href={`${connectUrl}&channel=whatsapp`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-[11px] font-semibold text-emerald-300 flex items-center gap-1"
                        >
                          <Smartphone className="w-3.5 h-3.5" /> Conectar WA
                          <ExternalLink className="w-3 h-3 opacity-70" />
                        </a>
                      )}
                      {stackModules.includes('instagram') && (
                        <a
                          href={`${connectUrl}&channel=instagram`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 rounded-xl bg-pink-500/15 hover:bg-pink-500/25 border border-pink-500/30 text-[11px] font-semibold text-pink-300 flex items-center gap-1"
                        >
                          <Instagram className="w-3.5 h-3.5" /> Conectar IG
                          <ExternalLink className="w-3 h-3 opacity-70" />
                        </a>
                      )}
                      {stackModules.includes('fiscal') && onOpenFiscal && (
                        <button
                          type="button"
                          onClick={() => onOpenFiscal(stackProject.id)}
                          className="px-2.5 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-[11px] font-semibold text-amber-300 flex items-center gap-1 cursor-pointer"
                        >
                          <Receipt className="w-3.5 h-3.5" /> Fiscal
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Barra inferior do Card do Usuário (cópia do estilo Projeto) */}
                  <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => copyText(user.id, connectUrl)}
                      className="px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-200 flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedId === user.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" /> Link /conectar copiado!
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-slate-400" /> Copiar Link /conectar (JWT isolado)
                        </>
                      )}
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(user)}
                        className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1.5 cursor-pointer"
                      >
                        {user.status === 'active' ? (
                          <>
                            <PauseCircle className="w-3.5 h-3.5 text-amber-400" /> Pausar
                          </>
                        ) : (
                          <>
                            <PlayCircle className="w-3.5 h-3.5 text-emerald-400" /> Reativar
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteUser(user)}
                        className="p-2 rounded-xl bg-slate-800 hover:bg-red-500/20 text-slate-400 hover:text-red-300 cursor-pointer"
                        title="Remover usuário"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
