export type HubChannel = 'whatsapp' | 'instagram' | 'fiscal';
export type PlanCategory = 'combo' | 'social' | 'fiscal' | 'stack';
export type BillingCycle = 'MONTHLY' | 'YEARLY';

export type CommercialPlanId =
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
  | 'stack_full';

export interface PlanCatalogItem {
  id: CommercialPlanId;
  name: string;
  tagline: string;
  category: PlanCategory;
  channels: HubChannel[];
  supportsStacks?: boolean;
  badge?: string;
  highlight?: boolean;
  monthly: number;
  yearlyMonthly: number;
  yearlyTotal: number;
  quotaPrimary: string;
  quotaSecondary: string;
  extraRule: string;
  savingsNote?: string;
  features: string[];
  ctaLabel: string;
}

export const CHANNEL_META: Record<
  HubChannel,
  { label: string; shortLabel: string; badgeClass: string }
> = {
  whatsapp: {
    label: 'WhatsApp Cloud',
    shortLabel: 'WhatsApp',
    badgeClass: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
  },
  instagram: {
    label: 'Instagram API',
    shortLabel: 'Instagram',
    badgeClass: 'bg-fuchsia-500/10 text-fuchsia-300 border-fuchsia-500/30',
  },
  fiscal: {
    label: 'API Fiscal',
    shortLabel: 'Fiscal',
    badgeClass: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
  },
};

