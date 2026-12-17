'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  Crown,
  ExternalLink,
  Instagram,
  KeyRound,
  Layers,
  Lock,
  Plus,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Trash2,
  Webhook,
  X,
} from 'lucide-react';
import type { PublicWhatsAppAccount } from '@/app/api/meta/auth/route';
import type { PublicInstagramAccount } from './InstagramWorkspacePanel';
import type { PublicSaasAccount } from './FinancialDashboardPanel';

export interface HubProjectItem {
  id: string;
  slug: string;
  name: string;
  description?: string;
  projectType?: 'project' | 'stack';
  modules?: Array<'whatsapp' | 'instagram' | 'fiscal'>;
  fiscalProvisioned?: boolean;
  fiscalApiKeyPrefix?: string;
  apiKeyPrefix: string;
  loginJwt: string;
  loginJwtVersion: number;
  ownerAccountId?: string;
  webhookUrl?: string;
  instagramWebhookUrl?: string;
  webhookSecret: string;
  allowedOrigins: string[];
  defaultPhoneNumberId?: string;
  defaultIgUserId?: string;
  status: 'active' | 'paused';
  accounts: PublicWhatsAppAccount[];
  instagramAccounts: PublicInstagramAccount[];
  createdAt: string;
  updatedAt: string;
}

interface HubProjectsPanelProps {
  mode?: 'admin' | 'agency' | 'client';
  projectJwt?: string;
  accountJwt?: string;
  allowedModules?: Array<'whatsapp' | 'instagram' | 'fiscal'>;
  supportsStacks?: boolean;
  singleProjectId?: string;
  planLimitOverride?: { planName: string; includedProjects: number; extraLabel: string };
  onProjectsLoaded?: (count: number) => void;
  onAccountUpdated?: (acc: PublicSaasAccount) => void;
  onSelectProject?: (project: HubProjectItem) => void;
  onOpenFiscal?: (projectId: string) => void;
  onUpgradeRequest?: (reason: string) => void;
  onProjectsChanged?: () => void;
}

