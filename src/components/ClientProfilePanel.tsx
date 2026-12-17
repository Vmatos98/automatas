'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Eye,
  EyeOff,
  ExternalLink,
  Instagram,
  KeyRound,
  Layers,
  Lock,
  Mail,
  MessageSquare,
  Phone,
  Receipt,
  Save,
  Settings,
  ShieldCheck,
  Sliders,
  User,
  Users,
  Webhook,
} from 'lucide-react';
import type { BillingType, PublicSaasAccount } from './FinancialDashboardPanel';

interface ClientProfilePanelProps {
  mode: 'admin' | 'agency' | 'client';
  accountJwt?: string;
  projectJwt?: string;
  previewAsClient?: boolean;
  allowedModules?: Array<'whatsapp' | 'instagram' | 'fiscal'>;
  supportsStacks?: boolean;
  privacyMode?: boolean;
  onTogglePrivacyMode?: () => void;
  isAuditorMode?: boolean;
  onToggleAuditorMode?: () => void;
  onOpenMetaSettings?: () => void;
  onOpenUsers?: () => void;
  onSimulateClientView?: () => void;
  onAccountUpdated?: (acc: PublicSaasAccount) => void;
  onGoToFinance?: () => void;
}

export default function ClientProfilePanel({
  mode,
  accountJwt,
  projectJwt,
  previewAsClient = false,
  allowedModules = ['whatsapp', 'instagram', 'fiscal'],
  supportsStacks = false,
  privacyMode = false,
  onTogglePrivacyMode,
  isAuditorMode = false,
  onToggleAuditorMode,
  onOpenMetaSettings,
  onOpenUsers,
  onSimulateClientView,
  onAccountUpdated,
  onGoToFinance,
}: ClientProfilePanelProps) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Agency profile fields
  const [account, setAccount] = useState<PublicSaasAccount | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [cpfCnpj, setCpfCnpj] = useState('');
  const [phone, setPhone] = useState('');
  const [billingType, setBillingType] = useState<BillingType>('PIX');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // Project JWT profile fields
  const [projectSlug, setProjectSlug] = useState('');
  const [projectDesc, setProjectDesc] = useState('');
  const [projectWebhookWa, setProjectWebhookWa] = useState('');
  const [projectWebhookIg, setProjectWebhookIg] = useState('');
  const [projectApiKeyPrefix, setProjectApiKeyPrefix] = useState('');
  const [projectWebhookSecret, setProjectWebhookSecret] = useState('');

  const copyValue = (key: string, value: string) => {
    if (!value) return;
    navigator.clipboard.writeText(value);
    setCopiedField(key);
    setTimeout(() => setCopiedField(null), 1800);
  };

  const loadProfile = useCallback(async () => {
    if (mode === 'admin') return;
    setLoading(true);
    setError('');
    try {
      if (mode === 'agency') {
        if (previewAsClient && !accountJwt) {
          setName('Empresa Exemplo Ltda');
          setEmail('contato@empresaexemplo.com.br');
          setCpfCnpj('12.345.678/0001-99');
          setPhone('(11) 99999-8888');
          setBillingType('PIX');
          return;
        }
        if (!accountJwt) return;
        const resp = await fetch('/api/billing?scope=me', {
          headers: { 'x-account-jwt': accountJwt },
          cache: 'no-store',
        });
        const data = await resp.json();
        if (!resp.ok || !data.success || !data.account) {
          setError(data.error || 'Erro ao carregar dados da conta.');
          return;
        }
        const acc = data.account as PublicSaasAccount;
        setAccount(acc);
        setName(acc.name || '');
        setEmail(acc.email || '');
        setCpfCnpj(acc.cpfCnpj || '');
        setPhone(acc.phone || '');
        setBillingType(acc.billingType || 'PIX');
        onAccountUpdated?.(acc);
      } else {
        if (!projectJwt) return;
        const resp = await fetch('/api/hub/dashboard', {
          headers: { 'x-project-jwt': projectJwt },
          cache: 'no-store',
        });
        const data = await resp.json();
        if (!resp.ok || !data.success || !data.project) {
          setError(data.error || 'Erro ao carregar informações do projeto.');
          return;
        }
        setName(data.project.name || '');
        setProjectSlug(data.project.slug || '');
        setProjectDesc(data.project.description || '');
        setProjectWebhookWa(data.project.webhookUrl || '');
        setProjectWebhookIg(data.project.instagramWebhookUrl || '');
        setProjectApiKeyPrefix(data.project.apiKeyPrefix || '');
        setProjectWebhookSecret(data.project.webhookSecret || '');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Falha de rede ao carregar perfil.');
    } finally {
      setLoading(false);
    }
  }, [mode, accountJwt, projectJwt, previewAsClient, onAccountUpdated]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleSaveAgencyProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (previewAsClient && !accountJwt) {
      setNotice('[Modo Simulação Cliente] Alterações validadas visualmente!');
      return;
    }
    if (!accountJwt) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const resp = await fetch('/api/billing', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-account-jwt': accountJwt,
        },
        body: JSON.stringify({
          scope: 'me',
          name: name.trim(),
          email: email.trim(),
          cpfCnpj: cpfCnpj.trim(),
          phone: phone.trim(),
          billingType,
          currentPassword: currentPassword.trim() || undefined,
          newPassword: newPassword.trim() || undefined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        setError(data.error || 'Erro ao salvar informações da conta.');
        return;
      }
      setNotice('Informações da conta atualizadas com sucesso!');
      setCurrentPassword('');
      setNewPassword('');
      if (data.account) {
        setAccount(data.account);
        onAccountUpdated?.(data.account);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Falha ao salvar perfil.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProjectProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectJwt) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const resp = await fetch('/api/hub/dashboard', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-project-jwt': projectJwt,
        },
        body: JSON.stringify({
          scope: 'profile',
          name: name.trim(),
          description: projectDesc.trim(),
          webhookUrl: projectWebhookWa.trim(),
          instagramWebhookUrl: projectWebhookIg.trim(),
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        setError(data.error || 'Erro ao atualizar dados do projeto.');
        return;
      }
      setNotice('Dados do projeto atualizados com sucesso!');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Falha ao atualizar projeto.');
    } finally {
      setSaving(false);
    }
  };

  // =========================================================================
  // VISÃO EXCLUSIVA DO ADMINISTRADOR
  // =========================================================================
  if (mode === 'admin') {
    return (
      <div className="flex-1 flex flex-col space-y-5 max-w-4xl mx-auto w-full animate-in fade-in duration-300">
        <div className="p-6 rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-950/25 via-zinc-900/80 to-zinc-950 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-300">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-amber-400">
                Painel Administrativo
              </div>
              <h2 className="text-lg font-bold text-white">Configurações do Administrador</h2>
              <p className="text-xs text-zinc-400">
                Controles de infraestrutura Meta, auditoria e simulação da visão de clientes.
              </p>
            </div>
          </div>

          {onSimulateClientView && (
            <button
              type="button"
              onClick={onSimulateClientView}
              className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200 flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
            >
              <User className="w-3.5 h-3.5 text-blue-400" />
              <span>Ver Configurações como Cliente</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Infraestrutura Meta */}
          <div className="p-5 rounded-2xl border border-zinc-800 bg-zinc-900/50 space-y-4 flex flex-col justify-between">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <Settings className="w-4 h-4 text-blue-400" />
                <span>Meta App &amp; Webhooks de Produção</span>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Consulte App ID, Config ID do Embedded Signup, tokens de verificação e URLs exigidas na revisão da Meta.
              </p>
            </div>
            {onOpenMetaSettings && (
              <button
                type="button"
                onClick={onOpenMetaSettings}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer transition"
              >
                Abrir Configurações Meta &amp; Webhooks
              </button>
            )}
          </div>

          {/* Controles de Sessão / Gravação / Auditoria */}
          <div className="p-5 rounded-2xl border border-zinc-800 bg-zinc-900/50 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-white">
              <Sliders className="w-4 h-4 text-emerald-400" />
              <span>Controles de Sessão</span>
            </div>

            {onTogglePrivacyMode && (
              <button
                type="button"
                onClick={onTogglePrivacyMode}
                className="w-full p-3 rounded-xl bg-zinc-950 hover:bg-zinc-800/80 border border-zinc-800 flex items-center justify-between text-xs cursor-pointer transition"
              >
                <span className="flex items-center gap-2 text-zinc-200">
                  {privacyMode ? (
                    <EyeOff className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Eye className="w-4 h-4 text-zinc-400" />
                  )}
                  <span>Ocultar Dados Sensíveis (Gravação)</span>
                </span>
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                    privacyMode
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                      : 'bg-zinc-900 text-zinc-400 border-zinc-700'
                  }`}
                >
                  {privacyMode ? 'ATIVO' : 'OFF'}
                </span>
              </button>
            )}

            {onToggleAuditorMode && (
              <button
                type="button"
                onClick={onToggleAuditorMode}
                className="w-full p-3 rounded-xl bg-zinc-950 hover:bg-zinc-800/80 border border-zinc-800 flex items-center justify-between text-xs cursor-pointer transition"
              >
                <span className="flex items-center gap-2 text-zinc-200">
                  <ShieldCheck className="w-4 h-4 text-amber-400" />
                  <span>Modo Auditoria Meta</span>
                </span>
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                    isAuditorMode
                      ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                      : 'bg-zinc-900 text-zinc-400 border-zinc-700'
                  }`}
                >
                  {isAuditorMode ? 'ATIVO' : 'OFF'}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Atalhos Rápidos Admin */}
        <div className="p-5 rounded-2xl border border-zinc-800 bg-zinc-900/40 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-zinc-400">
            Atalhos administrativos rápidos do Hub:
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onOpenUsers && (
              <button
                type="button"
                onClick={onOpenUsers}
                className="px-3.5 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Users className="w-3.5 h-3.5 text-blue-400" />
                <span>Gerenciar Contas</span>
              </button>
            )}
            {onGoToFinance && (
              <button
                type="button"
                onClick={onGoToFinance}
                className="px-3.5 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CreditCard className="w-3.5 h-3.5 text-emerald-400" />
                <span>Financeiro &amp; Códigos</span>
              </button>
            )}
            <Link
              href="/guia"
              className="px-3.5 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-200 inline-flex items-center gap-1.5"
            >
              <BookOpen className="w-3.5 h-3.5 text-zinc-400" />
              <span>Docs API</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VISÃO DO USUÁRIO (AGÊNCIA / EMPRESA ou CLIENTE VIA PROJECT JWT)
  // =========================================================================
  const effectiveChannels =
    account?.billing?.allowedChannels && account.billing.allowedChannels.length > 0
      ? account.billing.allowedChannels
      : allowedModules;

  return (
    <div className="flex-1 flex flex-col space-y-5 max-w-4xl mx-auto w-full animate-in fade-in duration-300">
      {/* Cabeçalho */}
      <div className="p-5 rounded-2xl border border-zinc-800 bg-zinc-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600/15 border border-blue-500/30 flex items-center justify-center text-blue-400">
            <User className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">
              {mode === 'agency' ? 'Configurações da Minha Conta' : 'Configurações do Meu Projeto'}
            </h2>
            <p className="text-xs text-zinc-400">
              {mode === 'agency'
                ? 'Gerencie seus dados cadastrais, preferências do painel, cobrança e segurança de acesso.'
                : 'Ajuste nome, descrição, chaves e URLs de webhook do seu projeto.'}
            </p>
          </div>
        </div>

        {onGoToFinance && (
          <button
            type="button"
            onClick={onGoToFinance}
            className="px-3.5 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/35 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>Plano &amp; Faturas</span>
          </button>
        )}
      </div>

      {/* Preferências Úteis do Usuário + Módulos Ativos */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Resumo dos módulos liberados */}
        <div className="p-5 rounded-2xl border border-zinc-800 bg-zinc-900/40 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Recursos liberados no seu plano</span>
            </span>
            {account && (
              <span className="text-[11px] font-mono text-zinc-400">
                {account.billing.plan.name}
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {effectiveChannels.includes('whatsapp') && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-emerald-300 font-medium">
                <MessageSquare className="w-3 h-3" /> WhatsApp Cloud
              </span>
            )}
            {effectiveChannels.includes('instagram') && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-fuchsia-500/10 border border-fuchsia-500/30 text-[11px] text-fuchsia-300 font-medium">
                <Instagram className="w-3 h-3" /> Instagram API
              </span>
            )}
            {effectiveChannels.includes('fiscal') && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-300 font-medium">
                <Receipt className="w-3 h-3" /> API Fiscal
              </span>
            )}
            {(supportsStacks || account?.billing?.plan?.supportsStacks) && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-violet-500/15 border border-violet-500/35 text-[11px] text-violet-200 font-medium">
                <Layers className="w-3 h-3" /> Stacks Multi-Tenant
              </span>
            )}
          </div>

          {account && (
            <div className="text-[11px] text-zinc-400 pt-1">
              Ciclo:{' '}
              <strong className="text-zinc-200">
                {account.billingCycle === 'YEARLY' ? 'Anual (-20%)' : 'Mensal'}
              </strong>{' '}
              • Projetos:{' '}
              <strong className="text-zinc-200">
                {account.billing.currentProjects}/
                {account.isExempt ? '∞' : account.billing.includedProjects}
              </strong>
            </div>
          )}
        </div>

        {/* Preferências do Painel & Atalhos */}
        <div className="p-5 rounded-2xl border border-zinc-800 bg-zinc-900/40 space-y-3">
          <div className="text-xs font-bold text-white flex items-center gap-1.5">
            <Sliders className="w-4 h-4 text-blue-400" />
            <span>Preferências &amp; Documentação</span>
          </div>

          {onTogglePrivacyMode && (
            <button
              type="button"
              onClick={onTogglePrivacyMode}
              className="w-full p-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800/80 border border-zinc-800 flex items-center justify-between text-xs cursor-pointer transition"
            >
              <span className="flex items-center gap-2 text-zinc-300">
                {privacyMode ? (
                  <EyeOff className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Eye className="w-3.5 h-3.5 text-zinc-400" />
                )}
                <span>Ocultar dados sensíveis na tela</span>
              </span>
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                  privacyMode
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                    : 'bg-zinc-900 text-zinc-400 border-zinc-700'
                }`}
              >
                {privacyMode ? 'ON' : 'OFF'}
              </span>
            </button>
          )}

          <div className="flex flex-wrap gap-2 pt-0.5 text-[11px]">
            <Link
              href="/guia"
              className="px-3 py-1.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white inline-flex items-center gap-1.5 transition"
            >
              <BookOpen className="w-3 h-3 text-blue-400" />
              <span>Docs API</span>
            </Link>
            <Link
              href="/precos"
              className="px-3 py-1.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white inline-flex items-center gap-1.5 transition"
            >
              <ExternalLink className="w-3 h-3 text-emerald-400" />
              <span>Ver Planos &amp; Combos</span>
            </Link>
            <Link
              href="/privacidade"
              className="px-3 py-1.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-white transition"
            >
              Privacidade
            </Link>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-red-950/40 border border-red-500/40 text-xs text-red-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="p-3.5 rounded-2xl bg-emerald-950/40 border border-emerald-500/40 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {loading ? (
        <div className="p-10 text-center text-xs text-zinc-400">Carregando informações...</div>
      ) : mode === 'agency' ? (
        <form
          onSubmit={handleSaveAgencyProfile}
          className="p-6 rounded-2xl border border-zinc-800 bg-zinc-900/50 space-y-5"
        >
          <div className="text-xs font-bold text-white">Dados Cadastrais &amp; Cobrança</div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Nome / Razão Social
              </label>
              <div className="relative">
                <User className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-9 pr-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                E-mail de Acesso
              </label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-2.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-9 pr-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                CPF ou CNPJ (Cobrança Asaas)
              </label>
              <input
                type="text"
                value={cpfCnpj}
                onChange={(e) => setCpfCnpj(e.target.value)}
                placeholder="Somente números"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-xs text-zinc-100 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                WhatsApp / Telefone
              </label>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(11) 99999-9999"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-9 pr-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Forma de Pagamento Preferida (Asaas)
              </label>
              <select
                value={billingType}
                onChange={(e) => setBillingType(e.target.value as BillingType)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-xs text-zinc-100 focus:outline-none focus:border-blue-500"
              >
                <option value="PIX">Pix</option>
                <option value="BOLETO">Boleto Bancário</option>
                <option value="CREDIT_CARD">Cartão de Crédito Recorrente</option>
              </select>
            </div>
          </div>

          {/* Alteração Opcional de Senha */}
          <div className="pt-4 border-t border-zinc-800 space-y-3">
            <div className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-amber-400" />
              <span>Alterar Senha (opcional)</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Senha atual"
                className="bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-xs text-zinc-100 focus:outline-none focus:border-blue-500"
              />
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Nova senha (mín. 4 caracteres)"
                className="bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-xs text-zinc-100 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Salvando...' : 'Salvar Alterações'}</span>
            </button>
          </div>
        </form>
      ) : (
        <form
          onSubmit={handleSaveProjectProfile}
          className="p-6 rounded-2xl border border-zinc-800 bg-zinc-900/50 space-y-4"
        >
          <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800 flex flex-wrap items-center gap-4 text-[11px] text-zinc-400">
            <span>
              Slug: <code className="text-zinc-200 font-mono">{projectSlug}</code>
            </span>
            <button
              type="button"
              onClick={() => copyValue('apikey', projectApiKeyPrefix)}
              className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
              title="Copiar prefixo da API Key"
            >
              <span>
                API Key: <code className="text-emerald-300 font-mono">{projectApiKeyPrefix}</code>
              </span>
              {copiedField === 'apikey' ? (
                <Check className="w-3 h-3 text-emerald-400" />
              ) : (
                <Copy className="w-3 h-3 text-zinc-500" />
              )}
            </button>
            <button
              type="button"
              onClick={() => copyValue('secret', projectWebhookSecret)}
              className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
              title="Copiar Webhook Secret"
            >
              <KeyRound className="w-3 h-3 text-amber-400" />
              <span>
                Secret:{' '}
                <code className="text-amber-300 font-mono">
                  {privacyMode ? '••••••••••••' : projectWebhookSecret}
                </code>
              </span>
              {copiedField === 'secret' ? (
                <Check className="w-3 h-3 text-emerald-400" />
              ) : (
                <Copy className="w-3 h-3 text-zinc-500" />
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Nome do Projeto
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-xs text-zinc-100 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                Descrição
              </label>
              <input
                type="text"
                value={projectDesc}
                onChange={(e) => setProjectDesc(e.target.value)}
                placeholder="Ex: Automação de ofertas e atendimento"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-xs text-zinc-100 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5 flex items-center gap-1.5">
                <Webhook className="w-3.5 h-3.5 text-emerald-400" />
                <span>Webhook WhatsApp</span>
              </label>
              <input
                type="url"
                value={projectWebhookWa}
                onChange={(e) => setProjectWebhookWa(e.target.value)}
                placeholder="https://seu-app.com/webhook/whatsapp"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5 flex items-center gap-1.5">
                <Webhook className="w-3.5 h-3.5 text-fuchsia-400" />
                <span>Webhook Instagram</span>
              </label>
              <input
                type="url"
                value={projectWebhookIg}
                onChange={(e) => setProjectWebhookIg(e.target.value)}
                placeholder="https://seu-app.com/webhook/instagram"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-xs text-zinc-100 focus:outline-none focus:border-fuchsia-500"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Salvando...' : 'Salvar Informações'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