export const PLANS_CATALOG: PlanCatalogItem[] = [
  // COMBOS (Meta + Fiscal)
  {
    id: 'combo_lite',
    name: 'Combo Hub Lite',
    tagline: 'Plano individual completo para 1 operação: WhatsApp, Instagram e API Fiscal.',
    category: 'combo',
    channels: ['whatsapp', 'instagram', 'fiscal'],
    badge: 'Individual',
    monthly: 49,
    yearlyMonthly: 39,
    yearlyTotal: 468,
    quotaPrimary: 'Até 2 WhatsApp + 1 Instagram + 200 notas/mês',
    quotaSecondary: '1 projeto • 1 CNPJ incluso',
    extraRule: 'Número WhatsApp ou projeto/CNPJ extra +R$ 15/mês (R$ 12 anual) • R$ 0,09/nota excedente',
    savingsNote: 'Layout direto simplificado para operação própria',
    features: [
      'Até 2 números WhatsApp Business Cloud + Coexistência (adicional por número extra)',
      '1 conta Instagram Business (Direct, comentários e Reels)',
      '200 notas/mês (NF-e 55, NFC-e 65 e NFS-e Padrão Nacional IBS/CBS)',
      'Envie DANFE / DANFSe PDF direto no WhatsApp no mesmo painel',
      'Cofre AES-256-GCM para Certificado A1 + guarda XML 5 anos',
    ],
    ctaLabel: 'Começar com Combo Lite',
  },
  {
    id: 'combo_start',
    name: 'Combo Hub Start',
    tagline: 'WhatsApp + Instagram + API Fiscal no mesmo painel com desconto.',
    category: 'combo',
    channels: ['whatsapp', 'instagram', 'fiscal'],
    badge: 'Economize R$ 15/mês',
    monthly: 69,
    yearlyMonthly: 55,
    yearlyTotal: 660,
    quotaPrimary: 'WhatsApp + Instagram + 300 notas/mês',
    quotaSecondary: 'Até 3 projetos • 1 CNPJ incluso',
    extraRule: 'Projeto/CNPJ extra +R$ 15/mês (R$ 12 anual) • R$ 0,08/nota excedente',
    savingsNote: 'Omnichannel (R$ 35) + Fiscal Start (R$ 49) = R$ 84 separados',
    features: [
      'WhatsApp Cloud API + Coexistência + Instagram Graph API',
      'NF-e (55), NFC-e (65) e NFS-e Padrão Nacional (IBS/CBS)',
      'Envie DANFE / DANFSe PDF direto no WhatsApp pela mesma conta',
      'Cofre AES-256-GCM de Certificado A1 + guarda XML 5 anos',
      'Webhooks assinados (HMAC-SHA256) em tempo real',
    ],
    ctaLabel: 'Começar com Combo Start',
  },
  {
    id: 'combo_pro',
    name: 'Combo Hub Pro',
    tagline: 'Operação completa para empresas, ERPs e agências com alto volume.',
    category: 'combo',
    channels: ['whatsapp', 'instagram', 'fiscal'],
    badge: 'Mais escolhido',
    highlight: true,
    monthly: 129,
    yearlyMonthly: 103,
    yearlyTotal: 1236,
    quotaPrimary: 'Omnichannel + 1.500 notas/mês + DF-e',
    quotaSecondary: 'Até 5 projetos • Até 5 CNPJs inclusos',
    extraRule: 'Projeto/CNPJ extra +R$ 15/mês (R$ 12 anual) • R$ 0,05/nota excedente',
    savingsNote: 'Omnichannel (R$ 35) + Fiscal Pro (R$ 119) = R$ 154 separados (economize R$ 25/mês)',
    features: [
      'Tudo do Combo Start + Distribuição DF-e (XML de compras SEFAZ)',
      'Até 5 projetos e 5 CNPJs independentes no mesmo seletor',
      'Idempotência nativa para PDVs offline-first + Calculadora IBS/CBS',
      'Cancelamento, Carta de Correção (CC-e), Inutilização e Consulta SEFAZ',
      'Painel unificado para gerenciar mensageria e emissão fiscal',
    ],
    ctaLabel: 'Escolher Combo Pro',
  },

  // SOCIAL (Meta)
  {
    id: 'whatsapp',
    name: 'API WhatsApp',
    tagline: 'Conexão oficial WhatsApp Business Cloud API via Embedded Signup.',
    category: 'social',
    channels: ['whatsapp'],
    monthly: 20,
    yearlyMonthly: 16,
    yearlyTotal: 192,
    quotaPrimary: 'WhatsApp Business Cloud + Coexistência',
    quotaSecondary: 'Até 3 projetos inclusos',
    extraRule: 'Projeto extra +R$ 10/mês (R$ 8 anual)',
    features: [
      'Embedded Signup oficial no seu domínio via Login JWT',
      'Envio de texto, mídia (até 5 MB direto ou link) e templates',
      'Webhook assinado (HMAC-SHA256) com status em tempo real',
    ],
    ctaLabel: 'Assinar API WhatsApp',
  },
  {
    id: 'instagram',
    name: 'API Instagram',
    tagline: 'Automação oficial para contas Instagram Business e Creator.',
    category: 'social',
    channels: ['instagram'],
    monthly: 20,
    yearlyMonthly: 16,
    yearlyTotal: 192,
    quotaPrimary: 'Instagram Graph API + Login Unificado',
    quotaSecondary: 'Até 3 projetos inclusos',
    extraRule: 'Projeto extra +R$ 10/mês (R$ 8 anual)',
    features: [
      'Login Unificado oficial para contas profissionais',
      'Direct (DM), resposta automática a comentários e Reels',
      'Consulta de Insights e Webhook de eventos em tempo real',
    ],
    ctaLabel: 'Assinar API Instagram',
  },
  {
    id: 'omnichannel',
    name: 'Omnichannel (Meta)',
    tagline: 'WhatsApp Cloud e Instagram API juntos com mais projetos inclusos.',
    category: 'social',
    channels: ['whatsapp', 'instagram'],
    badge: 'Melhor Social',
    highlight: true,
    monthly: 35,
    yearlyMonthly: 28,
    yearlyTotal: 336,
    quotaPrimary: 'WhatsApp Cloud + Instagram API',
    quotaSecondary: 'Até 5 projetos inclusos',
    extraRule: 'Projeto extra +R$ 10/mês (R$ 8 anual)',
    savingsNote: 'Economize R$ 5/mês + ganhe 2 projetos extras',
    features: [
      'WhatsApp Cloud API + Instagram API integrados no mesmo Hub',
      'Até 5 projetos independentes para agências e operações',
      'API Keys dedicadas e Webhooks HMAC-SHA256 por projeto',
    ],
    ctaLabel: 'Assinar Omnichannel',
  },

  // FISCAL (Avulso)
  {
    id: 'fiscal_start',
    name: 'Fiscal Start',
    tagline: 'Emissão fiscal via REST/JSON para operações de comércio e serviços.',
    category: 'fiscal',
    channels: ['fiscal'],
    monthly: 49,
    yearlyMonthly: 39,
    yearlyTotal: 468,
    quotaPrimary: '300 notas/mês (NF-e, NFC-e, NFS-e)',
    quotaSecondary: '1 CNPJ incluso',
    extraRule: 'CNPJ adicional +R$ 19/mês (R$ 15 anual) • R$ 0,08/nota excedente',
    features: [
      'NF-e (55), NFC-e (65) e NFS-e Padrão Nacional + WebISS',
      'Já adaptado à Reforma Tributária (IBS/CBS e cClassTrib)',
      'DANFE A4, DANFCE 80mm (QR Code) e DANFSe em PDF',
      'Cofre AES-256-GCM para Certificado A1 + guarda XML 5 anos',
    ],
    ctaLabel: 'Assinar Fiscal Start',
  },
  {
    id: 'fiscal_pro',
    name: 'Fiscal Pro',
    tagline: 'Para PDVs, ERPs e operações multi-CNPJ com captura de XMLs de compra.',
    category: 'fiscal',
    channels: ['fiscal'],
    badge: 'Multi-CNPJ',
    highlight: true,
    monthly: 119,
    yearlyMonthly: 95,
    yearlyTotal: 1140,
    quotaPrimary: '1.500 notas/mês + Distribuição DF-e',
    quotaSecondary: 'Até 5 CNPJs inclusos',
    extraRule: 'CNPJ adicional +R$ 15/mês (R$ 12 anual) • R$ 0,05/nota excedente',
    features: [
      'Tudo do Fiscal Start + Distribuição DF-e (XML de compras SEFAZ)',
      'Idempotência nativa para PDVs offline-first e retries seguros',
      'Cancelamento, CC-e (110110), Inutilização e Consulta SEFAZ',
      'Webhooks assíncronos assinados (HMAC-SHA256) com retry',
    ],
    ctaLabel: 'Assinar Fiscal Pro',
  },

  // STACKS (SaaS Multi-Tenant sob demanda)
  {
    id: 'stack_social',
    name: 'Stack Social',
    tagline: '1 API Key Master + 1 Webhook para conectar dezenas de clientes do seu SaaS.',
    category: 'stack',
    channels: ['whatsapp', 'instagram'],
    supportsStacks: true,
    badge: 'Para SaaS',
    monthly: 79,
    yearlyMonthly: 63,
    yearlyTotal: 756,
    quotaPrimary: '1 API Key Master + 1 Webhook único',
    quotaSecondary: 'Mini-projetos (tenants) sob demanda',
    extraRule: 'A partir de R$ 6/tenant ativo (R$ 4 acima de 30 • R$ 3 acima de 100)',
    features: [
      'Ideal para SaaS verticais (barbearias, clínicas, delivery, CRMs)',
      'Cada cliente final recebe connectJwt isolado para /conectar',
      'Header X-Automatas-Tenant-Id automático em todos os webhooks',
      'Pause ou remova clientes individuais via API sem afetar a Stack',
    ],
    ctaLabel: 'Configurar Stack Social',
  },
  {
    id: 'stack_fiscal',
    name: 'Stack Fiscal',
    tagline: 'Emissão fiscal multi-tenant sem taxa por CNPJ adicional.',
    category: 'stack',
    channels: ['fiscal'],
    supportsStacks: true,
    badge: 'CNPJs Ilimitados',
    monthly: 199,
    yearlyMonthly: 159,
    yearlyTotal: 1908,
    quotaPrimary: '3.000 notas/mês + CNPJs ilimitados',
    quotaSecondary: 'Sem taxa por CNPJ adicional',
    extraRule: 'R$ 0,03/nota excedente • Sem cobrança por emitente',
    features: [
      '1 API Key Master da Stack para emitir por centenas de CNPJs',
      'Cofre AES-256-GCM por certificado A1 + NFS-e Nacional e WebISS',
      'Calculadora oficial IBS/CBS + DANFSe oficial da Receita Federal',
      'Provisionamento de emitentes e consulta DF-e 100% via API',
    ],
    ctaLabel: 'Configurar Stack Fiscal',
  },
  {
    id: 'stack_full',
    name: 'Stack Full',
    tagline: 'O motor completo para software houses: WhatsApp, Instagram e Fiscal no mesmo tenant.',
    category: 'stack',
    channels: ['whatsapp', 'instagram', 'fiscal'],
    supportsStacks: true,
    badge: 'SaaS Completo',
    highlight: true,
    monthly: 239,
    yearlyMonthly: 191,
    yearlyTotal: 2292,
    quotaPrimary: '3.000 notas + CNPJs ilimitados + Social',
    quotaSecondary: 'WhatsApp + IG + Fiscal por tenant',
    extraRule: 'R$ 4/tenant social ativo • R$ 0,03/nota extra',
    savingsNote: 'Economize R$ 39/mês vs. Stack Social + Stack Fiscal separados',
    features: [
      'Cada cliente do seu SaaS conecta WhatsApp/IG e emite NF-e/NFS-e',
      '1 única API Key Master + roteamento automático por Tenant ID',
      'Faturamento sob demanda transparente conforme sua base cresce',
      'Suporte prioritário para homologação Meta e Notas Técnicas SEFAZ',
    ],
    ctaLabel: 'Configurar Stack Full',
  },
];