export default function HubProjectsPanel({
  mode = 'admin',
  projectJwt,
  accountJwt,
  allowedModules,
  supportsStacks = false,
  singleProjectId,
  planLimitOverride,
  onProjectsLoaded,
  onAccountUpdated,
  onSelectProject,
  onOpenFiscal,
  onUpgradeRequest,
  onProjectsChanged,
}: HubProjectsPanelProps) {
  const [projects, setProjects] = useState<HubProjectItem[]>([]);
  const [accounts, setAccounts] = useState<PublicWhatsAppAccount[]>([]);
  const [instagramAccounts, setInstagramAccounts] = useState<PublicInstagramAccount[]>([]);
  const [agencyAccount, setAgencyAccount] = useState<PublicSaasAccount | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [createdSecret, setCreatedSecret] = useState<{
    projectName: string;
    apiKey?: string;
    loginJwt: string;
    webhookSecret: string;
  } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [instagramWebhookUrl, setInstagramWebhookUrl] = useState('');
  const [creating, setCreating] = useState(false);

  const [editingWebhooks, setEditingWebhooks] = useState<
    Record<string, { whatsapp: string; instagram: string }>
  >({});

  const canManageProjects = mode === 'admin' || mode === 'agency';
  const effectiveModules: Array<'whatsapp' | 'instagram' | 'fiscal'> =
    allowedModules && allowedModules.length > 0
      ? allowedModules
      : mode === 'agency' && agencyAccount
        ? agencyAccount.billing.allowedChannels
        : ['whatsapp', 'instagram', 'fiscal'];
  const allowedChannels = effectiveModules.filter(
    (m): m is 'whatsapp' | 'instagram' => m === 'whatsapp' || m === 'instagram'
  );
  const [selectedModules, setSelectedModules] = useState<Array<'whatsapp' | 'instagram' | 'fiscal'>>(effectiveModules);
  const [newProjectType, setNewProjectType] = useState<'project' | 'stack'>('project');
  const [listFilter, setListFilter] = useState<'all' | 'projects' | 'stacks'>('all');
  const [upgradePrompt, setUpgradePrompt] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});

  const toggleCardExpand = (id: string) => {
    setExpandedCards((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  useEffect(() => {
    onProjectsLoaded?.(projects.length);
  }, [projects.length, onProjectsLoaded]);

  useEffect(() => {
    setSelectedModules(effectiveModules);
    if (!supportsStacks) setNewProjectType('project');
  }, [effectiveModules.join(','), supportsStacks]);

  const toggleProjectModule = (mod: 'whatsapp' | 'instagram' | 'fiscal') => {
    if (!effectiveModules.includes(mod)) {
      const label =
        mod === 'fiscal' ? 'API Fiscal (NF-e / NFC-e / NFS-e)' : mod === 'whatsapp' ? 'WhatsApp' : 'Instagram';
      setUpgradePrompt(
        `O módulo "${label}" não está incluso no seu plano atual. Faça upgrade para o Combo Hub ou Stack Full para liberar.`
      );
      return;
    }
    setUpgradePrompt(null);
    setSelectedModules((prev) =>
      prev.includes(mod) ? (prev.length > 1 ? prev.filter((m) => m !== mod) : prev) : [...prev, mod]
    );
  };

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (mode === 'client') {
        if (!projectJwt) return;
        const resp = await fetch('/api/hub/dashboard', {
          headers: { 'x-project-jwt': projectJwt },
          cache: 'no-store',
        });
        const data = await resp.json();
        if (!resp.ok || !data.success || !data.project) {
          setError(data.error || 'Falha ao carregar dados do projeto');
          return;
        }
        const single: HubProjectItem = {
          ...data.project,
          allowedOrigins: [],
          accounts: data.whatsapp?.accounts || [],
          instagramAccounts: data.instagram?.accounts || [],
          createdAt: '',
          updatedAt: '',
        };
        setProjects([single]);
        setAccounts(single.accounts);
        setInstagramAccounts(single.instagramAccounts);
        setEditingWebhooks({
          [single.id]: {
            whatsapp: single.webhookUrl || '',
            instagram: single.instagramWebhookUrl || '',
          },
        });
        return;
      }

      if (mode === 'agency') {
        if (!accountJwt) return;
        const resp = await fetch('/api/billing/projects', {
          headers: { 'x-account-jwt': accountJwt },
          cache: 'no-store',
        });
        const data = await resp.json();
        if (!resp.ok || !data.success) {
          setError(data.error || 'Falha ao carregar seus projetos');
          return;
        }
        const list = Array.isArray(data.projects) ? (data.projects as HubProjectItem[]) : [];
        setProjects(list);
        if (data.account) {
          setAgencyAccount(data.account);
          onAccountUpdated?.(data.account);
        }
        const whMap: Record<string, { whatsapp: string; instagram: string }> = {};
        list.forEach((p) => {
          whMap[p.id] = {
            whatsapp: p.webhookUrl || '',
            instagram: p.instagramWebhookUrl || '',
          };
        });
        setEditingWebhooks(whMap);
        return;
      }

      const resp = await fetch('/api/projects', { cache: 'no-store' });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        setError(data.error || 'Falha ao carregar projetos');
        return;
      }
      const list = Array.isArray(data.projects) ? (data.projects as HubProjectItem[]) : [];
      setProjects(list);
      setAccounts(Array.isArray(data.accounts) ? data.accounts : []);
      setInstagramAccounts(Array.isArray(data.instagramAccounts) ? data.instagramAccounts : []);
      const whMap: Record<string, { whatsapp: string; instagram: string }> = {};
      list.forEach((p) => {
        whMap[p.id] = {
          whatsapp: p.webhookUrl || '',
          instagram: p.instagramWebhookUrl || '',
        };
      });
      setEditingWebhooks(whMap);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao listar projetos');
    } finally {
      setLoading(false);
    }
  }, [mode, projectJwt, accountJwt, onAccountUpdated]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const copyText = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {}
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    // Aviso transparente para agência se ultrapassar o limite incluso
    if (
      mode === 'agency' &&
      agencyAccount &&
      !agencyAccount.isExempt &&
      agencyAccount.billing.currentProjects >= agencyAccount.billing.includedProjects
    ) {
      const unitLabel =
        agencyAccount.billingCycle === 'YEARLY' ? 'R$ 8,00/mês (R$ 96/ano)' : 'R$ 10,00/mês';
      if (
        !confirm(
          `Você já atingiu o limite de ${agencyAccount.billing.includedProjects} projetos inclusos no plano ${agencyAccount.billing.plan.name}.\n\nCriar este projeto adicionará +${unitLabel} na sua assinatura Asaas. Deseja continuar?`
        )
      ) {
        return;
      }
    }

    setCreating(true);
    setError('');
    setNotice('');
    try {
      const resp =
        mode === 'agency'
          ? await fetch('/api/billing/projects', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-account-jwt': accountJwt || '',
              },
              body: JSON.stringify({
                action: 'create',
                name: name.trim(),
                slug: slug.trim() || undefined,
                webhookUrl: webhookUrl.trim() || undefined,
                instagramWebhookUrl: instagramWebhookUrl.trim() || undefined,
              }),
            })
          : await fetch('/api/projects', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                name: name.trim(),
                slug: slug.trim() || undefined,
                webhookUrl: selectedModules.includes('whatsapp') ? webhookUrl.trim() || undefined : undefined,
                instagramWebhookUrl: selectedModules.includes('instagram')
                  ? instagramWebhookUrl.trim() || undefined
                  : undefined,
                projectType: newProjectType,
                modules: selectedModules,
                enableFiscal: selectedModules.includes('fiscal'),
              }),
            });

      const data = await resp.json();
      if (!resp.ok || !data.success) {
        setError(data.error || 'Erro ao criar projeto');
        return;
      }
      setCreatedSecret({
        projectName: data.project.name,
        apiKey: data.apiKey,
        loginJwt: data.loginJwt || data.project.loginJwt,
        webhookSecret: data.project.webhookSecret,
      });
      setShowCreateModal(false);
      onProjectsChanged?.();
      if (data.overageApplied) {
        setNotice(
          'Projeto criado! Como ultrapassou a franquia inclusa, o valor adicional de projeto extra foi atualizado no Financeiro / Asaas.'
        );
      }
      setName('');
      setSlug('');
      setWebhookUrl('');
      setInstagramWebhookUrl('');
      await loadProjects();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao criar projeto');
    } finally {
      setCreating(false);
    }
  };

  const handleSaveWebhooks = async (projectId: string) => {
    setError('');
    setNotice('');
    const current = editingWebhooks[projectId] || { whatsapp: '', instagram: '' };
    const resp =
      mode === 'client'
        ? await fetch('/api/hub/dashboard', {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              'x-project-jwt': projectJwt || '',
            },
            body: JSON.stringify({
              webhookUrl: current.whatsapp,
              instagramWebhookUrl: current.instagram,
            }),
          })
        : mode === 'agency'
          ? await fetch('/api/billing/projects', {
              method: 'PATCH',
              headers: {
                'Content-Type': 'application/json',
                'x-account-jwt': accountJwt || '',
              },
              body: JSON.stringify({
                projectId,
                webhookUrl: current.whatsapp,
                instagramWebhookUrl: current.instagram,
              }),
            })
          : await fetch(`/api/projects/${encodeURIComponent(projectId)}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                webhookUrl: current.whatsapp,
                instagramWebhookUrl: current.instagram,
              }),
            });
    const data = await resp.json();
    if (!resp.ok || !data.success) {
      setError(data.error || 'Erro ao salvar webhooks');
      return;
    }
    setNotice('Webhooks salvos com sucesso!');
    await loadProjects();
  };

  const handleRotateKey = async (project: HubProjectItem) => {
    if (!confirm(`Gerar nova API Key secreta para "${project.name}"? A chave anterior deixará de funcionar.`)) {
      return;
    }
    const resp =
      mode === 'agency'
        ? await fetch('/api/billing/projects', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-account-jwt': accountJwt || '',
            },
            body: JSON.stringify({ action: 'rotate-key', projectId: project.id }),
          })
        : await fetch(`/api/projects/${encodeURIComponent(project.id)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'rotate-key' }),
          });
    const data = await resp.json();
    if (!resp.ok || !data.success) {
      setError(data.error || 'Erro ao rotacionar API Key');
      return;
    }
    setCreatedSecret({
      projectName: project.name,
      apiKey: data.apiKey,
      loginJwt: project.loginJwt,
      webhookSecret: project.webhookSecret,
    });
    await loadProjects();
  };

  const handleRotateJwt = async (project: HubProjectItem) => {
    if (
      !confirm(
        `Revogar e gerar novo JWT de Login/Popup para "${project.name}"? Links com o JWT antigo pararão de funcionar.`
      )
    ) {
      return;
    }
    const resp =
      mode === 'agency'
        ? await fetch('/api/billing/projects', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-account-jwt': accountJwt || '',
            },
            body: JSON.stringify({ action: 'rotate-jwt', projectId: project.id }),
          })
        : await fetch(`/api/projects/${encodeURIComponent(project.id)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'rotate-jwt' }),
          });
    const data = await resp.json();
    if (!resp.ok || !data.success) {
      setError(data.error || 'Erro ao rotacionar JWT');
      return;
    }
    setNotice(`Novo JWT v${data.project?.loginJwtVersion || ''} gerado para ${project.name}!`);
    await loadProjects();
  };

  const handleAssignPhone = async (projectId: string, phoneNumberId: string, unassign = false) => {
    if (!phoneNumberId) return;
    const resp = await fetch(`/api/projects/${encodeURIComponent(projectId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'assign-phone', phoneNumberId, unassign }),
    });
    const data = await resp.json();
    if (!resp.ok || !data.success) {
      setError(data.error || 'Erro ao vincular número WhatsApp');
      return;
    }
    await loadProjects();
  };

  const handleAssignInstagram = async (projectId: string, igUserId: string, unassign = false) => {
    if (!igUserId) return;
    const resp = await fetch(`/api/projects/${encodeURIComponent(projectId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'assign-instagram', igUserId, unassign }),
    });
    const data = await resp.json();
    if (!resp.ok || !data.success) {
      setError(data.error || 'Erro ao vincular conta Instagram');
      return;
    }
    await loadProjects();
  };

  const handleDelete = async (project: HubProjectItem) => {
    if (!confirm(`Remover o projeto "${project.name}"?`)) return;
    const resp =
      mode === 'agency'
        ? await fetch(`/api/billing/projects?projectId=${encodeURIComponent(project.id)}`, {
            method: 'DELETE',
            headers: { 'x-account-jwt': accountJwt || '' },
          })
        : await fetch(`/api/projects/${encodeURIComponent(project.id)}`, {
            method: 'DELETE',
          });
    if (resp.ok) {
      setNotice(`Projeto "${project.name}" removido com sucesso.`);
      await loadProjects();
    }
  };

  const siteOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://automatas.tech';

  const openRemotePopupTest = (jwt: string, channel: 'whatsapp' | 'instagram' | 'both') => {
    const popupUrl = `${siteOrigin}/conectar?token=${encodeURIComponent(jwt)}&channel=${channel}&returnOrigin=${encodeURIComponent(siteOrigin)}`;
    const popup = window.open(
      popupUrl,
      'AutomatasRemoteConnect',
      'width=520,height=740,menubar=no,toolbar=no,location=yes,status=no'
    );
    if (!popup) {
      setError('O navegador bloqueou o popup. Permita popups para testar a mini-tela remota.');
      return;
    }
    const handler = (ev: MessageEvent) => {
      if (ev.origin === siteOrigin && ev.data?.type === 'AUTOMATAS_HUB_CONNECTED') {
        setNotice(
          `✅ Retorno postMessage recebido do Popup Remoto! Canal "${ev.data.channel || channel}" conectado com sucesso.`
        );
        window.removeEventListener('message', handler);
        loadProjects();
      }
    };
    window.addEventListener('message', handler);
  };

  const buildPopupSnippet = (jwt: string, channel: 'whatsapp' | 'instagram') =>
    `// Abrir mini-tela segura de conexão (${channel.toUpperCase()}) sem expor sua API Key:\n` +
    `window.open('${siteOrigin}/conectar?token=${jwt}&channel=${channel}', 'AutomatasConnect', 'width=520,height=720');\n` +
    `window.addEventListener('message', (e) => {\n` +
    `  if (e.origin === '${siteOrigin}' && e.data?.type === 'AUTOMATAS_HUB_CONNECTED') {\n` +
    `    console.log('Canal conectado:', e.data);\n` +
    `  }\n` +
    `});`;

  const isOverLimit =
    (planLimitOverride &&
      planLimitOverride.includedProjects < 9999 &&
      projects.length >= planLimitOverride.includedProjects) ||
    (mode === 'agency' &&
      agencyAccount &&
      !agencyAccount.isExempt &&
      agencyAccount.billing.currentProjects >= agencyAccount.billing.includedProjects);

  return (
    <div className="flex-1 flex flex-col space-y-6 animate-in fade-in duration-300">
      {/* Header Clean (oculto no modo singleProjectId / aba Info) */}
      {!singleProjectId && (
      <div className="p-6 rounded-2xl border border-zinc-800/90 bg-zinc-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-xl font-bold tracking-tight text-white">
              {mode === 'client' ? 'Meu Projeto' : 'Projetos'}
            </h2>
            {planLimitOverride ? (
              <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-zinc-950 text-zinc-300 border border-zinc-800">
                {planLimitOverride.planName}
              </span>
            ) : mode === 'admin' ? (
              <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 flex items-center gap-1">
                <Crown className="w-3 h-3" /> Admin Isento
              </span>
            ) : null}
          </div>
          <p className="text-xs text-zinc-400">
            {mode === 'client'
              ? 'Gerencie os canais, credenciais e webhooks do seu projeto.'
              : 'Selecione um projeto para abrir seus módulos ou crie um novo projeto ou stack.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {canManageProjects && (
            <button
              type="button"
              onClick={() => {
                setUpgradePrompt(null);
                setNewProjectType('project');
                setShowCreateModal(true);
              }}
              className="px-4 py-2 rounded-xl bg-white hover:bg-zinc-200 text-zinc-950 text-xs font-semibold flex items-center gap-1.5 transition active:scale-[0.98] cursor-pointer shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Novo</span>
            </button>
          )}

          <a
            href="/guia"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-xs font-medium text-zinc-300 hover:text-white border border-zinc-800 flex items-center gap-1.5 transition cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-zinc-400" />
            <span>Docs API</span>
            <ExternalLink className="w-3 h-3 opacity-60" />
          </a>

          <button
            type="button"
            onClick={loadProjects}
            disabled={loading}
            className="p-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 transition cursor-pointer"
            title="Atualizar lista"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>
      )}

      {/* Alerta de Uso / Limite do Plano (sem cobrança extra) */}
      {!singleProjectId && planLimitOverride && planLimitOverride.includedProjects < 9999 && isOverLimit && (
        <div className="p-4 rounded-2xl border border-amber-500/35 bg-amber-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-2.5 text-amber-100">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <strong>
                Você atingiu o limite incluso do plano {planLimitOverride.planName} ({projects.length}/
                {planLimitOverride.includedProjects} projetos sem cobrança extra).
              </strong>
              <div className="text-[11px] text-amber-200/75 mt-0.5">
                Criar novos projetos além da franquia gera cobrança adicional ({planLimitOverride.extraLabel}) ou você pode fazer upgrade agora.
              </div>
            </div>
          </div>
          {onUpgradeRequest && (
            <button
              type="button"
              onClick={() => onUpgradeRequest('Limite do plano atingido')}
              className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-xs whitespace-nowrap cursor-pointer"
            >
              Fazer Upgrade
            </button>
          )}
        </div>
      )}

      {/* Medidor de Franquia de Projetos (Modo Agência / Cliente Pagante) */}
      {mode === 'agency' && agencyAccount && (
        <div
          className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
            isOverLimit
              ? 'bg-amber-950/25 border-amber-500/35 text-amber-100'
              : 'bg-slate-900/70 border-slate-800 text-slate-200'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {isOverLimit ? (
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            ) : (
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
            <div>
              <strong>
                Franquia do Plano {agencyAccount.billing.plan.name}:{' '}
                {agencyAccount.billing.currentProjects} /{' '}
                {agencyAccount.isExempt ? '∞' : agencyAccount.billing.includedProjects} projetos inclusos
              </strong>
              <div className="text-[11px] text-slate-400 mt-0.5">
                {agencyAccount.isExempt
                  ? 'Conta isenta — projetos ilimitados sem custo adicional.'
                  : isOverLimit
                    ? `Limite incluso atingido. Cada novo projeto adiciona +${
                        agencyAccount.billingCycle === 'YEARLY' ? 'R$ 8/mês (R$ 96/ano)' : 'R$ 10/mês'
                      } automaticamente na assinatura Asaas.`
                    : `Você ainda pode criar ${
                        agencyAccount.billing.includedProjects - agencyAccount.billing.currentProjects
                      } projeto(s) sem custo adicional.`}
              </div>
            </div>
          </div>
          {agencyAccount.billing.extraProjects > 0 && (
            <span className="px-3 py-1 rounded-xl bg-fuchsia-500/15 border border-fuchsia-500/30 text-fuchsia-300 font-semibold whitespace-nowrap">
              +{agencyAccount.billing.extraProjects} projeto(s) extra(s) ativo(s)
            </span>
          )}
        </div>
      )}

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

      {createdSecret && (
        <div className="p-5 rounded-3xl bg-emerald-950/30 border border-emerald-500/40 space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold text-emerald-300 flex items-center gap-2">
              <KeyRound className="w-4 h-4" />
              Credenciais geradas para {createdSecret.projectName} — copie e entregue ao cliente!
            </div>
            <button
              type="button"
              onClick={() => setCreatedSecret(null)}
              className="text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              Fechar
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {createdSecret.apiKey && (
              <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
                <div className="text-[11px] text-slate-400">
                  1. API Key Secreta (Backend • header <code className="text-slate-300">x-api-key</code>)
                </div>
                <div className="flex items-center justify-between gap-2 font-mono text-emerald-300 break-all">
                  <span>{createdSecret.apiKey}</span>
                  <button
                    type="button"
                    onClick={() => copyText(createdSecret.apiKey!, 'created_api_key')}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 shrink-0 cursor-pointer"
                  >
                    {copiedId === 'created_api_key' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            )}
            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
              <div className="text-[11px] text-slate-400">
                2. Chave JWT de Login &amp; Popup Embedded Signup (Painel + /conectar)
              </div>
              <div className="flex items-center justify-between gap-2 font-mono text-blue-300 break-all text-[11px]">
                <span className="truncate">{createdSecret.loginJwt}</span>
                <button
                  type="button"
                  onClick={() => copyText(createdSecret.loginJwt, 'created_jwt')}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 shrink-0 cursor-pointer"
                >
                  {copiedId === 'created_jwt' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </div>
          <div className="text-[11px] text-slate-300 flex items-center gap-2 flex-wrap">
            <span>Webhook Secret (HMAC):</span>
            <code className="px-2 py-0.5 rounded bg-slate-950 text-amber-300 font-mono">
              {createdSecret.webhookSecret}
            </code>
          </div>
        </div>
      )}

      {/* Modal Clean: Novo Projeto / Stack Multi-Clientes */}
      {canManageProjects && showCreateModal && (
        <div className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-xl rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-white">Criar novo</h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Escolha o formato e os módulos ativos para gerar as credenciais.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isOverLimit && (
              <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-500/35 text-[11px] text-amber-200 flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>
                  Limite incluso atingido — este novo item terá cobrança adicional conforme seu plano.
                </span>
              </div>
            )}

            {/* Passo 1: Projeto Simples vs Stack Multi-Clientes */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setNewProjectType('project');
                  setUpgradePrompt(null);
                }}
                className={`p-4 rounded-xl border text-left transition cursor-pointer ${
                  newProjectType === 'project'
                    ? 'bg-zinc-900 border-white/60 ring-1 ring-white/20'
                    : 'bg-zinc-900/40 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">Projeto Simples</span>
                  {newProjectType === 'project' && <Check className="w-4 h-4 text-white" />}
                </div>
                <p className="text-[11px] text-zinc-400 mt-1">
                  Ideal para uma empresa, loja ou app com seus próprios canais e/ou CNPJs.
                </p>
              </button>

              {supportsStacks ? (
                <button
                  type="button"
                  onClick={() => {
                    setNewProjectType('stack');
                    setUpgradePrompt(null);
                  }}
                  className={`p-4 rounded-xl border text-left transition cursor-pointer ${
                    newProjectType === 'stack'
                      ? 'bg-violet-950/35 border-violet-400/70 ring-1 ring-violet-400/20'
                      : 'bg-zinc-900/40 border-zinc-800 hover:border-violet-500/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-violet-200 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-violet-400" /> Stack Multi-Clientes
                    </span>
                    {newProjectType === 'stack' && <Check className="w-4 h-4 text-violet-300" />}
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-1">
                    Para SaaS sob demanda (ex.: Tratto): 1 API Key Master + vários usuários isolados.
                  </p>
                </button>
              ) : (
                <div className="p-4 rounded-xl border border-zinc-800/80 bg-zinc-900/30 text-left flex flex-col justify-between gap-2.5">
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-amber-400" /> Stack Multi-Clientes
                      </span>
                      <span className="text-[9px] uppercase font-mono px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                        Plano SaaS
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-500 mt-1">
                      Gerencie dezenas de usuários finais sob uma única Stack sob demanda.
                    </p>
                  </div>
                  {onUpgradeRequest && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowCreateModal(false);
                        onUpgradeRequest('Upgrade para Stack Multi-Clientes');
                      }}
                      className="w-full py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 text-[11px] font-semibold cursor-pointer"
                    >
                      Fazer Upgrade para SaaS
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Passo 2: Módulos */}
            <div className="space-y-2">
              <div className="text-[11px] uppercase tracking-wider font-mono text-zinc-400">
                Módulos habilitados
              </div>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'whatsapp', label: 'WhatsApp', Icon: Smartphone, activeCls: 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300' },
                    { id: 'instagram', label: 'Instagram', Icon: Instagram, activeCls: 'bg-pink-500/15 border-pink-500/50 text-pink-300' },
                    { id: 'fiscal', label: 'API Fiscal', Icon: Receipt, activeCls: 'bg-amber-500/15 border-amber-500/50 text-amber-300' },
                  ] as const
                ).map(({ id, label, Icon, activeCls }) => {
                  const inPlan = effectiveModules.includes(id);
                  const isSelected = inPlan && selectedModules.includes(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => toggleProjectModule(id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium border flex items-center gap-1.5 cursor-pointer transition ${
                        isSelected
                          ? activeCls
                          : inPlan
                            ? 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                            : 'bg-zinc-900/40 border-zinc-800/80 text-zinc-500 hover:border-amber-500/40'
                      }`}
                    >
                      {!inPlan && <Lock className="w-3 h-3 text-amber-400" />}
                      <Icon className="w-3.5 h-3.5" />
                      <span>{label}</span>
                      {!inPlan && (
                        <span className="text-[9px] uppercase px-1 py-0.5 rounded bg-amber-500/15 text-amber-300 font-bold">
                          Upgrade
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {upgradePrompt && (
                <div className="p-3 rounded-xl bg-amber-950/35 border border-amber-500/40 flex items-center justify-between gap-2 text-xs text-amber-100">
                  <span>{upgradePrompt}</span>
                  {onUpgradeRequest && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowCreateModal(false);
                        onUpgradeRequest(upgradePrompt);
                      }}
                      className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-[11px] font-bold whitespace-nowrap cursor-pointer"
                    >
                      Upgrade
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Passo 3: Campos essenciais */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">
                  {newProjectType === 'stack' ? 'Nome da Stack (SaaS) *' : 'Nome do Projeto *'}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={newProjectType === 'stack' ? 'Ex.: Tratto Barbearias' : 'Ex.: Flex Store'}
                  required
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Slug (opcional)</label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder={newProjectType === 'stack' ? 'ex.: tratto' : 'ex.: flex-store'}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2 text-xs font-mono text-white placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
                />
              </div>
              {selectedModules.includes('whatsapp') && (
                <div className="sm:col-span-2">
                  <label className="block text-[11px] text-zinc-400 mb-1">
                    Webhook WhatsApp (opcional)
                  </label>
                  <input
                    type="url"
                    value={webhookUrl}
                    onChange={(e) => setWebhookUrl(e.target.value)}
                    placeholder="https://api.seusistema.com/webhooks/whatsapp"
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500/60"
                  />
                </div>
              )}
              {selectedModules.includes('instagram') && (
                <div className="sm:col-span-2">
                  <label className="block text-[11px] text-zinc-400 mb-1">
                    Webhook Instagram (opcional)
                  </label>
                  <input
                    type="url"
                    value={instagramWebhookUrl}
                    onChange={(e) => setInstagramWebhookUrl(e.target.value)}
                    placeholder="https://api.seusistema.com/webhooks/instagram"
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-pink-500/60"
                  />
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-800/80">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-medium text-zinc-400 hover:text-white cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={creating}
                className={`px-5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition ${
                  newProjectType === 'stack'
                    ? 'bg-violet-600 hover:bg-violet-500 text-white'
                    : 'bg-white hover:bg-zinc-200 text-zinc-950'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>
                  {creating
                    ? 'Criando...'
                    : newProjectType === 'stack'
                      ? 'Criar Stack'
                      : 'Criar Projeto'}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filtro: Todos | Projetos | Stacks */}
      {!singleProjectId && projects.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-zinc-900/80 border border-zinc-800 text-xs">
            {(
              [
                { id: 'all', label: `Todos (${projects.length})` },
                {
                  id: 'projects',
                  label: `Projetos (${projects.filter((p) => p.projectType !== 'stack').length})`,
                },
                {
                  id: 'stacks',
                  label: `Stacks (${projects.filter((p) => p.projectType === 'stack').length})`,
                },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setListFilter(f.id)}
                className={`px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
                  listFilter === f.id
                    ? f.id === 'stacks'
                      ? 'bg-violet-600/30 text-violet-200 border border-violet-500/40'
                      : f.id === 'projects'
                        ? 'bg-sky-500/20 text-sky-200 border border-sky-500/40'
                        : 'bg-white text-zinc-950'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <span className="text-[11px] text-zinc-500">
            Clique em um projeto ou stack para gerenciar seus canais, ou expanda Info para chaves
          </span>
        </div>
      )}

      {/* Lista de Projetos & Stacks (Cards Compactos + Expansível) */}
      <div className="grid grid-cols-1 gap-3">
        {projects.filter((p) =>
          singleProjectId
            ? p.id === singleProjectId
            : listFilter === 'stacks'
              ? p.projectType === 'stack'
              : listFilter === 'projects'
                ? p.projectType !== 'stack'
                : true
        ).length === 0 ? (
          <div className="p-8 rounded-2xl border border-dashed border-zinc-800 text-center text-xs text-zinc-500">
            {listFilter === 'stacks'
              ? 'Nenhuma Stack Multi-Clientes cadastrada ainda. Clique em "+ Novo" para criar.'
              : 'Nenhum projeto cadastrado ainda. Clique em "+ Novo" acima para começar.'}
          </div>
        ) : (
          projects
            .filter((p) =>
              singleProjectId
                ? p.id === singleProjectId
                : listFilter === 'stacks'
                  ? p.projectType === 'stack'
                  : listFilter === 'projects'
                    ? p.projectType !== 'stack'
                    : true
            )
            .map((p) => {
              const isStack = p.projectType === 'stack';
              const isExpanded = Boolean(singleProjectId) || Boolean(expandedCards[p.id]);
              const popupWaUrl = `${siteOrigin}/conectar?token=${encodeURIComponent(p.loginJwt)}&channel=whatsapp`;
              const popupIgUrl = `${siteOrigin}/conectar?token=${encodeURIComponent(p.loginJwt)}&channel=instagram`;

              return (
                <div
                  key={p.id}
                  className={`p-5 rounded-2xl border border-l-4 space-y-4 transition ${
                    isStack
                      ? 'bg-gradient-to-br from-violet-950/55 via-purple-950/25 to-zinc-950 border-violet-500/50 hover:border-violet-400/80 border-l-violet-500'
                      : 'bg-gradient-to-br from-sky-950/35 via-zinc-900/75 to-zinc-950 border-sky-500/35 hover:border-sky-400/65 border-l-sky-500'
                  }`}
                >
                  {/* Linha Principal Compacta (apenas o essencial) */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        {isStack ? (
                          <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-violet-500/25 text-violet-200 border border-violet-400/50 font-semibold">
                            <Layers className="w-3 h-3" /> Stack Multi-Clientes
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-200 border border-sky-500/35 font-semibold">
                            <Code2 className="w-3 h-3" /> Projeto
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => onSelectProject?.(p)}
                          className="text-sm font-bold text-white hover:text-zinc-300 transition cursor-pointer text-left truncate"
                        >
                          {p.name}
                        </button>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-950 border border-zinc-800 text-zinc-400">
                          {p.slug}
                        </span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                            p.status === 'active'
                              ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/25'
                              : 'bg-amber-500/10 text-amber-300 border border-amber-500/25'
                          }`}
                        >
                          {p.status === 'active' ? 'Ativo' : 'Pausado'}
                        </span>
                      </div>

                      {/* Resumo compacto de módulos ativos */}
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
                        {effectiveModules.includes('whatsapp') && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-950 border border-zinc-800/80 text-zinc-300">
                            <Smartphone className="w-3 h-3 text-emerald-400" />
                            WA: {p.accounts.length}
                          </span>
                        )}
                        {effectiveModules.includes('instagram') && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-950 border border-zinc-800/80 text-zinc-300">
                            <Instagram className="w-3 h-3 text-pink-400" />
                            IG: {p.instagramAccounts.length}
                          </span>
                        )}
                        {effectiveModules.includes('fiscal') && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-950 border border-zinc-800/80 text-zinc-300">
                            <Receipt className="w-3 h-3 text-amber-400" />
                            Fiscal: {p.fiscalProvisioned ? 'Ativo' : 'Pronto'}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Ações limpas à direita */}
                    <div className="flex items-center gap-2 flex-wrap shrink-0">
                      {!singleProjectId && (
                        <button
                          type="button"
                          onClick={() => toggleCardExpand(p.id)}
                          className="px-3 py-1.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-xs text-zinc-300 border border-zinc-800 flex items-center gap-1 cursor-pointer transition"
                        >
                          <span>{isExpanded ? 'Ocultar Info' : 'Info & Chaves'}</span>
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}

                      {!singleProjectId && onSelectProject && (
                        <button
                          type="button"
                          onClick={() => onSelectProject(p)}
                          className={`text-xs px-3.5 py-1.5 rounded-xl font-semibold flex items-center gap-1.5 cursor-pointer transition ${
                            isStack
                              ? 'bg-violet-600 hover:bg-violet-500 text-white'
                              : 'bg-sky-500 hover:bg-sky-400 text-zinc-950'
                          }`}
                        >
                          <span>{isStack ? 'Abrir Stack' : 'Abrir Projeto'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}

                      {canManageProjects && !singleProjectId && (
                        <button
                          type="button"
                          onClick={() => handleDelete(p)}
                          className="p-1.5 rounded-xl bg-zinc-950 hover:bg-red-950/50 text-zinc-500 hover:text-red-400 border border-zinc-800 cursor-pointer transition"
                          title="Remover projeto"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Detalhes Técnicos (só exibidos quando expandido ou dentro da aba Info & Chaves) */}
                  {isExpanded && (
                    <div className="pt-4 border-t border-zinc-800/80 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="text-[11px] text-zinc-400 flex flex-wrap items-center gap-3">
                          <span>
                            API Key: <code className="text-emerald-300 font-mono">{p.apiKeyPrefix}</code>
                          </span>
                          <span>
                            JWT v{p.loginJwtVersion}:{' '}
                            <code className="text-blue-300 font-mono">{p.loginJwt.slice(0, 22)}...</code>
                          </span>
                          <span>
                            Webhook Secret:{' '}
                            <code className="text-amber-300 font-mono">{p.webhookSecret}</code>
                          </span>
                        </div>

                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={() => copyText(p.loginJwt, `jwt_${p.id}`)}
                            className="px-3 py-1.5 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 text-[11px] text-blue-300 border border-blue-500/30 flex items-center gap-1 cursor-pointer"
                          >
                            {copiedId === `jwt_${p.id}` ? <Check className="w-3 h-3" /> : <ShieldCheck className="w-3 h-3" />}
                            <span>{copiedId === `jwt_${p.id}` ? 'JWT Copiado!' : 'Copiar Login JWT'}</span>
                          </button>

                          {canManageProjects && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleRotateJwt(p)}
                                className="px-2.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-[11px] text-zinc-200 border border-zinc-700 cursor-pointer"
                                title="Revogar JWT atual e gerar novo"
                              >
                                Rotacionar JWT
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRotateKey(p)}
                                className="px-2.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-[11px] text-zinc-200 border border-zinc-700 flex items-center gap-1 cursor-pointer"
                              >
                                <KeyRound className="w-3 h-3" />
                                <span>Nova API Key</span>
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                {/* Mini-Tela Popup Embeds (respeita canais liberados no plano) */}
                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800/90 space-y-2">
                  <div className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
                    <ExternalLink className="w-3.5 h-3.5 text-blue-400" />
                    Mini-Tela Popup de Conexão (embutir em apps de terceiros com o JWT):
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openRemotePopupTest(p.loginJwt, 'both')}
                      className="px-2.5 py-1.5 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 text-[11px] text-blue-200 border border-blue-500/40 font-semibold flex items-center gap-1.5 cursor-pointer"
                      title="Abre a mini-tela exatamente como um sistema terceiro faz via window.open"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Testar Mini-Tela Popup (Remoto)</span>
                    </button>
                    {allowedChannels.includes('whatsapp') && (
                      <>
                        <button
                          type="button"
                          onClick={() => openRemotePopupTest(p.loginJwt, 'whatsapp')}
                          className="px-2.5 py-1.5 rounded-xl bg-emerald-600/15 hover:bg-emerald-600/25 text-[11px] text-emerald-300 border border-emerald-500/30 flex items-center gap-1.5 cursor-pointer"
                        >
                          <Smartphone className="w-3 h-3" />
                          <span>Popup WhatsApp</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => copyText(buildPopupSnippet(p.loginJwt, 'whatsapp'), `snip_wa_${p.id}`)}
                          className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-[11px] text-slate-300 border border-slate-700 flex items-center gap-1 cursor-pointer"
                        >
                          {copiedId === `snip_wa_${p.id}` ? <Check className="w-3 h-3 text-emerald-400" /> : <Code2 className="w-3 h-3" />}
                          <span>{copiedId === `snip_wa_${p.id}` ? 'Código Copiado!' : 'Snippet JS WhatsApp'}</span>
                        </button>
                      </>
                    )}

                    {allowedChannels.includes('instagram') && (
                      <>
                        <button
                          type="button"
                          onClick={() => openRemotePopupTest(p.loginJwt, 'instagram')}
                          className="px-2.5 py-1.5 rounded-xl bg-fuchsia-600/15 hover:bg-fuchsia-600/25 text-[11px] text-fuchsia-300 border border-fuchsia-500/30 flex items-center gap-1.5 cursor-pointer"
                        >
                          <Instagram className="w-3 h-3" />
                          <span>Popup Instagram</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => copyText(buildPopupSnippet(p.loginJwt, 'instagram'), `snip_ig_${p.id}`)}
                          className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-[11px] text-slate-300 border border-slate-700 flex items-center gap-1 cursor-pointer"
                        >
                          {copiedId === `snip_ig_${p.id}` ? <Check className="w-3 h-3 text-emerald-400" /> : <Code2 className="w-3 h-3" />}
                          <span>{copiedId === `snip_ig_${p.id}` ? 'Código Copiado!' : 'Snippet JS Instagram'}</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Webhooks Separados: WhatsApp e Instagram */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {allowedChannels.includes('whatsapp') && (
                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-400 flex items-center gap-1.5">
                        <Webhook className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Webhook WhatsApp Destino</span>
                      </label>
                      <input
                        type="url"
                        value={editingWebhooks[p.id]?.whatsapp ?? ''}
                        onChange={(e) =>
                          setEditingWebhooks((prev) => ({
                            ...prev,
                            [p.id]: {
                              whatsapp: e.target.value,
                              instagram: prev[p.id]?.instagram ?? '',
                            },
                          }))
                        }
                        placeholder="https://seu-sistema.com/api/webhook/whatsapp"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  )}
                  {allowedChannels.includes('instagram') && (
                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-400 flex items-center gap-1.5">
                        <Webhook className="w-3.5 h-3.5 text-fuchsia-400" />
                        <span>Webhook Instagram Destino</span>
                      </label>
                      <input
                        type="url"
                        value={editingWebhooks[p.id]?.instagram ?? ''}
                        onChange={(e) =>
                          setEditingWebhooks((prev) => ({
                            ...prev,
                            [p.id]: {
                              whatsapp: prev[p.id]?.whatsapp ?? '',
                              instagram: e.target.value,
                            },
                          }))
                        }
                        placeholder="https://autocortes.automatas.tech/webhook/instagram-acheicomprei"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-fuchsia-500"
                      />
                    </div>
                  )}
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleSaveWebhooks(p.id)}
                    className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-100 border border-slate-700 cursor-pointer"
                  >
                    Salvar Webhooks do Projeto
                  </button>
                </div>

                {/* Canais Vinculados: WhatsApp + Instagram lado a lado */}
                <div className="pt-3 border-t border-slate-800/80 grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {allowedChannels.includes('whatsapp') && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <span className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
                          <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                          Números WhatsApp ({p.accounts.length})
                        </span>
                        {mode === 'admin' && accounts.length > 0 && (
                          <select
                            defaultValue=""
                            onChange={(e) => {
                              if (e.target.value) {
                                handleAssignPhone(p.id, e.target.value, false);
                                e.target.value = '';
                              }
                            }}
                            className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1 text-[11px] text-slate-200"
                          >
                            <option value="">+ Vincular WhatsApp...</option>
                            {accounts.map((acc) => (
                              <option key={acc.phoneNumberId} value={acc.phoneNumberId}>
                                {acc.displayPhoneNumber || acc.phoneNumberId} ({acc.verifiedName || 'WA'})
                              </option>
                            ))}
                          </select>
                        )}
                      </div>

                      {p.accounts.length === 0 ? (
                        <div className="text-[11px] text-slate-500">
                          Nenhum número WhatsApp vinculado.
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {p.accounts.map((acc) => (
                            <div
                              key={acc.phoneNumberId}
                              className="px-2.5 py-1 rounded-xl bg-slate-950 border border-slate-800 text-[11px] flex items-center gap-1.5"
                            >
                              <span className="text-emerald-400 font-semibold">
                                {acc.displayPhoneNumber || acc.phoneNumberId}
                              </span>
                              {mode === 'admin' && (
                                <button
                                  type="button"
                                  onClick={() => handleAssignPhone(p.id, acc.phoneNumberId, true)}
                                  className="text-red-400 hover:text-red-300 ml-1 cursor-pointer"
                                  title="Desvincular"
                                >
                                  ×
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {allowedChannels.includes('instagram') && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <span className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
                          <Instagram className="w-3.5 h-3.5 text-fuchsia-400" />
                          Contas Instagram ({p.instagramAccounts?.length || 0})
                        </span>
                        {mode === 'admin' && instagramAccounts.length > 0 && (
                          <select
                            defaultValue=""
                            onChange={(e) => {
                              if (e.target.value) {
                                handleAssignInstagram(p.id, e.target.value, false);
                                e.target.value = '';
                              }
                            }}
                            className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1 text-[11px] text-slate-200"
                          >
                            <option value="">+ Vincular Instagram...</option>
                            {instagramAccounts.map((ig) => (
                              <option key={ig.igUserId} value={ig.igUserId}>
                                @{ig.username || ig.igUserId}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>

                      {!p.instagramAccounts || p.instagramAccounts.length === 0 ? (
                        <div className="text-[11px] text-slate-500">
                          Nenhuma conta Instagram vinculada.
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {p.instagramAccounts.map((ig) => (
                            <div
                              key={ig.igUserId}
                              className="px-2.5 py-1 rounded-xl bg-slate-950 border border-fuchsia-500/25 text-[11px] flex items-center gap-1.5"
                            >
                              <span className="text-fuchsia-300 font-semibold">
                                @{ig.username || ig.igUserId}
                              </span>
                              <span className="text-slate-500 font-mono text-[10px]">
                                ({ig.igUserId})
                              </span>
                              {mode === 'admin' && (
                                <button
                                  type="button"
                                  onClick={() => handleAssignInstagram(p.id, ig.igUserId, true)}
                                  className="text-red-400 hover:text-red-300 ml-1 cursor-pointer"
                                  title="Desvincular"
                                >
                                  ×
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
                    </div>
                  )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
