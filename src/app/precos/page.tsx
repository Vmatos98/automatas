'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bot,
  CheckCircle2,
  Instagram,
  Layers,
  MessageSquare,
  Receipt,
  ShieldCheck,
  Sparkles,
  Ticket,
} from 'lucide-react';
import {
  BillingCycle,
  CHANNEL_META,
  COMPARISON_ROWS,
  HubChannel,
  PlanCatalogItem,
  PlanCategory,
  PLANS_CATALOG,
  PRICING_FAQ,
} from '@/lib/plans';

type PricingFilter = 'all' | PlanCategory;

function ChannelIcon({ channel }: { channel: HubChannel }) {
  if (channel === 'whatsapp') return <MessageSquare className="w-3 h-3" />;
  if (channel === 'instagram') return <Instagram className="w-3 h-3" />;
  return <Receipt className="w-3 h-3" />;
}

function PlanCard({
  plan,
  billingCycle,
}: {
  plan: PlanCatalogItem;
  billingCycle: BillingCycle;
}) {
  const price = billingCycle === 'YEARLY' ? plan.yearlyMonthly : plan.monthly;
  const accentBorder = plan.highlight
    ? plan.category === 'stack'
      ? 'border-violet-500/60 bg-zinc-900'
      : plan.category === 'fiscal'
        ? 'border-amber-500/60 bg-zinc-900'
        : 'border-blue-500/60 bg-zinc-900'
    : 'border-zinc-800 bg-zinc-900/40 hover:border-zinc-700';

  const badgeStyle =
    plan.category === 'stack'
      ? 'bg-violet-500/15 text-violet-300 border-violet-500/30'
      : plan.category === 'fiscal'
        ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
        : plan.category === 'combo'
          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
          : 'bg-blue-500/15 text-blue-300 border-blue-500/30';

  const checkColor =
    plan.category === 'stack'
      ? 'text-violet-400'
      : plan.category === 'fiscal'
        ? 'text-amber-400'
        : 'text-emerald-400';

  const ctaStyle = plan.highlight
    ? plan.category === 'stack'
      ? 'bg-violet-600 hover:bg-violet-500 text-white'
      : plan.category === 'fiscal'
        ? 'bg-amber-500 hover:bg-amber-400 text-zinc-950'
        : 'bg-blue-600 hover:bg-blue-500 text-white'
    : 'bg-zinc-950 hover:bg-zinc-800 text-zinc-200 border border-zinc-800';

  return (
    <div
      className={`p-6 rounded-2xl border transition-colors flex flex-col justify-between gap-6 ${accentBorder}`}
    >
      <div className="space-y-4">
        {/* Canais inclusos + Badge */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {plan.channels.map((ch) => (
              <span
                key={ch}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-mono font-medium ${CHANNEL_META[ch].badgeClass}`}
              >
                <ChannelIcon channel={ch} />
                <span>{CHANNEL_META[ch].shortLabel}</span>
              </span>
            ))}
          </div>
          {plan.badge && (
            <span
              className={`text-[10px] font-mono px-2 py-0.5 rounded-md border ${badgeStyle}`}
            >
              {plan.badge}
            </span>
          )}
        </div>

        {/* Nome e descrição */}
        <div>
          <h3 className="text-lg font-bold text-white tracking-tight">{plan.name}</h3>
          <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{plan.tagline}</p>
        </div>

        {/* Preço */}
        <div className="space-y-1">
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-extrabold text-white font-mono tabular-nums">
              R$ {price}
            </span>
            <span className="text-xs text-zinc-400">/mês</span>
            {billingCycle === 'YEARLY' && (
              <span className="ml-1.5 text-[11px] font-mono text-zinc-500 line-through">
                R$ {plan.monthly}
              </span>
            )}
          </div>
          {billingCycle === 'YEARLY' && (
            <div className="text-[11px] text-emerald-400 font-mono">
              Cobrança anual de R$ {plan.yearlyTotal} (-20%)
            </div>
          )}
          {plan.savingsNote && (
            <div className="text-[11px] text-blue-300/90 pt-0.5">{plan.savingsNote}</div>
          )}
        </div>

        {/* Franquia / Limites */}
        <div className="p-3 rounded-xl bg-zinc-950/80 border border-zinc-800/80 space-y-1 text-xs">
          <div className="font-semibold text-zinc-100">{plan.quotaPrimary}</div>
          <div className="text-zinc-400">{plan.quotaSecondary}</div>
          <div className="text-[11px] text-zinc-500 pt-0.5">{plan.extraRule}</div>
        </div>

        {/* Recursos */}
        <ul className="space-y-2.5 pt-1 text-xs text-zinc-300">
          {plan.features.map((feat) => (
            <li key={feat} className="flex items-start gap-2">
              <CheckCircle2 className={`w-4 h-4 shrink-0 mt-0.5 ${checkColor}`} />
              <span>{feat}</span>
            </li>
          ))}
        </ul>
      </div>

      <Link
        href={`/app?plan=${plan.id}&cycle=${billingCycle}`}
        className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-center transition-all active:scale-[0.98] inline-flex items-center justify-center gap-1.5 ${ctaStyle}`}
      >
        <span>{plan.ctaLabel}</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </Link>
    </div>
  );
}

export default function PrecosPage() {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('MONTHLY');
  const [activeFilter, setActiveFilter] = useState<PricingFilter>('all');

  const comboPlans = PLANS_CATALOG.filter((p) => p.category === 'combo');
  const socialPlans = PLANS_CATALOG.filter((p) => p.category === 'social');
  const fiscalPlans = PLANS_CATALOG.filter((p) => p.category === 'fiscal');
  const stackPlans = PLANS_CATALOG.filter((p) => p.category === 'stack');

  const filterTabs: { id: PricingFilter; label: string; count: number; badge?: string }[] = [
    { id: 'all', label: 'Todos os planos', count: PLANS_CATALOG.length },
    { id: 'combo', label: 'Combos (Meta + Fiscal)', count: comboPlans.length, badge: 'Mais vantajoso' },
    { id: 'social', label: 'WhatsApp & Instagram', count: socialPlans.length },
    { id: 'fiscal', label: 'API Fiscal', count: fiscalPlans.length },
    { id: 'stack', label: 'Stacks / SaaS', count: stackPlans.length, badge: 'Multi-Tenant' },
  ];

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans">
      {/* Navbar */}
      <header className="sticky top-0 z-50 bg-zinc-950/90 backdrop-blur-md border-b border-zinc-800/80">
        <div className="max-w-6xl mx-auto px-6 py-3.5 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight"
          >
            <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center">
              <Bot className="w-4 h-4 text-blue-500" />
            </div>
            <span>
              automatas<span className="text-blue-500">.tech</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-zinc-400">
            <Link href="/" className="hover:text-white transition-colors inline-flex items-center gap-1">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Início</span>
            </Link>
            <Link href="/#hub" className="hover:text-white transition-colors">
              O que o Hub oferece
            </Link>
            <span className="text-white font-semibold">Preços</span>
            <Link href="/guia" className="hover:text-white transition-colors">
              Docs API
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/guia"
              className="hidden sm:inline-flex px-3.5 py-2 rounded-lg text-xs font-medium text-zinc-300 hover:text-white hover:bg-zinc-900 border border-transparent hover:border-zinc-800 transition-all items-center gap-1.5"
            >
              <BookOpen className="w-3.5 h-3.5 text-zinc-400" />
              <span>Docs API</span>
            </Link>
            <Link
              href="/app"
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-white text-zinc-950 hover:bg-zinc-200 transition-all active:scale-[0.98]"
            >
              Acessar Hub
            </Link>
          </div>
        </div>
      </header>

      {/* Hero de Preços */}
      <section className="pt-16 pb-12 border-b border-zinc-900">
        <div className="max-w-6xl mx-auto px-6 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-blue-400">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Planos &amp; Combos • Automatas Hub</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-[-0.03em] text-white leading-[1.08]">
                WhatsApp, Instagram e API Fiscal sob um único plano.
              </h1>
              <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
                Contrate apenas o módulo que precisa hoje ou economize combinando Mensageria Meta + Emissão Fiscal no mesmo painel. Sem bloqueio de caixa e com upgrade imediato.
              </p>
            </div>

            {/* Toggle Mensal / Anual único */}
            <div className="flex flex-col items-start lg:items-end gap-2 shrink-0">
              <div className="flex items-center gap-1 p-1 rounded-xl bg-zinc-900 border border-zinc-800">
                <button
                  type="button"
                  onClick={() => setBillingCycle('MONTHLY')}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    billingCycle === 'MONTHLY'
                      ? 'bg-zinc-800 text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Mensal
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('YEARLY')}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                    billingCycle === 'YEARLY'
                      ? 'bg-emerald-600 text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <span>Anual</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/20">
                    -20%
                  </span>
                </button>
              </div>
              <span className="text-[11px] text-zinc-500">
                Pix, Boleto ou Cartão via Asaas • Código Promocional disponível no painel
              </span>
            </div>
          </div>

          {/* Filtros de Categoria */}
          <div className="flex flex-wrap items-center gap-2 pt-2">
            {filterTabs.map((tab) => {
              const isActive = activeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveFilter(tab.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold border transition flex items-center gap-2 cursor-pointer ${
                    isActive
                      ? 'bg-white text-zinc-950 border-white'
                      : 'bg-zinc-900/60 border-zinc-800 text-zinc-300 hover:border-zinc-700 hover:text-white'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.badge && (
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                        isActive
                          ? 'bg-zinc-900 text-zinc-100'
                          : 'bg-zinc-950 text-zinc-400'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Catálogo de Planos */}
      <main className="py-16 space-y-20">
        {/* 1. Combos (WhatsApp + Instagram + Fiscal) */}
        {(activeFilter === 'all' || activeFilter === 'combo') && (
          <section className="max-w-6xl mx-auto px-6 space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-emerald-400">
                  <Layers className="w-3.5 h-3.5" />
                  <span>Combos Unificados • WhatsApp + Instagram + Fiscal</span>
                </div>
                <h2 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
                  Os 3 módulos integrados com desconto
                </h2>
                <p className="text-sm text-zinc-400 max-w-2xl">
                  Emita NF-e, NFC-e ou NFS-e e envie o DANFE/DANFSe PDF direto no WhatsApp do cliente usando o mesmo painel, a mesma API Key e webhooks padronizados.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {comboPlans.map((plan) => (
                <PlanCard key={plan.id} plan={plan} billingCycle={billingCycle} />
              ))}
            </div>
          </section>
        )}

        {/* 2. Planos Avulsos — Mensageria Meta (WhatsApp & Instagram) */}
        {(activeFilter === 'all' || activeFilter === 'social') && (
          <section className="max-w-6xl mx-auto px-6 space-y-6">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-blue-400">
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Mensageria Oficial Meta • Bridge API</span>
              </div>
              <h2 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
                WhatsApp Cloud &amp; Instagram API
              </h2>
              <p className="text-sm text-zinc-400 max-w-2xl">
                Para quem precisa apenas dos canais oficiais da Meta com Embedded Signup, Coexistência, upload de mídia até 5 MB e Webhooks assinados.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {socialPlans.map((plan) => (
                <PlanCard key={plan.id} plan={plan} billingCycle={billingCycle} />
              ))}
            </div>
          </section>
        )}

        {/* 3. Planos Avulsos — API Fiscal */}
        {(activeFilter === 'all' || activeFilter === 'fiscal') && (
          <section className="max-w-6xl mx-auto px-6 space-y-6">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-amber-400">
                <Receipt className="w-3.5 h-3.5" />
                <span>Automatas Fiscal API • NF-e, NFC-e, NFS-e Nacional &amp; IBS/CBS</span>
              </div>
              <h2 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
                Somente API Fiscal
              </h2>
              <p className="text-sm text-zinc-400 max-w-2xl">
                Motor fiscal próprio em .NET 8 via REST/JSON com Cofre AES-256-GCM para Certificado A1, geração nativa de DANFE/DANFCE/DANFSe e guarda de XML por 5 anos.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {fiscalPlans.map((plan) => (
                <PlanCard key={plan.id} plan={plan} billingCycle={billingCycle} />
              ))}
            </div>
          </section>
        )}

        {/* 4. Stacks Multi-Tenant (Para SaaS e Software Houses) */}
        {(activeFilter === 'all' || activeFilter === 'stack') && (
          <section className="max-w-6xl mx-auto px-6 space-y-6">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-violet-400">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Stacks Multi-Tenant • Sob Demanda para SaaS</span>
              </div>
              <h2 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
                Para plataformas com dezenas ou centenas de clientes
              </h2>
              <p className="text-sm text-zinc-400 max-w-2xl">
                Uma única API Key Master e um único Webhook com roteamento automático por{' '}
                <code className="text-violet-300">X-Automatas-Tenant-Id</code>. Provisione clientes sob demanda e escale sem taxa por CNPJ adicional nas Stacks Fiscais.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {stackPlans.map((plan) => (
                <PlanCard key={plan.id} plan={plan} billingCycle={billingCycle} />
              ))}
            </div>
          </section>
        )}

        {/* Bloco Enterprise + Sem bloqueio de caixa */}
        <section className="max-w-6xl mx-auto px-6">
          <div className="rounded-2xl bg-zinc-900/60 border border-zinc-800 p-6 md:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-zinc-400">
                <Ticket className="w-3.5 h-3.5 text-amber-400" />
                <span>Enterprise &amp; Alto Volume</span>
              </div>
              <h3 className="text-xl font-bold text-white">
                Mais de 10.000 notas/mês, instância dedicada ou SLA personalizado?
              </h3>
              <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                Seu caixa nunca para por franquia atingida (excedentes são cobrados sob demanda). Para software houses, ERPs e grandes operações, montamos pacotes dedicados com tabela regressiva de notas e tenants.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/#contato"
                className="px-5 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-zinc-950 text-xs font-semibold transition-all active:scale-[0.98]"
              >
                Cotar Volume Enterprise
              </Link>
              <Link
                href="/app"
                className="px-5 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 text-xs font-semibold transition-colors"
              >
                Usar Código Promocional
              </Link>
            </div>
          </div>
        </section>

        {/* Tabela Comparativa Rápida */}
        <section className="max-w-6xl mx-auto px-6 space-y-6">
          <div className="space-y-1">
            <div className="text-xs font-mono uppercase tracking-wider text-zinc-500">
              Comparativo Rápido
            </div>
            <h2 className="text-2xl font-bold text-white tracking-tight">
              O que muda entre cada linha de planos
            </h2>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[640px]">
              <thead>
                <tr className="border-b border-zinc-800 text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                  <th className="py-3.5 px-5">Recurso</th>
                  <th className="py-3.5 px-4">Social (Meta)</th>
                  <th className="py-3.5 px-4">API Fiscal</th>
                  <th className="py-3.5 px-4 text-emerald-300">Combos</th>
                  <th className="py-3.5 px-4 text-violet-300">Stacks SaaS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70 text-xs">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature} className="hover:bg-zinc-900/60 transition-colors">
                    <td className="py-3.5 px-5 font-medium text-zinc-200">{row.feature}</td>
                    <td className="py-3.5 px-4 text-zinc-400">{row.social}</td>
                    <td className="py-3.5 px-4 text-zinc-400">{row.fiscal}</td>
                    <td className="py-3.5 px-4 text-emerald-300 font-medium">{row.combo}</td>
                    <td className="py-3.5 px-4 text-violet-300 font-medium">{row.stack}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* FAQ */}
        <section className="max-w-6xl mx-auto px-6 space-y-6">
          <div className="space-y-1">
            <div className="text-xs font-mono uppercase tracking-wider text-zinc-500">
              Dúvidas Frequentes
            </div>
            <h2 className="text-2xl font-bold text-white tracking-tight">
              Regras claras, sem surpresas na fatura
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {PRICING_FAQ.map((item) => (
              <div
                key={item.q}
                className="p-6 rounded-2xl bg-zinc-900/40 border border-zinc-800 space-y-2"
              >
                <h3 className="text-sm font-bold text-white">{item.q}</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="py-10 border-t border-zinc-900">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <div className="flex items-center gap-2 font-semibold text-zinc-300">
            <Bot className="w-4 h-4 text-blue-500" />
            <span>automatas.tech</span>
            <span className="text-zinc-600 font-normal">
              © {new Date().getFullYear()}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5">
            <Link href="/" className="hover:text-zinc-300 transition-colors">
              Início
            </Link>
            <Link href="/privacidade" className="hover:text-zinc-300 transition-colors">
              Privacidade
            </Link>
            <Link href="/termos" className="hover:text-zinc-300 transition-colors">
              Termos
            </Link>
            <Link href="/exclusao-dados" className="hover:text-zinc-300 transition-colors">
              Exclusão de Dados
            </Link>
            <Link href="/guia" className="hover:text-zinc-300 transition-colors">
              Guia API
            </Link>
            <Link href="/app" className="text-blue-400 hover:text-blue-300 font-semibold">
              Painel do Cliente
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