export const COMPARISON_ROWS = [
  {
    feature: 'WhatsApp Cloud API + Coexistência',
    social: 'Sim (WhatsApp / Omni)',
    fiscal: '—',
    combo: 'Incluso',
    stack: 'Stack Social / Full',
  },
  {
    feature: 'Instagram DM, Comentários, Reels e Insights',
    social: 'Sim (Instagram / Omni)',
    fiscal: '—',
    combo: 'Incluso',
    stack: 'Stack Social / Full',
  },
  {
    feature: 'NF-e (55), NFC-e (65) e NFS-e Nacional (IBS/CBS)',
    social: '—',
    fiscal: '300 a 1.500 notas',
    combo: '300 a 1.500 notas',
    stack: '3.000 notas/mês',
  },
  {
    feature: 'Distribuição DF-e (XML de compras SEFAZ)',
    social: '—',
    fiscal: 'Fiscal Pro',
    combo: 'Combo Pro',
    stack: 'Stack Fiscal / Full',
  },
  {
    feature: 'Cofre A1 AES-256-GCM + Guarda XML 5 anos',
    social: '—',
    fiscal: 'Incluso',
    combo: 'Incluso',
    stack: 'Stack Fiscal / Full',
  },
  {
    feature: 'Webhooks assinados (HMAC-SHA256)',
    social: 'Incluso',
    fiscal: 'Incluso',
    combo: 'Incluso',
    stack: 'Webhook único + Tenant ID',
  },
  {
    feature: 'Arquitetura Multi-Tenant (1 API Key Master)',
    social: 'Projetos isolados',
    fiscal: 'Projetos isolados',
    combo: 'Projetos isolados',
    stack: 'Nativo sob demanda',
  },
];

