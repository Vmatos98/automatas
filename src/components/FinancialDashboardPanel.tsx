'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Crown,
  DollarSign,
  ExternalLink,
  Instagram,
  Layers,
  Plus,
  QrCode,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Ticket,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react';

export type HubModule = 'whatsapp' | 'instagram' | 'fiscal';
export type PlanId =
  | 'whatsapp'
  | 'instagram'
  | 'omnichannel'
  | 'fiscal_start'
  | 'fiscal_pro'
  | 'combo_lite'
  | 'combo_start'
  | 'combo_pro'
  | 'stack_social'
  | 'stack_fiscal'
  | 'stack_full'
  | 'admin_exempt';
export type BillingCycle = 'MONTHLY' | 'YEARLY';
export type BillingType = 'PIX' | 'BOLETO' | 'CREDIT_CARD';

export interface PlanDefinition {
  id: PlanId;
  name: string;
  tagline: string;
  category?: 'social' | 'fiscal' | 'combo' | 'stack' | 'admin';
  channels: HubModule[];
  supportsStacks?: boolean;
  monthlyPrice: number;
  yearlyPrice: number;
  yearlyMonthlyEquivalent: number;
  includedProjects: number;
  extraProjectMonthlyPrice: number;
  extraProjectYearlyPrice: number;
  highlighted?: boolean;
}

export interface BillingCalculation {
  plan: PlanDefinition;
  billingCycle: BillingCycle;
  isExempt: boolean;
  baseAmount: number;
  includedProjects: number;
  currentProjects: number;
  extraProjects: number;
  unitExtraPrice: number;
  extraAmount: number;
  totalAmount: number;
  monthlyEquivalent: number;
  allowedChannels: HubModule[];
}

export interface PublicSaasAccount {
  id: string;
  name: string;
  email: string;
  cpfCnpj?: string;
  phone?: string;
  planId: PlanId;
  billingCycle: BillingCycle;
  billingType: BillingType;
  isExempt: boolean;
  subscriptionStatus: string;
  asaasCustomerId?: string;
  asaasSubscriptionId?: string;
  nextDueDate?: string;
  billing: BillingCalculation;
  createdAt: string;
  updatedAt: string;
}

export interface BillingInvoiceItem {
  id: string;
  accountId: string;
  accountName?: string;
  accountEmail?: string;
  asaasPaymentId?: string;
  planId: PlanId;
  billingCycle: BillingCycle;
  billingType: BillingType;
  baseAmount: number;
  extraProjectsCount: number;
  extraAmount: number;
  totalAmount: number;
  status: string;
  dueDate?: string;
  paidAt?: string;
  invoiceUrl?: string;
  bankSlipUrl?: string;
  pixQrCode?: string;
  pixCopyPaste?: string;
  description?: string;
  createdAt: string;
}

export interface CourtesyCodeItem {
  code: string;
  label?: string;
  maxUses: number;
  usesCount: number;
  usedByAccountId?: string;
  usedByEmail?: string;
  expiresAt: string;
  status: 'active' | 'used' | 'expired';
  createdAt: string;
  usedAt?: string;
}

interface AdminMetrics {
  mrr: number;
  arr: number;
  totalAccounts: number;
  payingActiveAccounts: number;
  exemptAccounts: number;
  overdueAccounts: number;
  extraProjectsTotal: number;
  extraProjectsRevenueMonthly: number;
  adminOwnProjects: number;
}

const LOCAL_FALLBACK_PLANS: PlanDefinition[] = [
  {
    id: 'whatsapp',
    name: 'API WhatsApp',
    tagline: 'WhatsApp Business Cloud API + Coexistência + Popup Embedded Signup',
    category: 'social',
    channels: ['whatsapp'],
    monthlyPrice: 20,
    yearlyPrice: 192,
    yearlyMonthlyEquivalent: 16,
    includedProjects: 3,
    extraProjectMonthlyPrice: 10,
    extraProjectYearlyPrice: 96,
  },
  {
    id: 'instagram',
    name: 'API Instagram',
    tagline: 'Instagram Graph API + Login Unificado + Comentários, DMs e Reels',
    category: 'social',
    channels: ['instagram'],
    monthlyPrice: 20,
    yearlyPrice: 192,
    yearlyMonthlyEquivalent: 16,
    includedProjects: 3,
    extraProjectMonthlyPrice: 10,
    extraProjectYearlyPrice: 96,
  },
  {
    id: 'omnichannel',
    name: 'Omnichannel (WhatsApp + Instagram)',
    tagline: 'Combo com desconto + 5 projetos inclusos para agências e empresas',
    category: 'social',
    channels: ['whatsapp', 'instagram'],
    monthlyPrice: 35,
    yearlyPrice: 336,
    yearlyMonthlyEquivalent: 28,
    includedProjects: 5,
    extraProjectMonthlyPrice: 10,
    extraProjectYearlyPrice: 96,
    highlighted: true,
  },
  {
    id: 'fiscal_start',
    name: 'Fiscal Start',
    tagline: '300 notas/mês (NF-e, NFC-e, NFS-e Nacional + WebISS) · 1 CNPJ incluso',
    category: 'fiscal',
    channels: ['fiscal'],
    monthlyPrice: 49,
    yearlyPrice: 468,
    yearlyMonthlyEquivalent: 39,
    includedProjects: 1,
    extraProjectMonthlyPrice: 19,
    extraProjectYearlyPrice: 180,
  },
  {
    id: 'fiscal_pro',
    name: 'Fiscal Pro',
    tagline: '1.500 notas/mês + DF-e (XML de compras) + Webhooks · Até 5 CNPJs inclusos',
    category: 'fiscal',
    channels: ['fiscal'],
    monthlyPrice: 119,
    yearlyPrice: 1140,
    yearlyMonthlyEquivalent: 95,
    includedProjects: 5,
    extraProjectMonthlyPrice: 15,
    extraProjectYearlyPrice: 144,
    highlighted: true,
  },
  {
    id: 'combo_lite',
    name: 'Combo Hub Lite (Individual)',
    tagline: 'Até 2 WhatsApp (adicional por extra) + 1 Instagram + 200 notas/mês · 1 projeto / 1 CNPJ incluso',
    category: 'combo',
    channels: ['whatsapp', 'instagram', 'fiscal'],
    monthlyPrice: 49,
    yearlyPrice: 468,
    yearlyMonthlyEquivalent: 39,
    includedProjects: 1,
    extraProjectMonthlyPrice: 15,
    extraProjectYearlyPrice: 144,
  },
  {
    id: 'combo_start',
    name: 'Combo Hub Start (Redes + Fiscal)',
    tagline: 'WhatsApp + Instagram + Fiscal Start (300 notas/mês) no mesmo Hub',
    category: 'combo',
    channels: ['whatsapp', 'instagram', 'fiscal'],
    monthlyPrice: 69,
    yearlyPrice: 660,
    yearlyMonthlyEquivalent: 55,
    includedProjects: 3,
    extraProjectMonthlyPrice: 15,
    extraProjectYearlyPrice: 144,
  },
  {
    id: 'combo_pro',
    name: 'Combo Hub Pro (Redes + Fiscal)',
    tagline: 'Omnichannel + Fiscal Pro (1.500 notas + DF-e + 5 CNPJs) com desconto',
    category: 'combo',
    channels: ['whatsapp', 'instagram', 'fiscal'],
    monthlyPrice: 129,
    yearlyPrice: 1236,
    yearlyMonthlyEquivalent: 103,
    includedProjects: 5,
    extraProjectMonthlyPrice: 15,
    extraProjectYearlyPrice: 144,
    highlighted: true,
  },
  {
    id: 'stack_social',
    name: 'Stack Social (SaaS Sob Demanda)',
    tagline: '1 API Key Master + 1 Webhook + mini-projetos (tenants) sob demanda',
    category: 'stack',
    channels: ['whatsapp', 'instagram'],
    supportsStacks: true,
    monthlyPrice: 79,
    yearlyPrice: 756,
    yearlyMonthlyEquivalent: 63,
    includedProjects: 50,
    extraProjectMonthlyPrice: 6,
    extraProjectYearlyPrice: 58,
  },
  {
    id: 'stack_fiscal',
    name: 'Stack Fiscal (SaaS / Multi-CNPJ)',
    tagline: '3.000 notas/mês + CNPJs ilimitados + API Admin sob demanda',
    category: 'stack',
    channels: ['fiscal'],
    supportsStacks: true,
    monthlyPrice: 199,
    yearlyPrice: 1908,
    yearlyMonthlyEquivalent: 159,
    includedProjects: 9999,
    extraProjectMonthlyPrice: 0,
    extraProjectYearlyPrice: 0,
  },
  {
    id: 'stack_full',
    name: 'Stack Full (Social + Fiscal SaaS)',
    tagline: 'Para plataformas multi-usuário: WhatsApp + IG + Fiscal sob demanda',
    category: 'stack',
    channels: ['whatsapp', 'instagram', 'fiscal'],
    supportsStacks: true,
    monthlyPrice: 239,
    yearlyPrice: 2292,
    yearlyMonthlyEquivalent: 191,
    includedProjects: 9999,
    extraProjectMonthlyPrice: 4,
    extraProjectYearlyPrice: 38,
    highlighted: true,
  },
];

