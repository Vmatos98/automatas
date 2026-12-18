'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  FileCode2,
  FileText,
  KeyRound,
  Layers,
  Loader2,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import type { HubProjectItem } from './HubProjectsPanel';

interface FiscalStatus {
  projectId: string;
  projectName: string;
  projectSlug: string;
  enabled: boolean;
  tenantId: string | null;
  apiKeyPrefix: string | null;
  apiKey: string | null;
  fiscalApiBaseUrl: string;
  fiscalApiOnline: boolean;
}

interface FiscalEmitter {
  id: string;
  cnpj: string;
  legalName: string;
  tradeName?: string;
  stateRegistration?: string;
  municipalRegistration?: string;
  cnae?: string;
  taxRegime: string;
  environment: string;
  city: string;
  state: string;
  ibgeCityCode: string;
  hasCertificate: boolean;
  certificateCommonName?: string;
  certificateCnpj?: string;
  certificateExpiresAt?: string;
  isCertificateExpired: boolean;
  hasCscHomologation: boolean;
  hasCscProduction: boolean;
}

interface FiscalDocumentItem {
  id: string;
  emitterId: string;
  model: string;
  environment: string;
  series: number;
  number: number;
  accessKey?: string;
  protocol?: string;
  status: string;
  totalAmount: number;
  recipientName?: string;
  sefazCode?: string;
  sefazMessage?: string;
  createdAt: string;
}

interface FiscalWorkspacePanelProps {
  mode?: 'admin' | 'agency' | 'client';
  projectJwt?: string;
  accountJwt?: string;
  externalSelectedProjectId?: string;
  onProjectSelect?: (projectId: string) => void;
  fiscalOnlyMode?: boolean;
  onProjectsChanged?: () => void;
}

const EMPTY_EMITTER_FORM = {
  zipCode: '',
  cnpj: '',
  legalName: '',
  tradeName: '',
  cnae: '',
  stateRegistration: '',
  municipalRegistration: '',
  taxRegime: 'SimplesNacional',
  environment: 'Homologation',
  street: '',
  number: '',
  district: '',
  city: '',
  state: '',
  ibgeCityCode: '',
  cscIdHomologation: '',
  cscTokenHomologation: '',
  cscIdProduction: '',
  cscTokenProduction: '',
};

/**
 * Input que exibe automaticamente o rótulo descritivo acima do campo
 * sempre que o campo estiver preenchido (e mantém placeholder limpo quando vazio).
 */
function LabeledInput({
  label,
  value,
  onChange,
  placeholder,
  required = false,
  maxLength,
  type = 'text',
  className = '',
  suffix,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  required?: boolean;
  maxLength?: number;
  type?: string;
  className?: string;
  suffix?: React.ReactNode;
}) {
  const hasValue = value.trim().length > 0;
  return (
    <div className={`flex flex-col justify-end ${className}`}>
      <label
        className={`text-[10px] font-medium uppercase tracking-wide mb-1 transition-all duration-150 ${
          hasValue ? 'text-blue-400 opacity-100 h-3.5' : 'opacity-0 h-0 overflow-hidden mb-0'
        }`}
      >
        {label}
        {required ? ' *' : ''}
      </label>
      <div className="relative flex items-center">
        <input
          type={type}
          required={required}
          maxLength={maxLength}
          placeholder={placeholder || label}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 focus:border-blue-500/60 focus:outline-none text-xs text-white placeholder:text-slate-500"
        />
        {suffix && <div className="absolute right-2.5 flex items-center">{suffix}</div>}
      </div>
    </div>
  );
}