export const PRICING_FAQ = [
  {
    q: 'Posso começar só com WhatsApp ou só com Fiscal e migrar para um Combo depois?',
    a: 'Sim. Todos os módulos rodam no mesmo painel do Automatas Hub. Você pode fazer upgrade para Combo Hub Start, Combo Hub Pro ou Stacks a qualquer momento sem perder projetos, API Keys ou histórico.',
  },
  {
    q: 'O que acontece se eu ultrapassar a franquia mensal de notas fiscais?',
    a: 'Seu caixa nunca para. Ao atingir a franquia do mês, as notas excedentes continuam sendo emitidas normalmente e são faturadas sob demanda conforme a tarifa do plano (R$ 0,03 a R$ 0,08 por nota).',
  },
  {
    q: 'Qual a diferença entre os planos Combo e os planos Stack?',
    a: 'Nos planos individuais e Combos, cada projeto tem sua própria API Key e Webhook — ideal para empresas ou agências gerenciando alguns clientes. Nos planos Stack, você recebe 1 API Key Master e 1 Webhook único com cabeçalho X-Automatas-Tenant-Id para conectar dezenas ou centenas de clientes dentro do seu próprio SaaS.',
  },
  {
    q: 'Posso testar antes ou usar um Código Promocional?',
    a: 'Sim. Ao criar sua conta em /app você pode ativar um Código Promocional (quando disponível) ou testar o ambiente de homologação fiscal e a estrutura de projetos antes de ativar produção.',
  },
];