function mergeWithFallbackPlans(remotePlans: PlanDefinition[]): PlanDefinition[] {
  const byId = new Map<PlanId, PlanDefinition>();
  for (const p of LOCAL_FALLBACK_PLANS) {
    byId.set(p.id, p);
  }
  for (const p of remotePlans) {
    byId.set(p.id, p);
  }
  return Array.from(byId.values());
}

interface FinancialDashboardPanelProps {
  mode: 'admin' | 'agency' | 'client';
  accountJwt?: string;
  projectJwt?: string;
  previewAsClient?: boolean;
  simulatedPlanId?: PlanId;
  simulatedProjectsCount?: number;
  simulatedIncludedProjects?: number;
  onAccountUpdated?: (acc: PublicSaasAccount) => void;
}

function formatBRL(val: number): string {
  return Number(val || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

function statusBadge(status: string) {
  const s = String(status || '').toUpperCase();
  if (s === 'ACTIVE' || s === 'RECEIVED' || s === 'CONFIRMED') {
    return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
  }
  if (s === 'EXEMPT') {
    return 'bg-blue-500/15 text-blue-300 border-blue-500/30';
  }
  if (s === 'OVERDUE' || s === 'CANCELED') {
    return 'bg-red-500/15 text-red-300 border-red-500/30';
  }
  return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
}

export default function FinancialDashboardPanel({
  mode,
  accountJwt,
  projectJwt,
  previewAsClient = false,
  simulatedPlanId,
  simulatedProjectsCount,
  simulatedIncludedProjects,
  onAccountUpdated,
}: FinancialDashboardPanelProps) {
  const [plans, setPlans] = useState<PlanDefinition[]>([]);
  const [asaasConfigured, setAsaasConfigured] = useState(false);
  const [asaasEnv, setAsaasEnv] = useState('production');
  const [managedByAdmin, setManagedByAdmin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Admin state
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [accounts, setAccounts] = useState<PublicSaasAccount[]>([]);
  const [invoices, setInvoices] = useState<BillingInvoiceItem[]>([]);
  const [courtesyCodes, setCourtesyCodes] = useState<CourtesyCodeItem[]>([]);
  const [genCodesCount, setGenCodesCount] = useState<number>(1);
  const [genCodesLabel, setGenCodesLabel] = useState<string>('Código Promocional 2 anos (Uso único)');
  const [generatingCodes, setGeneratingCodes] = useState(false);
  const [redeemCodeInput, setRedeemCodeInput] = useState('');
  const [redeemingCode, setRedeemingCode] = useState(false);
  const [showNewAccForm, setShowNewAccForm] = useState(false);
  const [newAccName, setNewAccName] = useState('');
  const [newAccEmail, setNewAccEmail] = useState('');
  const [newAccPassword, setNewAccPassword] = useState('');
  const [newAccCpf, setNewAccCpf] = useState('');
  const [newAccPlan, setNewAccPlan] = useState<PlanId>('omnichannel');
  const [newAccCycle, setNewAccCycle] = useState<BillingCycle>('MONTHLY');
  const [newAccExempt, setNewAccExempt] = useState(false);
  const [savingAcc, setSavingAcc] = useState(false);

  // Agency state
  const [myAccount, setMyAccount] = useState<PublicSaasAccount | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<PlanId>('omnichannel');
  const [selectedCycle, setSelectedCycle] = useState<BillingCycle>('MONTHLY');
  const [selectedBillingType, setSelectedBillingType] = useState<BillingType>('PIX');
  const [cpfCnpj, setCpfCnpj] = useState('');
  const [phone, setPhone] = useState('');
  const [subscribing, setSubscribing] = useState(false);
  const [latestInvoice, setLatestInvoice] = useState<BillingInvoiceItem | null>(null);
  const [financeTab, setFinanceTab] = useState<'plans' | 'invoices' | 'coupon'>('plans');
  const [planCategoryTab, setPlanCategoryTab] = useState<'combo' | 'social' | 'fiscal' | 'stack'>('combo');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (mode === 'admin') {
        const resp = await fetch('/api/billing?scope=admin', { cache: 'no-store' });
        const data = await resp.json();
        if (!resp.ok || !data.success) {
          setError(data.error || 'Erro ao carregar painel financeiro.');
          return;
        }
        setPlans(data.plans || []);
        setAsaasConfigured(Boolean(data.asaasConfigured));
        setAsaasEnv(data.asaasEnv || 'production');
        setMetrics(data.metrics || null);
        setAccounts(data.accounts || []);
        setInvoices(data.invoices || []);
        setCourtesyCodes(data.courtesyCodes || []);
      } else if (mode === 'client') {
        if (!projectJwt) return;
        const resp = await fetch('/api/hub/dashboard?scope=billing', {
          headers: { 'x-project-jwt': projectJwt },
          cache: 'no-store',
        });
        const data = await resp.json();
        if (!resp.ok || !data.success) {
          setError(data.error || 'Erro ao carregar dados financeiros do projeto.');
          return;
        }
        setPlans(data.plans || []);
        setManagedByAdmin(Boolean(data.managedByAdmin));
        setMyAccount(data.account || null);
        setInvoices(data.invoices || []);
      } else {
        if (previewAsClient && !accountJwt) {
          const resp = await fetch('/api/billing?scope=plans', { cache: 'no-store' });
          const data = await resp.json();
          const loadedPlans: PlanDefinition[] = mergeWithFallbackPlans(data.plans || []);
          setPlans(loadedPlans);
          setAsaasConfigured(Boolean(data.asaasConfigured));
          setAsaasEnv(data.asaasEnv || 'production');
          const targetPlanId = simulatedPlanId || 'omnichannel';
          const basePlan =
            loadedPlans.find((p) => p.id === targetPlanId) ||
            loadedPlans.find((p) => p.id === 'omnichannel') ||
            loadedPlans[0];
          const activePlan =
            basePlan && typeof simulatedIncludedProjects === 'number'
              ? { ...basePlan, includedProjects: simulatedIncludedProjects }
              : basePlan;
          const currentProjects =
            typeof simulatedProjectsCount === 'number' ? simulatedProjectsCount : 2;
          if (activePlan) {
            const extraProjects =
              activePlan.includedProjects < 9999
                ? Math.max(0, currentProjects - activePlan.includedProjects)
                : 0;
            const extraAmount = extraProjects * activePlan.extraProjectMonthlyPrice;
            const totalAmount = activePlan.monthlyPrice + extraAmount;
            setSelectedPlan(activePlan.id);
            if (activePlan.category && activePlan.category !== 'admin') {
              setPlanCategoryTab(activePlan.category);
            }
            setMyAccount({
              id: 'preview_client',
              name: `Conta Simulada (${activePlan.name})`,
              email: 'cliente@exemplo.com',
              cpfCnpj: '12345678000199',
              phone: '(11) 99999-8888',
              planId: activePlan.id,
              billingCycle: 'MONTHLY',
              billingType: 'PIX',
              isExempt: false,
              subscriptionStatus: 'active',
              billing: {
                plan: activePlan,
                billingCycle: 'MONTHLY',
                isExempt: false,
                baseAmount: activePlan.monthlyPrice,
                includedProjects: activePlan.includedProjects,
                currentProjects,
                extraProjects,
                unitExtraPrice: activePlan.extraProjectMonthlyPrice,
                extraAmount,
                totalAmount,
                monthlyEquivalent: totalAmount,
                allowedChannels: activePlan.channels,
              },
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            });
            setCpfCnpj('12345678000199');
            setPhone('(11) 99999-8888');
            setInvoices([
              {
                id: 'inv_preview_1',
                accountId: 'preview_client',
                planId: activePlan.id,
                billingCycle: 'MONTHLY',
                billingType: 'PIX',
                baseAmount: activePlan.monthlyPrice,
                extraProjectsCount: extraProjects,
                extraAmount,
                totalAmount,
                status: 'RECEIVED',
                dueDate: new Date().toISOString().slice(0, 10),
                description: `Automatas Hub • ${activePlan.name} (Mensal)${extraProjects > 0 ? ` + ${extraProjects} projeto(s) extra` : ''}`,
                createdAt: new Date().toISOString(),
              },
            ]);
          }
          return;
        }
        if (!accountJwt) return;
        const resp = await fetch('/api/billing?scope=me', {
          headers: { 'x-account-jwt': accountJwt },
          cache: 'no-store',
        });
        const data = await resp.json();
        if (!resp.ok || !data.success) {
          setError(data.error || 'Erro ao carregar assinatura da conta.');
          return;
        }
        setPlans(data.plans || []);
        setAsaasConfigured(Boolean(data.asaasConfigured));
        setAsaasEnv(data.asaasEnv || 'production');
        setMyAccount(data.account || null);
        setInvoices(data.invoices || []);
        if (data.account) {
          setSelectedPlan(data.account.planId === 'admin_exempt' ? 'omnichannel' : data.account.planId);
          setSelectedCycle(data.account.billingCycle || 'MONTHLY');
          setSelectedBillingType(data.account.billingType || 'PIX');
          setCpfCnpj(data.account.cpfCnpj || '');
          setPhone(data.account.phone || '');
          onAccountUpdated?.(data.account);
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Falha de rede no Financeiro.');
    } finally {
      setLoading(false);
    }
  }, [mode, accountJwt, projectJwt, previewAsClient, simulatedPlanId, simulatedProjectsCount, simulatedIncludedProjects, onAccountUpdated]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const copyText = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {}
  };

  const handleAdminCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAcc(true);
    setError('');
    setNotice('');
    try {
      const resp = await fetch('/api/billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'admin-create-account',
          name: newAccName.trim(),
          email: newAccEmail.trim(),
          password: newAccPassword.trim(),
          cpfCnpj: newAccCpf.trim() || undefined,
          planId: newAccExempt ? 'admin_exempt' : newAccPlan,
          billingCycle: newAccCycle,
          isExempt: newAccExempt,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        setError(data.error || 'Erro ao criar conta.');
        return;
      }
      setNotice(`Conta "${data.account.name}" criada com sucesso! O cliente já pode fazer login em /app.`);
      setNewAccName('');
      setNewAccEmail('');
      setNewAccPassword('');
      setNewAccCpf('');
      setNewAccExempt(false);
      setShowNewAccForm(false);
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao cadastrar conta.');
    } finally {
      setSavingAcc(false);
    }
  };

  const handleToggleExempt = async (acc: PublicSaasAccount) => {
    const resp = await fetch('/api/billing', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: acc.id,
        isExempt: !acc.isExempt,
        planId: !acc.isExempt ? 'admin_exempt' : 'omnichannel',
      }),
    });
    if (resp.ok) {
      setNotice(
        !acc.isExempt
          ? `Conta "${acc.name}" marcada como ISENTA (R$ 0,00).`
          : `Isenção removida de "${acc.name}" (plano Omnichannel).`
      );
      await loadData();
    }
  };

  const handleToggleStatus = async (acc: PublicSaasAccount) => {
    const nextStatus = acc.subscriptionStatus === 'paused' ? 'active' : 'paused';
    const resp = await fetch('/api/billing', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: acc.id, subscriptionStatus: nextStatus }),
    });
    if (resp.ok) await loadData();
  };

  const handleMarkPaid = async (invoiceId: string) => {
    const resp = await fetch('/api/billing', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'admin-mark-paid', invoiceId }),
    });
    if (resp.ok) {
      setNotice('Fatura marcada como PAGA e conta ativada!');
      await loadData();
    }
  };

  const handleGenerateCodes = async () => {
    setGeneratingCodes(true);
    setError('');
    setNotice('');
    try {
      const resp = await fetch('/api/billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'admin-generate-codes',
          count: genCodesCount,
          validYears: 2,
          label: genCodesLabel.trim() || 'Código Promocional 2 anos (Uso único)',
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        setError(data.error || 'Erro ao gerar códigos.');
        return;
      }
      setCourtesyCodes(data.courtesyCodes || []);
      setNotice(`${data.created?.length || genCodesCount} código(s) de uso único (validade 2 anos) gerado(s)!`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao gerar códigos.');
    } finally {
      setGeneratingCodes(false);
    }
  };

  const handleDeleteCode = async (code: string) => {
    const resp = await fetch(`/api/billing?code=${encodeURIComponent(code)}`, { method: 'DELETE' });
    if (resp.ok) {
      setCourtesyCodes((prev) => prev.filter((c) => c.code !== code));
    }
  };

  const handleRedeemCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!redeemCodeInput.trim()) return;
    if (previewAsClient && !accountJwt) {
      setNotice('[Preview Cliente] Código validado visualmente!');
      return;
    }
    if (!accountJwt) return;
    setRedeemingCode(true);
    setError('');
    setNotice('');
    try {
      const resp = await fetch('/api/billing', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-account-jwt': accountJwt,
        },
        body: JSON.stringify({ action: 'redeem-code', code: redeemCodeInput.trim() }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        setError(data.error || 'Código inválido ou já utilizado.');
        return;
      }
      setNotice('Código promocional aplicado! Sua conta agora é Isenta (R$ 0,00 / Ilimitada).');
      setRedeemCodeInput('');
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao aplicar código.');
    } finally {
      setRedeemingCode(false);
    }
  };

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (previewAsClient && !accountJwt) {
      setNotice(
        '[Modo Preview Cliente] Simulação concluída! Para gerar cobrança real no Asaas, entre com uma conta de Cliente/Agência.'
      );
      return;
    }
    if (!accountJwt) return;
    if ((selectedBillingType === 'PIX' || selectedBillingType === 'BOLETO') && !cpfCnpj.trim()) {
      setError(
        selectedBillingType === 'PIX'
          ? 'Informe o CPF ou CNPJ para gerar a cobrança via Pix.'
          : 'Informe o CPF ou CNPJ para gerar o boleto bancário.'
      );
      return;
    }
    setSubscribing(true);
    setError('');
    setNotice('');
    try {
      const resp = await fetch('/api/billing', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-account-jwt': accountJwt,
        },
        body: JSON.stringify({
          action: 'subscribe',
          planId: selectedPlan,
          billingCycle: selectedCycle,
          billingType: selectedBillingType,
          cpfCnpj: selectedBillingType === 'CREDIT_CARD' ? undefined : cpfCnpj.trim() || undefined,
          phone: phone.trim(),
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        setError(data.error || 'Erro ao atualizar assinatura.');
        return;
      }
      setLatestInvoice(data.invoice || null);
      setNotice(
        data.warning ||
          'Assinatura atualizada no Asaas com sucesso! Use o Pix ou link da fatura abaixo.'
      );
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao processar assinatura.');
    } finally {
      setSubscribing(false);
    }
  };

  // ==============================================================
  // MODO ADMIN: FINANCEIRO GLOBAL + GESTÃO DE CONTAS / AGÊNCIAS
  // ==============================================================
  if (mode === 'admin') {
    return (
      <div className="flex-1 flex flex-col space-y-5 animate-in fade-in duration-300">
        {/* Banner Admin Isento + Status Asaas */}
        <div className="p-5 rounded-3xl border border-emerald-500/25 bg-slate-900/70 backdrop-blur-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <Crown className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold text-white">
                  Gerenciamento Financeiro &amp; Planos (Asaas)
                </h2>
                <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  Admin Isento • R$ 0,00 / Projetos Ilimitados
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Você cria projetos próprios ou de clientes sem custo. Clientes/agências pagam pelo
                plano escolhido + R$ 10/mês por projeto adicional acima da franquia.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`text-[11px] px-3 py-1.5 rounded-xl border font-medium ${
                asaasConfigured
                  ? 'bg-emerald-950/40 border-emerald-500/35 text-emerald-300'
                  : 'bg-amber-950/40 border-amber-500/35 text-amber-300'
              }`}
            >
              {asaasConfigured
                ? `Asaas Conectado (${asaasEnv})`
                : 'Asaas: adicione ASAAS_API_KEY no .env'}
            </span>
            <button
              type="button"
              onClick={() => setShowNewAccForm((v) => !v)}
              className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nova Conta / Agência</span>
            </button>
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Webhook Asaas Info */}
        <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="text-slate-400">
            Webhook para configurar no painel do <strong className="text-slate-200">Asaas</strong>{' '}
            (confirmação automática de Pix/Boleto/Cartão):
          </div>
          <div className="flex items-center gap-2">
            <code className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-blue-300 font-mono text-[11px]">
              https://api.automatas.tech/webhook/asaas
            </code>
            <button
              type="button"
              onClick={() => copyText('https://api.automatas.tech/webhook/asaas', 'asaas_wh')}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] flex items-center gap-1 cursor-pointer"
            >
              {copiedId === 'asaas_wh' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              <span>{copiedId === 'asaas_wh' ? 'Copiado' : 'Copiar'}</span>
            </button>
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

        {/* KPIs Financeiros */}
        {metrics && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/60">
              <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                <span>MRR (Mensal Recorrente)</span>
                <DollarSign className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-2xl font-bold text-emerald-300 font-mono">
                {formatBRL(metrics.mrr)}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                ARR projetado: {formatBRL(metrics.arr)}
              </div>
            </div>

            <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/60">
              <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                <span>Contas Pagantes / Isentas</span>
                <Users className="w-4 h-4 text-blue-400" />
              </div>
              <div className="text-2xl font-bold text-white font-mono">
                {metrics.payingActiveAccounts}{' '}
                <span className="text-sm text-slate-400 font-normal">
                  / {metrics.exemptAccounts} isentas
                </span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {metrics.overdueAccounts > 0
                  ? `${metrics.overdueAccounts} conta(s) em atraso`
                  : 'Nenhuma conta inadimplente'}
              </div>
            </div>

            <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/60">
              <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                <span>Projetos Extras Faturados</span>
                <TrendingUp className="w-4 h-4 text-fuchsia-400" />
              </div>
              <div className="text-2xl font-bold text-fuchsia-300 font-mono">
                +{metrics.extraProjectsTotal}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Adicional mensal: {formatBRL(metrics.extraProjectsRevenueMonthly)}
              </div>
            </div>

            <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/60">
              <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                <span>Seus Projetos Admin</span>
                <Layers className="w-4 h-4 text-amber-400" />
              </div>
              <div className="text-2xl font-bold text-white font-mono">
                {metrics.adminOwnProjects}
              </div>
              <div className="text-[11px] text-emerald-400/90 mt-0.5">
                Custo R$ 0,00 (Ilimitado)
              </div>
            </div>
          </div>
        )}

        {/* Tabela de Planos Vigentes (Referência rápida) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {plans.map((p) => (
            <div
              key={p.id}
              className={`p-4 rounded-2xl border ${
                p.highlighted
                  ? 'border-blue-500/40 bg-blue-950/20'
                  : 'border-slate-800 bg-slate-900/50'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white">{p.name}</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                  {p.includedProjects} projetos inclusos
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-xl font-bold text-white font-mono">
                  {formatBRL(p.monthlyPrice)}
                </span>
                <span className="text-[11px] text-slate-400">/mês</span>
                <span className="text-[11px] text-emerald-400 ml-auto">
                  Anual: {formatBRL(p.yearlyPrice)} ({formatBRL(p.yearlyMonthlyEquivalent)}/mês)
                </span>
              </div>
              <div className="text-[11px] text-slate-400 mt-1.5">
                Projeto extra: +{formatBRL(p.extraProjectMonthlyPrice)}/mês (ou +R$ 8/mês no anual)
              </div>
            </div>
          ))}
        </div>

        {/* Form Criar Conta/Agência pelo Admin */}
        {showNewAccForm && (
          <form
            onSubmit={handleAdminCreateAccount}
            className="p-5 rounded-3xl border border-blue-500/30 bg-slate-900/85 space-y-3"
          >
            <div className="text-xs font-bold text-blue-300 flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Cadastrar Nova Conta / Agência Revendedora
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={newAccName}
                onChange={(e) => setNewAccName(e.target.value)}
                placeholder="Nome da Agência / Cliente"
                className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-slate-100"
              />
              <input
                type="email"
                required
                value={newAccEmail}
                onChange={(e) => setNewAccEmail(e.target.value)}
                placeholder="E-mail de login"
                className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-slate-100"
              />
              <input
                type="password"
                required
                value={newAccPassword}
                onChange={(e) => setNewAccPassword(e.target.value)}
                placeholder="Senha inicial (mín. 4 chars)"
                className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-slate-100"
              />
              <input
                type="text"
                value={newAccCpf}
                onChange={(e) => setNewAccCpf(e.target.value)}
                placeholder="CPF ou CNPJ (opcional para Asaas)"
                className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-slate-100"
              />
              <select
                value={newAccPlan}
                onChange={(e) => setNewAccPlan(e.target.value as PlanId)}
                disabled={newAccExempt}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-slate-100"
              >
                <option value="whatsapp">API WhatsApp (R$ 20/mês • 3 projetos)</option>
                <option value="instagram">API Instagram (R$ 20/mês • 3 projetos)</option>
                <option value="omnichannel">Omnichannel Ambos (R$ 35/mês • 5 projetos)</option>
              </select>
              <select
                value={newAccCycle}
                onChange={(e) => setNewAccCycle(e.target.value as BillingCycle)}
                disabled={newAccExempt}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-slate-100"
              >
                <option value="MONTHLY">Ciclo Mensal</option>
                <option value="YEARLY">Ciclo Anual (20% OFF)</option>
              </select>
            </div>
            <div className="flex items-center justify-between flex-wrap gap-3 pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newAccExempt}
                  onChange={(e) => setNewAccExempt(e.target.checked)}
                  className="rounded border-slate-700"
                />
                <span>Conta Isenta / Cortesia (R$ 0,00 e projetos ilimitados)</span>
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewAccForm(false)}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 text-xs text-slate-300 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingAcc}
                  className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white cursor-pointer"
                >
                  {savingAcc ? 'Cadastrando...' : 'Criar Conta'}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Tabela de Contas / Assinantes */}
        <div className="rounded-3xl border border-slate-800 bg-slate-900/60 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-200 flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-400" />
              Contas &amp; Agências Cadastradas ({accounts.length})
            </span>
          </div>
          {accounts.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Nenhuma conta/agência cadastrada ainda. Clique em <strong>Nova Conta / Agência</strong>{' '}
              acima ou teste o autocadastro na tela de login.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Conta / E-mail</th>
                    <th className="px-4 py-3">Plano &amp; Ciclo</th>
                    <th className="px-4 py-3">Projetos</th>
                    <th className="px-4 py-3">Total Ciclo</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {accounts.map((acc) => (
                    <tr key={acc.id} className="hover:bg-slate-900/80">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-100">{acc.name}</div>
                        <div className="text-[11px] text-slate-400">{acc.email}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-slate-200 font-medium">{acc.billing.plan.name}</div>
                        <div className="text-[10px] text-slate-500">
                          {acc.isExempt
                            ? 'Cortesia Admin'
                            : acc.billingCycle === 'YEARLY'
                              ? 'Anual (-20%)'
                              : 'Mensal'}{' '}
                          • {acc.billingType}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono">
                        <span className="text-slate-100">{acc.billing.currentProjects}</span>
                        <span className="text-slate-500">
                          /{acc.isExempt ? '∞' : acc.billing.includedProjects}
                        </span>
                        {acc.billing.extraProjects > 0 && (
                          <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-fuchsia-500/15 text-fuchsia-300">
                            +{acc.billing.extraProjects} extra
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-emerald-300">
                        {acc.isExempt ? (
                          <span className="text-blue-300">Parceiro (R$ 0,00)</span>
                        ) : (
                          formatBRL(acc.billing.totalAmount)
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold ${statusBadge(
                            acc.subscriptionStatus
                          )}`}
                        >
                          {acc.isExempt ? 'PARCEIRO / ISENTO' : acc.subscriptionStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleToggleExempt(acc)}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200 cursor-pointer"
                        >
                          {acc.isExempt ? 'Remover Parceiro' : 'Marcar Parceiro'}
                        </button>
                        {!acc.isExempt && (
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(acc)}
                            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-300 cursor-pointer"
                          >
                            {acc.subscriptionStatus === 'paused' ? 'Ativar' : 'Pausar'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Tabela de Faturas Asaas */}
        <div className="rounded-3xl border border-slate-800 bg-slate-900/60 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-800">
            <span className="text-xs font-bold text-slate-200 flex items-center gap-2">
              <Receipt className="w-4 h-4 text-emerald-400" />
              Histórico de Faturas &amp; Cobranças ({invoices.length})
            </span>
          </div>
          {invoices.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              Nenhuma cobrança gerada ainda.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Conta</th>
                    <th className="px-4 py-3">Descrição</th>
                    <th className="px-4 py-3">Valor</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-900/80">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-200">
                          {inv.accountName || inv.accountId}
                        </div>
                        <div className="text-[10px] text-slate-500">{inv.accountEmail}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-300">
                        <div>{inv.description}</div>
                        <div className="text-[10px] text-slate-500">
                          Venc.: {inv.dueDate || '-'} • {inv.billingType}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-white">
                        {formatBRL(inv.totalAmount)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold ${statusBadge(
                            inv.status
                          )}`}
                        >
                          {inv.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        {inv.invoiceUrl && (
                          <a
                            href={inv.invoiceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600/20 text-blue-300 text-[11px]"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>Fatura</span>
                          </a>
                        )}
                        {inv.status !== 'RECEIVED' && inv.status !== 'CONFIRMED' && (
                          <button
                            type="button"
                            onClick={() => handleMarkPaid(inv.id)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 text-[11px] cursor-pointer"
                          >
                            Confirmar Pago
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Códigos Promocionais (Uso Único • Validade 2 Anos) */}
        <div className="rounded-3xl border border-slate-800 bg-slate-900/60 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs font-bold text-slate-200 flex items-center gap-2">
              <Ticket className="w-4 h-4 text-amber-400" />
              Códigos Promocionais ({courtesyCodes.length})
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              <input
                type="number"
                min={1}
                max={50}
                value={genCodesCount}
                onChange={(e) => setGenCodesCount(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
                className="w-16 bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs font-mono text-slate-100 text-center"
                title="Quantidade de códigos"
              />
              <input
                type="text"
                value={genCodesLabel}
                onChange={(e) => setGenCodesLabel(e.target.value)}
                placeholder="Rótulo (ex: Meta App Review)"
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100"
              />
              <button
                type="button"
                onClick={handleGenerateCodes}
                disabled={generatingCodes}
                className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{generatingCodes ? 'Gerando...' : 'Gerar (2 anos)'}</span>
              </button>
            </div>
          </div>

          {courtesyCodes.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              Nenhum código promocional gerado ainda.
            </div>
          ) : (
            <div className="overflow-x-auto max-h-[340px] overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-2.5">Código (Uso Único)</th>
                    <th className="px-4 py-2.5">Rótulo</th>
                    <th className="px-4 py-2.5">Validade</th>
                    <th className="px-4 py-2.5">Status / Uso</th>
                    <th className="px-4 py-2.5 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {courtesyCodes.map((c) => (
                    <tr key={c.code} className="hover:bg-slate-900/80">
                      <td className="px-4 py-2.5 font-mono font-bold text-amber-300">{c.code}</td>
                      <td className="px-4 py-2.5 text-slate-300">{c.label || '-'}</td>
                      <td className="px-4 py-2.5 text-slate-400">
                        {new Date(c.expiresAt).toLocaleDateString('pt-BR')}
                      </td>
                      <td className="px-4 py-2.5">
                        {c.status === 'active' ? (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold">
                            Disponível (0/1)
                          </span>
                        ) : (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
                            {c.status === 'used'
                              ? `Usado${c.usedByEmail ? ` (${c.usedByEmail})` : ''}`
                              : 'Expirado'}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right space-x-1.5">
                        <button
                          type="button"
                          onClick={() => copyText(c.code, `code_${c.code}`)}
                          className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] cursor-pointer"
                        >
                          {copiedId === `code_${c.code}` ? 'Copiado!' : 'Copiar'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCode(c.code)}
                          className="p-1 rounded-lg text-slate-500 hover:text-red-400 cursor-pointer"
                          title="Excluir código"
                        >
                          <Trash2 className="w-3.5 h-3.5 inline" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ==============================================================
  // MODO CLIENTE PROJETO JWT: ACOMPANHAMENTO DE CONTA & FATURAS
  // ==============================================================
  if (mode === 'client') {
    return (
      <div className="flex-1 flex flex-col space-y-5 animate-in fade-in duration-300">
        <div className="p-5 rounded-3xl border border-slate-800 bg-slate-900/70 backdrop-blur-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Financeiro &amp; Faturas da Conta</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Acompanhe o status do plano, faturas e boletos/Pix vinculados a este projeto.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer self-start"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {managedByAdmin || !myAccount ? (
          <div className="p-5 rounded-3xl border border-blue-500/30 bg-blue-950/20 text-xs text-slate-200 space-y-2">
            <div className="font-bold text-blue-300 flex items-center gap-2">
              <Crown className="w-4 h-4 text-amber-400" />
              Projeto Gerenciado Diretamente pela Automatas Tech
            </div>
            <p className="text-slate-400">
              Este projeto está vinculado diretamente à conta administrativa (sem cobrança
              recorrente individual no painel). Caso queira contratar uma conta própria de agência
              para gerenciar múltiplos projetos, confira os planos vigentes abaixo:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
              {plans.map((p) => (
                <div
                  key={p.id}
                  className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-1"
                >
                  <div className="font-bold text-white">{p.name}</div>
                  <div className="font-mono text-base font-bold text-emerald-300">
                    {formatBRL(p.monthlyPrice)}/mês
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {p.includedProjects} projetos inclusos • Anual {formatBRL(p.yearlyPrice)} (-20%)
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            <div className="p-5 rounded-3xl border border-slate-800 bg-slate-900/60 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <div className="text-[11px] text-slate-400">Conta Titular</div>
                <div className="text-sm font-bold text-white mt-0.5">{myAccount.name}</div>
                <div className="text-xs text-slate-400">{myAccount.email}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Plano &amp; Status</div>
                <div className="text-sm font-bold text-blue-300 mt-0.5">
                  {myAccount.billing.plan.name} (
                  {myAccount.billingCycle === 'YEARLY' ? 'Anual -20%' : 'Mensal'})
                </div>
                <span
                  className={`inline-block mt-1 text-[10px] px-2 py-0.5 rounded-full border font-semibold ${statusBadge(
                    myAccount.subscriptionStatus
                  )}`}
                >
                  {myAccount.subscriptionStatus}
                </span>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Valor do Ciclo</div>
                <div className="text-xl font-bold font-mono text-emerald-300 mt-0.5">
                  {myAccount.isExempt ? 'R$ 0,00' : formatBRL(myAccount.billing.totalAmount)}
                </div>
                <div className="text-[11px] text-slate-500">
                  Projetos ativos: {myAccount.billing.currentProjects}/
                  {myAccount.isExempt ? '∞' : myAccount.billing.includedProjects}
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-800 bg-slate-900/60 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-800">
                <span className="text-xs font-bold text-slate-200 flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-emerald-400" />
                  Faturas da Conta ({invoices.length})
                </span>
              </div>
              {invoices.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  Nenhuma fatura registrada ainda.
                </div>
              ) : (
                <div className="divide-y divide-slate-800/70">
                  {invoices.map((inv) => (
                    <div
                      key={inv.id}
                      className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-slate-200">{inv.description}</div>
                        <div className="text-[11px] text-slate-500">
                          Venc.: {inv.dueDate || '-'} • {inv.billingType}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-bold text-white">
                          {formatBRL(inv.totalAmount)}
                        </span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold ${statusBadge(
                            inv.status
                          )}`}
                        >
                          {inv.status}
                        </span>
                        {inv.invoiceUrl && (
                          <a
                            href={inv.invoiceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="px-2.5 py-1 rounded-lg bg-blue-600/20 text-blue-300 text-[11px] flex items-center gap-1"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>Abrir Fatura</span>
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    );
  }

  // ==============================================================
  // MODO AGÊNCIA / CLIENTE PAGANTE: MEU PLANO, CHECKOUT ASAAS & FATURAS
  // ==============================================================
  const activePlanObj = plans.find((p) => p.id === selectedPlan) || plans[0];
  const currentProjCount = myAccount?.billing.currentProjects || 0;
  const previewExtraCount =
    activePlanObj && activePlanObj.includedProjects < 9999
      ? Math.max(0, currentProjCount - activePlanObj.includedProjects)
      : 0;
  const previewBase = activePlanObj
    ? selectedCycle === 'YEARLY'
      ? activePlanObj.yearlyPrice
      : activePlanObj.monthlyPrice
    : 0;
  const previewExtraAmount = activePlanObj
    ? previewExtraCount *
      (selectedCycle === 'YEARLY'
        ? activePlanObj.extraProjectYearlyPrice
        : activePlanObj.extraProjectMonthlyPrice)
    : 0;
  const previewTotal = previewBase + previewExtraAmount;

  const categorizedPlans = plans.filter((p) => {
    if (p.id === 'admin_exempt') return false;
    const cat =
      p.category ||
      (p.supportsStacks
        ? 'stack'
        : p.channels.includes('fiscal') && (p.channels.includes('whatsapp') || p.channels.includes('instagram'))
          ? 'combo'
          : p.channels.includes('fiscal')
            ? 'fiscal'
            : 'social');
    return cat === planCategoryTab;
  });

  const categoryTabs: Array<{
    id: 'combo' | 'social' | 'fiscal' | 'stack';
    label: string;
    activeClass: string;
  }> = [
    {
      id: 'combo',
      label: 'Combos (Meta + Fiscal)',
      activeClass: 'bg-blue-600/20 text-blue-200 border-blue-500/50',
    },
    {
      id: 'social',
      label: 'WhatsApp & Instagram',
      activeClass: 'bg-emerald-600/20 text-emerald-200 border-emerald-500/50',
    },
    {
      id: 'fiscal',
      label: 'API Fiscal',
      activeClass: 'bg-amber-600/20 text-amber-200 border-amber-500/50',
    },
    {
      id: 'stack',
      label: 'Stacks / SaaS',
      activeClass: 'bg-violet-600/20 text-violet-200 border-violet-500/50',
    },
  ];

  const quotaPct =
    myAccount && !myAccount.isExempt && myAccount.billing.includedProjects < 9999
      ? Math.min(100, Math.round((myAccount.billing.currentProjects / Math.max(1, myAccount.billing.includedProjects)) * 100))
      : 0;

  return (
    <div className="flex-1 flex flex-col space-y-5 max-w-6xl mx-auto w-full animate-in fade-in duration-300">
      {/* Resumo da Assinatura Atual */}
      {myAccount && (
        <div className="p-5 rounded-2xl border border-zinc-800 bg-zinc-900/60 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-6 space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-bold text-white tracking-tight">
                Meu Financeiro &amp; Assinatura
              </h2>
              <span
                className={`text-[10px] px-2.5 py-0.5 rounded-full border font-semibold ${statusBadge(
                  myAccount.subscriptionStatus
                )}`}
              >
                {myAccount.isExempt ? 'ISENTO / CORTESIA' : myAccount.subscriptionStatus.toUpperCase()}
              </span>
            </div>
            <p className="text-xs text-zinc-400">
              Plano atual:{' '}
              <strong className="text-zinc-100">{myAccount.billing.plan.name}</strong>{' '}
              <span className="text-zinc-500">
                ({myAccount.billingCycle === 'YEARLY' ? 'Anual -20% OFF' : 'Mensal'})
              </span>
            </p>
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {myAccount.billing.allowedChannels.includes('whatsapp') && (
                <span className="text-[11px] px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                  <Smartphone className="w-3 h-3" /> WhatsApp
                </span>
              )}
              {myAccount.billing.allowedChannels.includes('instagram') && (
                <span className="text-[11px] px-2 py-0.5 rounded-md bg-fuchsia-500/10 text-fuchsia-300 border border-fuchsia-500/30 flex items-center gap-1">
                  <Instagram className="w-3 h-3" /> Instagram
                </span>
              )}
              {myAccount.billing.allowedChannels.includes('fiscal') && (
                <span className="text-[11px] px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                  <Receipt className="w-3 h-3" /> API Fiscal
                </span>
              )}
              {myAccount.billing.plan.supportsStacks && (
                <span className="text-[11px] px-2 py-0.5 rounded-md bg-violet-500/15 text-violet-200 border border-violet-500/35 flex items-center gap-1">
                  <Layers className="w-3 h-3" /> Stacks
                </span>
              )}
            </div>
          </div>

          <div className="lg:col-span-3 p-3.5 rounded-xl bg-zinc-950 border border-zinc-800/90 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-zinc-400">
              <span>Uso de Projetos</span>
              <span className="font-mono text-zinc-300">
                {myAccount.billing.currentProjects}/
                {myAccount.isExempt || myAccount.billing.includedProjects >= 9999
                  ? '∞'
                  : myAccount.billing.includedProjects}
              </span>
            </div>
            {!myAccount.isExempt && myAccount.billing.includedProjects < 9999 && (
              <div className="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    myAccount.billing.extraProjects > 0 ? 'bg-amber-400' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${quotaPct}%` }}
                />
              </div>
            )}
            {myAccount.billing.extraProjects > 0 ? (
              <div className="text-[11px] text-amber-300">
                +{myAccount.billing.extraProjects} extra(s) ({formatBRL(myAccount.billing.extraAmount)})
              </div>
            ) : (
              <div className="text-[11px] text-emerald-400">Dentro da franquia inclusa</div>
            )}
          </div>

          <div className="lg:col-span-3 p-3.5 rounded-xl bg-zinc-950 border border-zinc-800/90 space-y-1">
            <div className="text-[11px] text-zinc-400">
              Valor {myAccount.billingCycle === 'YEARLY' ? 'Anual' : 'Mensal'} Atual
            </div>
            <div className="text-xl font-bold text-emerald-300 font-mono">
              {myAccount.isExempt ? 'R$ 0,00' : formatBRL(myAccount.billing.totalAmount)}
            </div>
            <div className="text-[11px] text-zinc-500">
              {myAccount.isExempt
                ? 'Conta isenta pelo Administrador'
                : `Base ${formatBRL(myAccount.billing.baseAmount)} + Extras ${formatBRL(myAccount.billing.extraAmount)}`}
            </div>
          </div>
        </div>
      )}

      {/* Navegação por Abas do Financeiro */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-zinc-900 border border-zinc-800 text-xs">
          <button
            type="button"
            onClick={() => setFinanceTab('plans')}
            className={`px-3.5 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              financeTab === 'plans'
                ? 'bg-white text-zinc-950 shadow-sm'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Planos &amp; Upgrade</span>
          </button>
          <button
            type="button"
            onClick={() => setFinanceTab('invoices')}
            className={`px-3.5 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              financeTab === 'invoices'
                ? 'bg-white text-zinc-950 shadow-sm'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>Minhas Faturas</span>
            <span
              className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
                financeTab === 'invoices' ? 'bg-zinc-900 text-white' : 'bg-zinc-800 text-zinc-300'
              }`}
            >
              {invoices.length}
            </span>
          </button>
          {!myAccount?.isExempt && (
            <button
              type="button"
              onClick={() => setFinanceTab('coupon')}
              className={`px-3.5 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                financeTab === 'coupon'
                  ? 'bg-amber-400 text-zinc-950 shadow-sm'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Ticket className="w-3.5 h-3.5" />
              <span>Código Promocional</span>
            </button>
          )}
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

      {/* Box de Pagamento Pix / Fatura Recém-Gerada */}
      {latestInvoice && (
        <div className="p-5 rounded-2xl border border-emerald-500/40 bg-emerald-950/20 space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold text-emerald-300 flex items-center gap-2">
              <QrCode className="w-4 h-4" />
              Cobrança Gerada — {formatBRL(latestInvoice.totalAmount)} ({latestInvoice.billingType})
            </div>
            <button
              type="button"
              onClick={() => setLatestInvoice(null)}
              className="text-xs text-zinc-400 hover:text-white cursor-pointer"
            >
              Fechar
            </button>
          </div>
          <div className="flex flex-col sm:flex-row gap-4 items-center">
            {latestInvoice.pixQrCode && (
              <img
                src={`data:image/png;base64,${latestInvoice.pixQrCode}`}
                alt="QR Code Pix Asaas"
                className="w-36 h-36 rounded-2xl bg-white p-2"
              />
            )}
            <div className="flex-1 space-y-2 text-xs">
              <div className="text-zinc-200">{latestInvoice.description}</div>
              {latestInvoice.pixCopyPaste && (
                <div className="flex gap-2">
                  <input
                    type="text"
                    readOnly
                    value={latestInvoice.pixCopyPaste}
                    className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-1.5 font-mono text-[11px] text-emerald-300"
                  />
                  <button
                    type="button"
                    onClick={() => copyText(latestInvoice.pixCopyPaste!, 'pix_copy')}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    {copiedId === 'pix_copy' ? 'Copiado!' : 'Copiar Pix'}
                  </button>
                </div>
              )}
              {latestInvoice.invoiceUrl && (
                <a
                  href={latestInvoice.invoiceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Abrir Fatura / Pagar no Asaas</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ABA 1: PLANOS & UPGRADE (Separado por Categorias) */}
      {financeTab === 'plans' && (
        myAccount?.isExempt ? (
          <div className="p-8 rounded-2xl border border-blue-500/30 bg-blue-950/15 text-center space-y-2">
            <Crown className="w-6 h-6 text-blue-400 mx-auto" />
            <div className="text-sm font-bold text-white">Conta com Acesso Isento / Cortesia</div>
            <p className="text-xs text-zinc-400">
              Todos os recursos do Hub estão liberados sem cobrança nesta conta.
            </p>
          </div>
        ) : (
          <form
            onSubmit={handleSubscribe}
            className="p-5 md:p-6 rounded-2xl border border-zinc-800 bg-zinc-900/50 space-y-6"
          >
            {/* Cabeçalho: Categorias à esquerda + Toggle Mensal/Anual à direita */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-zinc-800/80">
              <div className="flex flex-wrap items-center gap-1.5">
                {categoryTabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPlanCategoryTab(tab.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                      planCategoryTab === tab.id
                        ? tab.activeClass
                        : 'bg-zinc-950/70 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-zinc-950 border border-zinc-800 self-start lg:self-auto shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedCycle('MONTHLY')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
                    selectedCycle === 'MONTHLY'
                      ? 'bg-zinc-800 text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Mensal
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCycle('YEARLY')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition ${
                    selectedCycle === 'YEARLY'
                      ? 'bg-emerald-600 text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <span>Anual</span>
                  <span className="text-[10px] font-mono px-1 rounded bg-black/25">-20%</span>
                </button>
              </div>
            </div>

            {/* Cards da Categoria Selecionada */}
            <div
              className={`grid grid-cols-1 ${
                categorizedPlans.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'
              } gap-4`}
            >
              {categorizedPlans.map((p) => {
                const isSelected = selectedPlan === p.id;
                const isCurrent = myAccount?.planId === p.id;
                const displayPrice =
                  selectedCycle === 'YEARLY' ? p.yearlyMonthlyEquivalent : p.monthlyPrice;
                const includedLabel =
                  p.includedProjects >= 9999
                    ? 'Projetos / CNPJs ilimitados'
                    : p.includedProjects === 1
                      ? '1 projeto incluso'
                      : `Até ${p.includedProjects} projetos inclusos`;

                return (
                  <div
                    key={p.id}
                    onClick={() => setSelectedPlan(p.id)}
                    className={`p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between space-y-4 ${
                      isSelected
                        ? 'border-blue-500 bg-blue-950/25 ring-1 ring-blue-500/40'
                        : 'border-zinc-800 bg-zinc-950/70 hover:border-zinc-700'
                    }`}
                  >
                    <div className="space-y-3">
                      {/* Canais + Badges */}
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex flex-wrap items-center gap-1">
                          {p.channels.includes('whatsapp') && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
                              WA
                            </span>
                          )}
                          {p.channels.includes('instagram') && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-fuchsia-500/10 text-fuchsia-300 border border-fuchsia-500/25">
                              IG
                            </span>
                          )}
                          {p.channels.includes('fiscal') && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/25">
                              Fiscal
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          {isCurrent && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 font-semibold">
                              Atual
                            </span>
                          )}
                          {p.highlighted && !isCurrent && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-300 border border-blue-500/35 font-semibold">
                              Mais Popular
                            </span>
                          )}
                        </div>
                      </div>

                      <div>
                        <div className="text-sm font-bold text-white">{p.name}</div>
                        <p className="text-[11px] text-zinc-400 mt-1 leading-relaxed">{p.tagline}</p>
                      </div>

                      <div>
                        <div className="flex items-baseline gap-1">
                          <span className="text-2xl font-extrabold text-white font-mono">
                            {formatBRL(displayPrice)}
                          </span>
                          <span className="text-xs text-zinc-400">/mês</span>
                        </div>
                        {selectedCycle === 'YEARLY' && (
                          <div className="text-[11px] text-emerald-400 font-mono mt-0.5">
                            {formatBRL(p.yearlyPrice)}/ano (-20%)
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-zinc-800/80 space-y-1.5 text-[11px] text-zinc-300">
                      <div className="flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>{includedLabel}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-zinc-400">
                        <Plus className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                        <span>
                          {p.extraProjectMonthlyPrice === 0
                            ? 'Sem taxa por CNPJ/projeto extra'
                            : `Extra: ${
                                selectedCycle === 'YEARLY'
                                  ? `+${formatBRL(p.extraProjectYearlyPrice / 12)}/mês`
                                  : `+${formatBRL(p.extraProjectMonthlyPrice)}/mês`
                              }`}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bloco de Checkout Asaas */}
            <div className="p-4 md:p-5 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-zinc-200">
                  Plano selecionado:{' '}
                  <strong className="text-white">{activePlanObj?.name || selectedPlan}</strong>
                </span>
                <span className="text-[11px] text-zinc-500">
                  Cobrança segura via Asaas ({asaasEnv})
                </span>
              </div>

              <div
                className={`grid grid-cols-1 ${
                  selectedBillingType === 'CREDIT_CARD' ? 'md:grid-cols-2' : 'md:grid-cols-3'
                } gap-3`}
              >
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">
                    Forma de Pagamento
                  </label>
                  <select
                    value={selectedBillingType}
                    onChange={(e) => setSelectedBillingType(e.target.value as BillingType)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-blue-500"
                  >
                    <option value="PIX">Pix (Aprovação Imediata)</option>
                    <option value="BOLETO">Boleto Bancário</option>
                    <option value="CREDIT_CARD">Cartão de Crédito</option>
                  </select>
                </div>
                {selectedBillingType !== 'CREDIT_CARD' && (
                  <div>
                    <label className="block text-[11px] text-zinc-400 mb-1">
                      CPF ou CNPJ ({selectedBillingType === 'PIX' ? 'obrigatório Pix' : 'obrigatório Boleto'})
                    </label>
                    <input
                      type="text"
                      required
                      value={cpfCnpj}
                      onChange={(e) => setCpfCnpj(e.target.value)}
                      placeholder="Somente números"
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">
                    WhatsApp / Telefone (opcional)
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+55 (11) 99999-9999"
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-zinc-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-zinc-300">
                  Total ({selectedCycle === 'YEARLY' ? 'Anual' : 'Mensal'}):{' '}
                  <strong className="text-emerald-300 font-mono text-base ml-1">
                    {formatBRL(previewTotal)}
                  </strong>
                  {previewExtraCount > 0 && (
                    <span className="text-[11px] text-amber-300 ml-2">
                      (inclui {previewExtraCount} extra(s))
                    </span>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={subscribing}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>
                    {subscribing ? 'Gerando no Asaas...' : 'Confirmar Plano & Gerar Cobrança'}
                  </span>
                </button>
              </div>
            </div>
          </form>
        )
      )}

      {/* ABA 2: MINHAS FATURAS */}
      {financeTab === 'invoices' && (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-zinc-800 flex items-center justify-between">
            <span className="text-xs font-bold text-zinc-200 flex items-center gap-2">
              <Receipt className="w-4 h-4 text-emerald-400" />
              Histórico de Faturas ({invoices.length})
            </span>
          </div>
          {invoices.length === 0 ? (
            <div className="p-10 text-center text-xs text-zinc-500">
              Nenhuma fatura gerada ainda. Escolha um plano na aba <strong>Planos &amp; Upgrade</strong> para ativar sua assinatura.
            </div>
          ) : (
            <div className="divide-y divide-zinc-800/70">
              {invoices.map((inv) => (
                <div
                  key={inv.id}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs hover:bg-zinc-900/80 transition"
                >
                  <div>
                    <div className="font-semibold text-zinc-100">{inv.description}</div>
                    <div className="text-[11px] text-zinc-500 mt-0.5">
                      Vencimento: {inv.dueDate || '-'} • {inv.billingType}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-white">
                      {formatBRL(inv.totalAmount)}
                    </span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold ${statusBadge(
                        inv.status
                      )}`}
                    >
                      {inv.status}
                    </span>
                    {inv.invoiceUrl && (
                      <a
                        href={inv.invoiceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 text-[11px] flex items-center gap-1"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Pagar</span>
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ABA 3: CÓDIGO PROMOCIONAL */}
      {financeTab === 'coupon' && !myAccount?.isExempt && (
        <form
          onSubmit={handleRedeemCode}
          className="p-6 rounded-2xl border border-amber-500/30 bg-amber-950/15 space-y-4 max-w-xl"
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-400 shrink-0">
              <Ticket className="w-4 h-4" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-white">Resgatar Código Promocional</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Insira um código válido para ativar acesso isento/cortesia na sua conta sem necessidade de cobrança.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={redeemCodeInput}
              onChange={(e) => setRedeemCodeInput(e.target.value.toUpperCase())}
              placeholder="Ex: AUT-XXXX-XXXX"
              className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs font-mono text-amber-300 focus:outline-none focus:border-amber-500"
            />
            <button
              type="submit"
              disabled={redeemingCode}
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-xs font-bold text-zinc-950 cursor-pointer transition"
            >
              {redeemingCode ? 'Aplicando...' : 'Aplicar Código'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