export default function FiscalWorkspacePanel({
  mode = 'admin',
  projectJwt,
  accountJwt,
  externalSelectedProjectId,
  onProjectSelect,
  fiscalOnlyMode = false,
  onProjectsChanged,
}: FiscalWorkspacePanelProps) {
  const [projects, setProjects] = useState<HubProjectItem[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>(externalSelectedProjectId || '');
  const [showQuickCreateFiscalProject, setShowQuickCreateFiscalProject] = useState(false);
  const [quickProjectName, setQuickProjectName] = useState('');
  const [creatingQuickProject, setCreatingQuickProject] = useState(false);

  useEffect(() => {
    if (externalSelectedProjectId && externalSelectedProjectId !== selectedProjectId) {
      setSelectedProjectId(externalSelectedProjectId);
    }
  }, [externalSelectedProjectId]);
  const [fiscalStatus, setFiscalStatus] = useState<FiscalStatus | null>(null);
  const [emitters, setEmitters] = useState<FiscalEmitter[]>([]);
  const [documents, setDocuments] = useState<FiscalDocumentItem[]>([]);

  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [lookupLoading, setLookupLoading] = useState<'cep' | 'cnpj' | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showApiSnippets, setShowApiSnippets] = useState(false);

  // Novo emitente (sempre inicia 100% vazio)
  const [showNewEmitter, setShowNewEmitter] = useState(false);
  const [emitterForm, setEmitterForm] = useState({ ...EMPTY_EMITTER_FORM });

  // Edição rápida de emitente (IM, IE, CNAE, Ambiente, CSC)
  const [editingEmitterId, setEditingEmitterId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    stateRegistration: '',
    municipalRegistration: '',
    cnae: '',
    environment: 'Homologation',
    cscIdHomologation: '',
    cscTokenHomologation: '',
    cscIdProduction: '',
    cscTokenProduction: '',
  });

  // Upload certificado por emitente
  const [certPasswords, setCertPasswords] = useState<Record<string, string>>({});
  const [certFiles, setCertFiles] = useState<Record<string, File | null>>({});

  // Emissão rápida de teste (campos de texto iniciam vazios)
  const [testEmitterId, setTestEmitterId] = useState('');
  const [testModel, setTestModel] = useState<'NFCe' | 'NFe' | 'NFSe'>('NFSe');
  const [testRecipientDoc, setTestRecipientDoc] = useState('');
  const [testRecipientName, setTestRecipientName] = useState('');
  const [testRecipientEmail, setTestRecipientEmail] = useState('');
  const [testDescription, setTestDescription] = useState('');
  const [testAmount, setTestAmount] = useState('');
  const [testCClassTrib, setTestCClassTrib] = useState('');
  const [dfeResult, setDfeResult] = useState<string | null>(null);

  const buildFiscalUrl = useCallback(
    (subPath: string, extraQuery = '') => {
      const params = new URLSearchParams(extraQuery);
      if (mode !== 'client' && selectedProjectId) {
        params.set('projectId', selectedProjectId);
      }
      const qs = params.toString();
      return `/api/fiscal/${subPath}${qs ? `?${qs}` : ''}`;
    },
    [mode, selectedProjectId]
  );

  const buildHeaders = useCallback(
    (json = false): HeadersInit => {
      const h: Record<string, string> = {};
      if (json) h['Content-Type'] = 'application/json';
      if (mode === 'client' && projectJwt) h['x-project-jwt'] = projectJwt;
      return h;
    },
    [mode, projectJwt]
  );

  const copyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  // Busca automática de CEP via ViaCEP (preenche rua, bairro, cidade, UF e IBGE 7d)
  const handleCepChange = async (raw: string) => {
    setEmitterForm((prev) => ({ ...prev, zipCode: raw }));
    const digits = raw.replace(/\D/g, '');
    if (digits.length !== 8) return;

    setLookupLoading('cep');
    setError('');
    try {
      const resp = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
      const data = await resp.json();
      if (data && !data.erro) {
        setEmitterForm((prev) => ({
          ...prev,
          zipCode: digits,
          street: data.logradouro || prev.street,
          district: data.bairro || prev.district,
          city: data.localidade || prev.city,
          state: (data.uf || prev.state).toUpperCase(),
          ibgeCityCode: data.ibge || prev.ibgeCityCode,
        }));
      }
    } catch {
      // usuário pode preencher manualmente se ViaCEP falhar
    } finally {
      setLookupLoading(null);
    }
  };

  // Busca automática de CNPJ via BrasilAPI (preenche razão social, fantasia, CNAE e CEP se vazio)
  const handleCnpjChange = async (raw: string) => {
    setEmitterForm((prev) => ({ ...prev, cnpj: raw }));
    const digits = raw.replace(/\D/g, '');
    if (digits.length !== 14) return;

    setLookupLoading('cnpj');
    try {
      const resp = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${digits}`);
      if (!resp.ok) return;
      const data = await resp.json();
      const cnpjCep = String(data.cep || '').replace(/\D/g, '');
      setEmitterForm((prev) => ({
        ...prev,
        legalName: data.razao_social || prev.legalName,
        tradeName: data.nome_fantasia || prev.tradeName,
        cnae: data.cnae_fiscal ? String(data.cnae_fiscal) : prev.cnae,
        street: prev.street || data.logradouro || '',
        number: prev.number || data.numero || '',
        district: prev.district || data.bairro || '',
        city: prev.city || data.municipio || '',
        state: prev.state || (data.uf ? String(data.uf).toUpperCase() : ''),
        zipCode: prev.zipCode || cnpjCep,
      }));
      if (cnpjCep.length === 8) {
        handleCepChange(cnpjCep);
      }
    } catch {
      // ignora erro de rede na consulta auxiliar
    } finally {
      setLookupLoading(null);
    }
  };

  const loadProjects = useCallback(async () => {
    setError('');
    try {
      if (mode === 'client' && projectJwt) {
        const resp = await fetch('/api/hub/dashboard', {
          headers: { 'x-project-jwt': projectJwt },
          cache: 'no-store',
        });
        const data = await resp.json();
        if (resp.ok && data.project) {
          const single = {
            ...data.project,
            accounts: data.whatsapp?.accounts || [],
            instagramAccounts: data.instagram?.accounts || [],
          } as HubProjectItem;
          setProjects([single]);
          setSelectedProjectId((prev) => prev || single.id);
        }
        return;
      }

      const url = mode === 'agency' ? '/api/billing/projects' : '/api/projects';
      const headers: HeadersInit =
        mode === 'agency' && accountJwt ? { 'x-account-jwt': accountJwt } : {};
      const resp = await fetch(url, { headers, cache: 'no-store' });
      const data = await resp.json();
      if (resp.ok && Array.isArray(data.projects)) {
        setProjects(data.projects);
        if (data.projects.length > 0) {
          setSelectedProjectId((prev) => prev || data.projects[0].id);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar projetos.');
    }
  }, [mode, projectJwt, accountJwt]);

  const loadFiscalData = useCallback(async () => {
    if (!selectedProjectId && mode !== 'client') return;
    setLoading(true);
    setError('');
    try {
      const statusResp = await fetch(buildFiscalUrl('status'), {
        headers: buildHeaders(),
        cache: 'no-store',
      });
      const statusData = await statusResp.json();
      if (!statusResp.ok || !statusData.success) {
        setError(statusData.error || 'Falha ao consultar status fiscal.');
        setFiscalStatus(null);
        return;
      }

      const st: FiscalStatus = statusData.fiscal;
      setFiscalStatus(st);

      if (st.enabled && st.fiscalApiOnline) {
        const [emResp, docResp] = await Promise.all([
          fetch(buildFiscalUrl('emitters'), { headers: buildHeaders(), cache: 'no-store' }),
          fetch(buildFiscalUrl('documents'), { headers: buildHeaders(), cache: 'no-store' }),
        ]);
        const emData = await emResp.json();
        const docData = await docResp.json();
        if (emResp.ok && Array.isArray(emData.emitters)) {
          setEmitters(emData.emitters);
          if (emData.emitters.length > 0) {
            setTestEmitterId((prev) => prev || emData.emitters[0].id);
          }
        }
        if (docResp.ok && Array.isArray(docData.documents)) {
          setDocuments(docData.documents);
        }
      } else {
        setEmitters([]);
        setDocuments([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar dados fiscais.');
    } finally {
      setLoading(false);
    }
  }, [selectedProjectId, mode, buildFiscalUrl, buildHeaders]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    if (selectedProjectId || mode === 'client') {
      loadFiscalData();
    }
  }, [selectedProjectId, mode, loadFiscalData]);

  const handleProvision = async () => {
    setActionLoading('provision');
    setError('');
    setNotice('');
    try {
      const resp = await fetch(buildFiscalUrl('provision'), {
        method: 'POST',
        headers: buildHeaders(true),
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        setError(data.error || 'Falha ao ativar módulo fiscal.');
        return;
      }
      setNotice('API Fiscal ativada para este projeto! Você já pode cadastrar CNPJs e subir certificados A1.');
      await loadFiscalData();
    } finally {
      setActionLoading(null);
    }
  };

  const handleRotateKey = async () => {
    setActionLoading('rotate');
    setError('');
    try {
      const resp = await fetch(buildFiscalUrl('rotate-key'), {
        method: 'POST',
        headers: buildHeaders(true),
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        setError(data.error || 'Falha ao rotacionar API Key fiscal.');
        return;
      }
      setNotice('Nova X-Api-Key fiscal gerada com sucesso.');
      await loadFiscalData();
    } finally {
      setActionLoading(null);
    }
  };

  const handleCreateEmitter = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionLoading('create-emitter');
    setError('');
    setNotice('');
    try {
      const resp = await fetch(buildFiscalUrl('emitters'), {
        method: 'POST',
        headers: buildHeaders(true),
        body: JSON.stringify({
          ...emitterForm,
          number: emitterForm.number || 'SN',
          stateRegistration: emitterForm.stateRegistration || 'ISENTO',
          cnae: emitterForm.cnae || null,
          cscIdHomologation: emitterForm.cscIdHomologation || null,
          cscTokenHomologation: emitterForm.cscTokenHomologation || null,
          cscIdProduction: emitterForm.cscIdProduction || null,
          cscTokenProduction: emitterForm.cscTokenProduction || null,
          municipalRegistration: emitterForm.municipalRegistration || null,
          tradeName: emitterForm.tradeName || null,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        setError(data.error || 'Erro ao cadastrar emitente.');
        return;
      }
      setNotice(`Emitente ${data.emitter.legalName} cadastrado! Agora envie o certificado A1 (.pfx).`);
      setShowNewEmitter(false);
      setEmitterForm({ ...EMPTY_EMITTER_FORM });
      await loadFiscalData();
    } finally {
      setActionLoading(null);
    }
  };

  const handleSaveEmitterEdit = async (emitterId: string) => {
    setActionLoading(`edit-${emitterId}`);
    setError('');
    setNotice('');
    try {
      const resp = await fetch(buildFiscalUrl(`emitters/${emitterId}`), {
        method: 'PATCH',
        headers: buildHeaders(true),
        body: JSON.stringify({
          stateRegistration: editForm.stateRegistration,
          municipalRegistration: editForm.municipalRegistration,
          cnae: editForm.cnae,
          environment: editForm.environment,
          ...(editForm.cscIdHomologation.trim() ? { cscIdHomologation: editForm.cscIdHomologation.trim() } : {}),
          ...(editForm.cscTokenHomologation.trim() ? { cscTokenHomologation: editForm.cscTokenHomologation.trim() } : {}),
          ...(editForm.cscIdProduction.trim() ? { cscIdProduction: editForm.cscIdProduction.trim() } : {}),
          ...(editForm.cscTokenProduction.trim() ? { cscTokenProduction: editForm.cscTokenProduction.trim() } : {}),
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        setError(data.error || 'Erro ao atualizar emitente.');
        return;
      }
      setNotice('Dados fiscais do emitente atualizados!');
      setEditingEmitterId(null);
      await loadFiscalData();
    } finally {
      setActionLoading(null);
    }
  };

  const handleUploadCertificate = async (emitterId: string) => {
    const file = certFiles[emitterId];
    const password = certPasswords[emitterId] || '';
    if (!file || !password) {
      setError('Selecione o arquivo .pfx/.p12 e informe a senha do certificado.');
      return;
    }

    setActionLoading(`cert-${emitterId}`);
    setError('');
    setNotice('');
    try {
      const arrayBuf = await file.arrayBuffer();
      const bytes = new Uint8Array(arrayBuf);
      let binary = '';
      for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
      const fileBase64 = btoa(binary);

      const resp = await fetch(buildFiscalUrl(`emitters/${emitterId}/certificate`), {
        method: 'POST',
        headers: buildHeaders(true),
        body: JSON.stringify({ fileName: file.name, fileBase64, password }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        setError(data.error || 'Falha ao validar/salvar certificado A1.');
        return;
      }

      setNotice(
        `Certificado A1 validado e criptografado (AES-256-GCM)! Titular: ${data.emitter.certificateCommonName || 'OK'}`
      );
      setCertPasswords((prev) => ({ ...prev, [emitterId]: '' }));
      setCertFiles((prev) => ({ ...prev, [emitterId]: null }));
      await loadFiscalData();
    } finally {
      setActionLoading(null);
    }
  };

  const handleSyncDfe = async (emitterId: string) => {
    setActionLoading(`dfe-${emitterId}`);
    setError('');
    setDfeResult(null);
    try {
      const resp = await fetch(buildFiscalUrl(`emitters/${emitterId}/dfe/sync`), {
        method: 'POST',
        headers: buildHeaders(true),
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        setError(data.error || 'Falha na consulta DF-e na SEFAZ.');
        return;
      }
      const r = data.result;
      setDfeResult(
        `SEFAZ ${r.sefazCode}: ${r.sefazMessage} | UltNSU: ${r.lastNsu} / MaxNSU: ${r.maxNsu} | Docs: ${r.documents?.length || 0}`
      );
    } finally {
      setActionLoading(null);
    }
  };

  const handleIssueTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testEmitterId) {
      setError('Selecione um emitente com certificado A1 configurado.');
      return;
    }
    const amount = parseFloat(testAmount.replace(',', '.'));
    if (!amount || amount <= 0) {
      setError('Informe um valor válido maior que zero.');
      return;
    }
    if (!testDescription.trim()) {
      setError('Informe a descrição do produto ou serviço.');
      return;
    }

    setActionLoading('issue');
    setError('');
    setNotice('');
    try {
      const selectedEmitter = emitters.find((em) => em.id === testEmitterId);
      const isProdEmitter = selectedEmitter?.environment === 'Production';
      const idemKey = `${isProdEmitter ? 'prod' : 'demo'}-${Date.now()}`;

      let resp: Response;
      if (testModel === 'NFSe') {
        if (!testRecipientDoc.replace(/\D/g, '') || !testRecipientName.trim()) {
          setError('Para NFS-e informe o CPF/CNPJ e o nome do tomador.');
          return;
        }
        resp = await fetch(buildFiscalUrl('nfse'), {
          method: 'POST',
          headers: buildHeaders(true),
          body: JSON.stringify({
            emitterId: testEmitterId,
            idempotencyKey: idemKey,
            externalReference: 'DEMO-HUB-NFSE',
            series: 1,
            competenceDate: new Date().toISOString().slice(0, 10),
            taker: {
              document: testRecipientDoc.replace(/\D/g, ''),
              name: testRecipientName.trim(),
              email: testRecipientEmail.trim() || null,
            },
            service: {
              nationalTaxCode: '010701',
              description: testDescription.trim(),
              nbsCode: '115021000',
            },
            serviceAmount: amount,
            ibsCbs: testCClassTrib.trim()
              ? { cst: '000', cClassTrib: testCClassTrib.trim(), operationIndicatorCode: '000000' }
              : null,
          }),
        });
      } else {
        resp = await fetch(buildFiscalUrl('documents'), {
          method: 'POST',
          headers: buildHeaders(true),
          body: JSON.stringify({
            emitterId: testEmitterId,
            idempotencyKey: idemKey,
            externalReference: `DEMO-HUB-${testModel}`,
            model: testModel,
            series: 1,
            operationNature: 'VENDA DE MERCADORIA',
            operationType: 1,
            finality: 1,
            consumerPresence: 1,
            isFinalConsumer: true,
            recipient: testRecipientDoc.trim()
              ? {
                  document: testRecipientDoc.replace(/\D/g, ''),
                  name: testRecipientName.trim() || 'CONSUMIDOR',
                  email: testRecipientEmail.trim() || null,
                }
              : null,
            items: [
              {
                code: 'DEMO-001',
                description: testDescription.trim(),
                ncm: '85177900',
                cfop: 5102,
                unit: 'UN',
                quantity: 1,
                unitPrice: amount,
                taxes: {
                  icmsCode: '102',
                  pisCst: '99',
                  cofinsCst: '99',
                  ibsCbs: testCClassTrib.trim()
                    ? {
                        cst: '000',
                        cClassTrib: testCClassTrib.trim(),
                        baseAmount: amount,
                        ibsUfRate: 0.1,
                        ibsUfAmount: Number((amount * 0.001).toFixed(2)),
                        cbsRate: 0.9,
                        cbsAmount: Number((amount * 0.009).toFixed(2)),
                      }
                    : null,
                },
              },
            ],
            payments: [{ method: '17', amount }],
          }),
        });
      }

      const data = await resp.json();
      if (!resp.ok || !data.success) {
        setError(data.error || 'Erro ao emitir documento fiscal.');
        return;
      }

      const d = data.document;
      setNotice(
        `Retorno ${d.model} nº ${d.number}: ${d.status} (${d.sefazCode || '-'} - ${d.sefazMessage || 'Processado'})`
      );
      await loadFiscalData();
    } finally {
      setActionLoading(null);
    }
  };

  const selectedProject = projects.find((p) => p.id === selectedProjectId);

  return (
    <div className="space-y-6">
      {/* Cabeçalho + Seletor de Projeto do Hub */}
      <div className="rounded-3xl border border-slate-800 bg-slate-900/60 p-6 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-mono text-amber-400">
              <Receipt className="w-4 h-4" />
              <span>AUTO-FISCAL ENGINE • NF-e 55 • NFC-e 65 • NFS-e NACIONAL (IBS/CBS)</span>
            </div>
            <h2 className="text-xl font-bold text-white">Hub Fiscal por Projeto</h2>
            <p className="text-xs text-slate-400">
              {fiscalOnlyMode
                ? 'Configure CNPJs emitentes, cofre criptografado de certificados A1 e emita NF-e, NFC-e e NFS-e em um único workspace.'
                : 'Configure CNPJs emitentes, cofre criptografado de certificados A1 e emita notas fiscais no mesmo projeto onde você já gerencia WhatsApp e Instagram.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {projects.length > 0 && (
              <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2">
                <Layers className="w-3.5 h-3.5 text-blue-400" />
                <select
                  value={selectedProjectId}
                  onChange={(e) => {
                    setSelectedProjectId(e.target.value);
                    onProjectSelect?.(e.target.value);
                  }}
                  className="bg-transparent text-xs font-medium text-white focus:outline-none"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id} className="bg-slate-900 text-white">
                      {p.name} ({p.slug})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {mode !== 'client' && (
              <button
                type="button"
                onClick={() => setShowQuickCreateFiscalProject((v) => !v)}
                className="px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-xs font-semibold text-amber-200 flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Novo Projeto Fiscal</span>
              </button>
            )}

            <button
              type="button"
              onClick={loadFiscalData}
              disabled={loading}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Atualizar</span>
            </button>
          </div>
        </div>

        {showQuickCreateFiscalProject && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!quickProjectName.trim()) return;
              setCreatingQuickProject(true);
              setError('');
              try {
                const resp = await fetch('/api/projects', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    name: quickProjectName.trim(),
                    modules: ['fiscal'],
                    enableFiscal: true,
                  }),
                });
                const data = await resp.json();
                if (!resp.ok || !data.success) {
                  setError(data.error || 'Erro ao criar projeto fiscal.');
                  return;
                }
                setQuickProjectName('');
                setShowQuickCreateFiscalProject(false);
                setNotice(`Projeto fiscal "${data.project.name}" criado e provisionado!`);
                setProjects((prev) => [data.project, ...prev]);
                setSelectedProjectId(data.project.id);
                onProjectSelect?.(data.project.id);
                onProjectsChanged?.();
              } finally {
                setCreatingQuickProject(false);
              }
            }}
            className="mt-4 pt-4 border-t border-slate-800/80 flex flex-col sm:flex-row gap-2.5 items-end"
          >
            <div className="flex-1 w-full">
              <label className="block text-[10px] uppercase tracking-wider text-amber-300 mb-1">
                Nome da Empresa / Sistema (cria e já ativa a API Fiscal em 1 clique)
              </label>
              <input
                value={quickProjectName}
                onChange={(e) => setQuickProjectName(e.target.value)}
                placeholder="Ex.: Minha Loja ERP"
                required
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:border-amber-500 outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={creatingQuickProject}
              className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              {creatingQuickProject ? 'Provisionando...' : 'Criar & Ativar API Fiscal'}
            </button>
          </form>
        )}

        {selectedProject && (
          <div className="mt-4 pt-4 border-t border-slate-800/80 flex flex-wrap items-center gap-3 text-xs">
            <span className="text-slate-400">
              {fiscalOnlyMode ? 'Status deste projeto:' : 'Canais ativos neste projeto:'}
            </span>
            {!fiscalOnlyMode && (
              <>
                <span className="px-2.5 py-1 rounded-full bg-emerald-950/50 border border-emerald-500/30 text-emerald-300">
                  WhatsApp: {selectedProject.accounts?.length || 0} conta(s)
                </span>
                <span className="px-2.5 py-1 rounded-full bg-fuchsia-950/50 border border-fuchsia-500/30 text-fuchsia-300">
                  Instagram: {selectedProject.instagramAccounts?.length || 0} conta(s)
                </span>
              </>
            )}
            <span
              className={`px-2.5 py-1 rounded-full border ${
                fiscalStatus?.enabled
                  ? 'bg-amber-950/50 border-amber-500/30 text-amber-300'
                  : 'bg-slate-900 border-slate-700 text-slate-400'
              }`}
            >
              API Fiscal: {fiscalStatus?.enabled ? `${emitters.length} CNPJ(s)` : 'Não ativada'}
            </span>
            {fiscalStatus && (
              <span
                className={`ml-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono border ${
                  fiscalStatus.fiscalApiOnline
                    ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300'
                    : 'bg-red-950/40 border-red-500/30 text-red-300'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    fiscalStatus.fiscalApiOnline ? 'bg-emerald-400' : 'bg-red-400'
                  }`}
                />
                AutoFiscal .NET: {fiscalStatus.fiscalApiOnline ? 'Online' : 'Offline'} ({fiscalStatus.fiscalApiBaseUrl})
              </span>
            )}
          </div>
        )}
      </div>

      {/* Alertas */}
      {error && (
        <div className="rounded-2xl border border-red-500/30 bg-red-950/40 px-4 py-3 text-xs text-red-200 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/40 px-4 py-3 text-xs text-emerald-200 flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <span>{notice}</span>
        </div>
      )}
      {dfeResult && (
        <div className="rounded-2xl border border-blue-500/30 bg-blue-950/40 px-4 py-3 text-xs text-blue-200 font-mono">
          {dfeResult}
        </div>
      )}

      {projects.length === 0 ? (
        <div className="rounded-3xl border border-slate-800 bg-slate-900/40 p-10 text-center space-y-2">
          <Layers className="w-8 h-8 text-slate-600 mx-auto" />
          <p className="text-sm font-semibold text-slate-300">Nenhum projeto encontrado no Hub</p>
          <p className="text-xs text-slate-500">
            Crie um projeto primeiro na aba <strong>Projetos</strong> para ativar a API Fiscal nele.
          </p>
        </div>
      ) : !fiscalStatus?.enabled ? (
        <div className="rounded-3xl border border-amber-500/25 bg-gradient-to-br from-slate-900/90 to-amber-950/20 p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center mx-auto">
            <Receipt className="w-6 h-6 text-amber-400" />
          </div>
          <div className="max-w-lg mx-auto space-y-1.5">
            <h3 className="text-lg font-bold text-white">
              Ativar API Fiscal para &ldquo;{selectedProject?.name}&rdquo;
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Isso provisiona um tenant dedicado no motor <strong>AutoFiscal (.NET 8)</strong>,
              gera uma <code className="text-amber-300">X-Api-Key</code> isolada e vincula o webhook
              do projeto para receber eventos fiscais em tempo real.
            </p>
          </div>
          <button
            type="button"
            onClick={handleProvision}
            disabled={actionLoading === 'provision' || !fiscalStatus?.fiscalApiOnline}
            className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-xs inline-flex items-center gap-2 transition-all cursor-pointer"
          >
            {actionLoading === 'provision' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ShieldCheck className="w-4 h-4" />
            )}
            <span>Ativar Módulo Fiscal neste Projeto</span>
          </button>
        </div>
      ) : (
        <>
          {/* Credenciais diretas da API */}
          <div className="rounded-3xl border border-slate-800 bg-slate-900/50 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold text-white">Credenciais Diretas da API Fiscal</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowApiSnippets((s) => !s)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <Code2 className="w-3.5 h-3.5 text-blue-400" />
                  <span>{showApiSnippets ? 'Ocultar Exemplos cURL' : 'Ver Exemplos API'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleRotateKey}
                  disabled={actionLoading === 'rotate'}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-amber-300 flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${actionLoading === 'rotate' ? 'animate-spin' : ''}`} />
                  <span>Rotacionar Chave</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 flex items-center justify-between gap-2">
                <div className="truncate">
                  <div className="text-[10px] uppercase text-slate-500">Base URL (AutoFiscal)</div>
                  <div className="font-mono text-slate-200 truncate">{fiscalStatus.fiscalApiBaseUrl}</div>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(fiscalStatus.fiscalApiBaseUrl, 'url')}
                  className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                >
                  {copiedId === 'url' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>

              <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 flex items-center justify-between gap-2">
                <div className="truncate">
                  <div className="text-[10px] uppercase text-slate-500">Header X-Api-Key</div>
                  <div className="font-mono text-amber-300 truncate">
                    {fiscalStatus.apiKey || fiscalStatus.apiKeyPrefix}
                  </div>
                </div>
                {fiscalStatus.apiKey && (
                  <button
                    type="button"
                    onClick={() => copyText(fiscalStatus.apiKey!, 'key')}
                    className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                  >
                    {copiedId === 'key' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                )}
              </div>
            </div>

            {showApiSnippets && (
              <pre className="rounded-xl bg-slate-950 border border-slate-800 p-4 text-[11px] font-mono text-slate-300 overflow-x-auto">
{`# Emitir NFC-e / NF-e direto na API (ou via Hub Automatas)
curl -X POST "${fiscalStatus.fiscalApiBaseUrl}/api/v1/documents" \\
  -H "X-Api-Key: ${fiscalStatus.apiKey || 'SUA_API_KEY'}" \\
  -H "Content-Type: application/json" \\
  -d '{"emitterId":"${emitters[0]?.id || 'EMITTER_ID'}","idempotencyKey":"venda-123","model":"NFCe","series":1,"operationNature":"VENDA","items":[...]}'`}
              </pre>
            )}
          </div>

          {/* Emitentes (CNPJs) + Upload de Certificado A1 */}
          <div className="rounded-3xl border border-slate-800 bg-slate-900/50 p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-blue-400" />
                <h3 className="text-sm font-bold text-white">
                  Emitentes (CNPJs) &amp; Cofre de Certificados A1
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowNewEmitter((v) => !v);
                  if (!showNewEmitter) setEmitterForm({ ...EMPTY_EMITTER_FORM });
                }}
                className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{showNewEmitter ? 'Cancelar' : 'Novo CNPJ Emitente'}</span>
              </button>
            </div>

            {showNewEmitter && (
              <form
                onSubmit={handleCreateEmitter}
                className="rounded-2xl bg-slate-950 border border-slate-800 p-4 space-y-4 text-xs"
              >
                <div className="text-[11px] text-slate-400 flex items-center gap-2">
                  <Search className="w-3.5 h-3.5 text-blue-400" />
                  <span>
                    Digite primeiro o <strong className="text-white">CEP</strong> (preenche endereço e IBGE automaticamente) e o{' '}
                    <strong className="text-white">CNPJ</strong> (busca Razão Social, Fantasia e CNAE).
                  </span>
                </div>

                {/* Linha 1: CEP primeiro + CNPJ + CNAE */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <LabeledInput
                    required
                    label="CEP (8 dígitos)"
                    placeholder="1º Passo: CEP (8 dígitos)"
                    value={emitterForm.zipCode}
                    onChange={handleCepChange}
                    suffix={lookupLoading === 'cep' ? <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-400" /> : null}
                  />
                  <LabeledInput
                    required
                    label="CNPJ (14 dígitos)"
                    placeholder="CNPJ (14 dígitos)"
                    value={emitterForm.cnpj}
                    onChange={handleCnpjChange}
                    suffix={lookupLoading === 'cnpj' ? <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-400" /> : null}
                  />
                  <LabeledInput
                    label="CNAE Principal"
                    placeholder="CNAE Principal (ex: 6201501)"
                    value={emitterForm.cnae}
                    onChange={(v) => setEmitterForm({ ...emitterForm, cnae: v })}
                  />
                </div>

                {/* Linha 2: Razão Social + Nome Fantasia */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <LabeledInput
                    required
                    label="Razão Social"
                    value={emitterForm.legalName}
                    onChange={(v) => setEmitterForm({ ...emitterForm, legalName: v })}
                  />
                  <LabeledInput
                    label="Nome Fantasia"
                    value={emitterForm.tradeName}
                    onChange={(v) => setEmitterForm({ ...emitterForm, tradeName: v })}
                  />
                </div>

                {/* Linha 3: Endereço preenchido pelo CEP */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  <LabeledInput
                    required
                    label="Logradouro / Rua"
                    value={emitterForm.street}
                    onChange={(v) => setEmitterForm({ ...emitterForm, street: v })}
                    className="md:col-span-5"
                  />
                  <LabeledInput
                    required
                    label="Número"
                    value={emitterForm.number}
                    onChange={(v) => setEmitterForm({ ...emitterForm, number: v })}
                    className="md:col-span-2"
                  />
                  <LabeledInput
                    required
                    label="Bairro"
                    value={emitterForm.district}
                    onChange={(v) => setEmitterForm({ ...emitterForm, district: v })}
                    className="md:col-span-5"
                  />
                </div>

                {/* Linha 4: Cidade + UF + IBGE */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  <LabeledInput
                    required
                    label="Cidade"
                    value={emitterForm.city}
                    onChange={(v) => setEmitterForm({ ...emitterForm, city: v })}
                    className="md:col-span-6"
                  />
                  <LabeledInput
                    required
                    label="UF"
                    maxLength={2}
                    value={emitterForm.state}
                    onChange={(v) => setEmitterForm({ ...emitterForm, state: v.toUpperCase() })}
                    className="md:col-span-2"
                  />
                  <LabeledInput
                    required
                    label="Código IBGE (7 dígitos)"
                    value={emitterForm.ibgeCityCode}
                    onChange={(v) => setEmitterForm({ ...emitterForm, ibgeCityCode: v })}
                    className="md:col-span-4"
                  />
                </div>

                {/* Linha 5: IE + IM + Regime + Ambiente */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <LabeledInput
                    label="Inscrição Estadual (ou ISENTO)"
                    value={emitterForm.stateRegistration}
                    onChange={(v) => setEmitterForm({ ...emitterForm, stateRegistration: v })}
                  />
                  <LabeledInput
                    label="Inscrição Municipal (NFS-e)"
                    value={emitterForm.municipalRegistration}
                    onChange={(v) => setEmitterForm({ ...emitterForm, municipalRegistration: v })}
                  />
                  <div className="flex flex-col justify-end">
                    <label className="text-[10px] font-medium uppercase tracking-wide text-blue-400 mb-1">
                      Regime Tributário
                    </label>
                    <select
                      value={emitterForm.taxRegime}
                      onChange={(e) => setEmitterForm({ ...emitterForm, taxRegime: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white"
                    >
                      <option value="SimplesNacional">Simples Nacional (CRT 1)</option>
                      <option value="RegimeNormal">Regime Normal (CRT 3)</option>
                      <option value="SimplesNacionalMei">MEI (CRT 4)</option>
                    </select>
                  </div>
                  <div className="flex flex-col justify-end">
                    <label className="text-[10px] font-medium uppercase tracking-wide text-blue-400 mb-1">
                      Ambiente SEFAZ / Sefin
                    </label>
                    <select
                      value={emitterForm.environment}
                      onChange={(e) => setEmitterForm({ ...emitterForm, environment: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white"
                    >
                      <option value="Homologation">Homologação (Testes)</option>
                      <option value="Production">Produção</option>
                    </select>
                  </div>
                </div>

                {/* Linha 6: CSC NFC-e (Homologação e Produção) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <LabeledInput
                    label="CSC ID Homologação (NFC-e)"
                    value={emitterForm.cscIdHomologation}
                    onChange={(v) => setEmitterForm({ ...emitterForm, cscIdHomologation: v })}
                  />
                  <LabeledInput
                    label="CSC Token Homologação (NFC-e)"
                    value={emitterForm.cscTokenHomologation}
                    onChange={(v) => setEmitterForm({ ...emitterForm, cscTokenHomologation: v })}
                  />
                  <LabeledInput
                    label="CSC ID Produção (NFC-e)"
                    value={emitterForm.cscIdProduction}
                    onChange={(v) => setEmitterForm({ ...emitterForm, cscIdProduction: v })}
                  />
                  <LabeledInput
                    label="CSC Token Produção (NFC-e)"
                    value={emitterForm.cscTokenProduction}
                    onChange={(v) => setEmitterForm({ ...emitterForm, cscTokenProduction: v })}
                  />
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    disabled={actionLoading === 'create-emitter'}
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center gap-2 cursor-pointer"
                  >
                    {actionLoading === 'create-emitter' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Salvar Emitente</span>
                  </button>
                </div>
              </form>
            )}

            {emitters.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                Nenhum CNPJ emitente cadastrado neste projeto ainda.
              </p>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {emitters.map((em) => (
                  <div
                    key={em.id}
                    className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-white">{em.legalName}</div>
                        <div className="text-xs font-mono text-slate-400">
                          CNPJ: {em.cnpj} • {em.city}/{em.state} (IBGE {em.ibgeCityCode})
                          {em.cnae ? ` • CNAE ${em.cnae}` : ''}
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                          em.environment === 'Production'
                            ? 'bg-emerald-950/50 border-emerald-500/30 text-emerald-300'
                            : 'bg-amber-950/50 border-amber-500/30 text-amber-300'
                        }`}
                      >
                        {em.environment === 'Production' ? 'PRODUÇÃO' : 'HOMOLOGAÇÃO'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span
                        className={`px-2 py-0.5 rounded-lg border ${
                          em.hasCertificate && !em.isCertificateExpired
                            ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300'
                            : 'bg-red-950/40 border-red-500/30 text-red-300'
                        }`}
                      >
                        {em.hasCertificate
                          ? em.isCertificateExpired
                            ? 'Certificado A1 EXPIRADO'
                            : `A1 OK • vence ${em.certificateExpiresAt ? new Date(em.certificateExpiresAt).toLocaleDateString('pt-BR') : ''}`
                          : 'Sem Certificado A1'}
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300">
                        {em.taxRegime}
                      </span>
                      {em.hasCscHomologation && (
                        <span className="px-2 py-0.5 rounded-lg bg-amber-950/30 border border-amber-500/30 text-amber-300">
                          CSC Homolog OK
                        </span>
                      )}
                      {em.hasCscProduction && (
                        <span className="px-2 py-0.5 rounded-lg bg-emerald-950/30 border border-emerald-500/30 text-emerald-300">
                          CSC Prod OK
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          if (editingEmitterId === em.id) {
                            setEditingEmitterId(null);
                          } else {
                            setEditingEmitterId(em.id);
                            setEditForm({
                              stateRegistration: em.stateRegistration || '',
                              municipalRegistration: em.municipalRegistration || '',
                              cnae: em.cnae || '',
                              environment: em.environment || 'Homologation',
                              cscIdHomologation: '',
                              cscTokenHomologation: '',
                              cscIdProduction: '',
                              cscTokenProduction: '',
                            });
                          }
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                      >
                        {editingEmitterId === em.id ? 'Fechar edição' : 'Editar IE/IM/CSC'}
                      </button>
                      {em.hasCertificate && (
                        <button
                          type="button"
                          onClick={() => handleSyncDfe(em.id)}
                          disabled={actionLoading === `dfe-${em.id}`}
                          className="ml-auto px-2.5 py-1 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 text-blue-300 flex items-center gap-1 cursor-pointer"
                        >
                          {actionLoading === `dfe-${em.id}` ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <RefreshCw className="w-3 h-3" />
                          )}
                          <span>Testar SEFAZ (DF-e)</span>
                        </button>
                      )}
                    </div>

                    {/* Edição inline de IE / IM / CNAE / Ambiente */}
                    {editingEmitterId === em.id && (
                      <div className="pt-2 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                        <LabeledInput
                          label="Inscrição Estadual (IE)"
                          value={editForm.stateRegistration}
                          onChange={(v) => setEditForm({ ...editForm, stateRegistration: v })}
                        />
                        <LabeledInput
                          label="Inscrição Municipal (deixe vazio p/ CNC)"
                          placeholder="Inscrição Municipal (vazio = omitir)"
                          value={editForm.municipalRegistration}
                          onChange={(v) => setEditForm({ ...editForm, municipalRegistration: v })}
                        />
                        <LabeledInput
                          label="CNAE Principal"
                          value={editForm.cnae}
                          onChange={(v) => setEditForm({ ...editForm, cnae: v })}
                        />
                        <div className="flex flex-col justify-end">
                          <label className="text-[10px] font-medium uppercase text-blue-400 mb-1">
                            Ambiente
                          </label>
                          <select
                            value={editForm.environment}
                            onChange={(e) => setEditForm({ ...editForm, environment: e.target.value })}
                            className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white"
                          >
                            <option value="Homologation">Homologação</option>
                            <option value="Production">Produção</option>
                          </select>
                        </div>
                        <LabeledInput
                          label="CSC ID Homologação (NFC-e)"
                          placeholder={em.hasCscHomologation ? 'CSC Homolog configurado (preencha p/ alterar)' : 'CSC ID Homologação'}
                          value={editForm.cscIdHomologation}
                          onChange={(v) => setEditForm({ ...editForm, cscIdHomologation: v })}
                        />
                        <LabeledInput
                          label="CSC Token Homologação (NFC-e)"
                          placeholder={em.hasCscHomologation ? 'Token Homolog configurado (preencha p/ alterar)' : 'CSC Token Homologação'}
                          value={editForm.cscTokenHomologation}
                          onChange={(v) => setEditForm({ ...editForm, cscTokenHomologation: v })}
                        />
                        <LabeledInput
                          label="CSC ID Produção (NFC-e)"
                          placeholder={em.hasCscProduction ? 'CSC Produção configurado (preencha p/ alterar)' : 'CSC ID Produção'}
                          value={editForm.cscIdProduction}
                          onChange={(v) => setEditForm({ ...editForm, cscIdProduction: v })}
                        />
                        <LabeledInput
                          label="CSC Token Produção (NFC-e)"
                          placeholder={em.hasCscProduction ? 'Token Produção configurado (preencha p/ alterar)' : 'CSC Token Produção'}
                          value={editForm.cscTokenProduction}
                          onChange={(v) => setEditForm({ ...editForm, cscTokenProduction: v })}
                        />
                        <div className="sm:col-span-2 flex justify-end">
                          <button
                            type="button"
                            onClick={() => handleSaveEmitterEdit(em.id)}
                            disabled={actionLoading === `edit-${em.id}`}
                            className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center gap-1.5 cursor-pointer"
                          >
                            {actionLoading === `edit-${em.id}` && <Loader2 className="w-3 h-3 animate-spin" />}
                            <span>Salvar alterações</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Upload do Certificado A1 */}
                    <div className="pt-2 border-t border-slate-800/80 flex flex-col sm:flex-row gap-2">
                      <input
                        type="file"
                        accept=".pfx,.p12"
                        onChange={(e) =>
                          setCertFiles((prev) => ({ ...prev, [em.id]: e.target.files?.[0] || null }))
                        }
                        className="text-[11px] text-slate-400 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:bg-slate-800 file:text-slate-200 file:text-[11px] flex-1"
                      />
                      <input
                        type="password"
                        placeholder="Senha .pfx"
                        value={certPasswords[em.id] || ''}
                        onChange={(e) =>
                          setCertPasswords((prev) => ({ ...prev, [em.id]: e.target.value }))
                        }
                        className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white w-full sm:w-32"
                      />
                      <button
                        type="button"
                        onClick={() => handleUploadCertificate(em.id)}
                        disabled={actionLoading === `cert-${em.id}`}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-white font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {actionLoading === `cert-${em.id}` ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5 text-amber-400" />
                        )}
                        <span>Enviar A1</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Emissão de Teste + Histórico de Documentos */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form
              onSubmit={handleIssueTest}
              className="lg:col-span-5 rounded-3xl border border-slate-800 bg-slate-900/50 p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Send className="w-4 h-4 text-emerald-400" />
                  <h3 className="text-sm font-bold text-white">Emissão Rápida</h3>
                </div>
                {(() => {
                  const sel = emitters.find((em) => em.id === testEmitterId);
                  if (!sel) return null;
                  return sel.environment === 'Production' ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-950/60 border border-red-500/40 text-red-300">
                      PRODUÇÃO (VALOR FISCAL REAL)
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-950/50 border border-amber-500/30 text-amber-300">
                      HOMOLOGAÇÃO
                    </span>
                  );
                })()}
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="text-[10px] uppercase text-blue-400 font-medium">Emitente</label>
                  <select
                    value={testEmitterId}
                    onChange={(e) => setTestEmitterId(e.target.value)}
                    className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white"
                  >
                    <option value="">Selecione um emitente...</option>
                    {emitters.map((em) => (
                      <option key={em.id} value={em.id}>
                        {em.legalName} ({em.cnpj})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="flex flex-col justify-end">
                    <label className="text-[10px] uppercase text-blue-400 font-medium mb-1">Modelo</label>
                    <select
                      value={testModel}
                      onChange={(e) => setTestModel(e.target.value as 'NFCe' | 'NFe' | 'NFSe')}
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white"
                    >
                      <option value="NFCe">NFC-e (65 - Balcão)</option>
                      <option value="NFe">NF-e (55 - Produto)</option>
                      <option value="NFSe">NFS-e Nacional (Serviço)</option>
                    </select>
                  </div>
                  <LabeledInput
                    required
                    label="Valor (R$)"
                    placeholder="Valor (ex: 10.00)"
                    value={testAmount}
                    onChange={setTestAmount}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <LabeledInput
                    label="CPF / CNPJ Destinatário"
                    value={testRecipientDoc}
                    onChange={setTestRecipientDoc}
                  />
                  <LabeledInput
                    label="cClassTrib IBS/CBS (opcional)"
                    placeholder="cClassTrib (opcional)"
                    value={testCClassTrib}
                    onChange={setTestCClassTrib}
                  />
                </div>

                <LabeledInput
                  label="Nome do destinatário / tomador"
                  value={testRecipientName}
                  onChange={setTestRecipientName}
                />

                <LabeledInput
                  type="email"
                  label="E-mail do destinatário / tomador (opcional)"
                  placeholder="E-mail do destinatário / tomador (opcional)"
                  value={testRecipientEmail}
                  onChange={setTestRecipientEmail}
                />

                <LabeledInput
                  required
                  label="Descrição do produto ou serviço"
                  value={testDescription}
                  onChange={setTestDescription}
                />

                <button
                  type="submit"
                  disabled={actionLoading === 'issue' || emitters.length === 0}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  {actionLoading === 'issue' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Receipt className="w-4 h-4" />
                  )}
                  <span>Emitir {testModel} via AutoFiscal</span>
                </button>
              </div>
            </form>

            {/* Últimos Documentos Emitidos */}
            <div className="lg:col-span-7 rounded-3xl border border-slate-800 bg-slate-900/50 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-400" />
                  <h3 className="text-sm font-bold text-white">Documentos Emitidos</h3>
                </div>
                <span className="text-[11px] font-mono text-slate-400">{documents.length} registro(s)</span>
              </div>

              {documents.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">
                  Nenhuma nota emitida ainda neste projeto.
                </p>
              ) : (
                <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                  {documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white">
                            {doc.model} #{doc.number}/{doc.series}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              doc.status === 'Authorized'
                                ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/30'
                                : doc.status === 'Cancelled'
                                  ? 'bg-slate-800 text-slate-300'
                                  : 'bg-red-950/60 text-red-300 border border-red-500/30'
                            }`}
                          >
                            {doc.status}
                          </span>
                          <span className="font-mono text-slate-400">
                            R$ {Number(doc.totalAmount).toFixed(2)}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 break-words">
                          {doc.sefazCode ? `[${doc.sefazCode}] ` : ''}
                          {doc.sefazMessage || doc.accessKey || 'Processado'}
                        </div>
                      </div>

                      {doc.status === 'Authorized' && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <a
                            href={buildFiscalUrl(`documents/${doc.id}/pdf`, `model=${doc.model}`)}
                            target="_blank"
                            rel="noreferrer"
                            className="px-2.5 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 text-blue-300 flex items-center gap-1"
                          >
                            <Download className="w-3 h-3" />
                            <span>PDF</span>
                          </a>
                          <button
                            type="button"
                            onClick={async () => {
                              const r = await fetch(
                                buildFiscalUrl(`documents/${doc.id}/xml`, `model=${doc.model}`),
                                { headers: buildHeaders() }
                              );
                              const d = await r.json();
                              if (d.url) window.open(d.url, '_blank');
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1 cursor-pointer"
                          >
                            <FileCode2 className="w-3 h-3" />
                            <span>XML</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
