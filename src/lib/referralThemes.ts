import {
  DEFAULT_CREDIT_OBJECTIVES,
  DEFAULT_WHATSAPP_TEMPLATES,
  SUGGESTED_TAGS,
} from '@/lib/constants';
import type {
  BusinessPresetId,
  ReferralThemeItem,
  TenantSettings,
  WhatsappTemplate,
} from '@/types/domain';

export const DEFAULT_CONSORTIUM_THEMES: ReferralThemeItem[] = [
  {
    id: 'imovel',
    label: 'Imóvel',
    headline: 'lembrou de você para planejar seu próximo imóvel',
    subtitle:
      'Compare caminhos para comprar, construir, reformar ou montar renda passiva imobiliária sem juros bancários e com parcela planejada.',
    objectiveLabel: 'Consórcio de Imóveis (compra, construção, reforma e terrenos)',
    enabled: true,
  },
  {
    id: 'veiculo',
    label: 'Veículo',
    headline: 'lembrou de você para planejar seu próximo veículo',
    subtitle:
      'Avalie cenários para comprar ou trocar carro, moto, caminhão ou frota com planejamento inteligente e poder de compra à vista.',
    objectiveLabel: 'Consórcio de Veículos (carros, motos, caminhões e frotas)',
    enabled: true,
  },
  {
    id: 'quitacao',
    label: 'Quitação',
    headline: 'compartilhou uma alternativa para estudar seu financiamento',
    subtitle:
      'Entenda como funciona o estudo de planejamento e quitação de financiamento após contemplação, conforme regras do grupo e perfil financeiro.',
    objectiveLabel: 'Assunção de Dívida / Interveniência Quitante (quitação de financiamento)',
    enabled: true,
  },
  {
    id: 'agro',
    label: 'Agro',
    headline: 'lembrou de você para planejar máquinas e estrutura agro',
    subtitle:
      'Compare opções para tratores, máquinas, linha amarela, energia solar e expansão rural com parcelas planejadas.',
    objectiveLabel: 'Consórcio Agrícola e Linha Amarela (tratores, máquinas e implementos)',
    enabled: true,
  },
  {
    id: 'empresarial',
    label: 'Empresas',
    headline: 'compartilhou soluções patrimoniais para sua empresa',
    subtitle:
      'Avalie planejamento para sede própria, frota, energia solar ou projetos estruturados sem descapitalizar o caixa do negócio.',
    objectiveLabel: 'Aposentadoria Imobiliária e Projetos Estruturados',
    enabled: true,
  },
];

export const BLANK_WHATSAPP_TEMPLATES: WhatsappTemplate[] = [
  {
    id: 'tpl-blank-1',
    title: '1. Convite pessoal (curto e humano)',
    enabled: true,
    body: [
      'Oi! Aqui é *{NOME}*.',
      '',
      'Lembrei de você porque conheço uma operação muito séria ligada à *{EMPRESA}* e quero te apresentar pelo *{OPERACAO}*.',
      '',
      'Você pode solicitar um atendimento sem compromisso ou participar indicando conhecidos para ganhar bonificação via Pix.',
      '',
      'Veja por aqui:',
      '{LINK}',
    ].join('\n'),
  },
  {
    id: 'tpl-blank-2',
    title: '2. Renda extra — indique sem precisar vender',
    enabled: true,
    body: [
      'Você conhece bastante gente? Pelo *{OPERACAO}*, você gera seu próprio link para indicar contatos interessados nas soluções da *{EMPRESA}*.',
      '',
      'Você *não precisa vender* nem negociar — o especialista conduz tudo e, quando fecha, você recebe sua bonificação via Pix.',
      '',
      'Conheça os detalhes:',
      '{LINK}',
    ].join('\n'),
  },
  {
    id: 'tpl-blank-3',
    title: '3. Follow-up amigável',
    enabled: true,
    body: [
      'Oi! Conseguiu dar uma olhada no convite do *{OPERACAO}* que te enviei?',
      '',
      'Fique à vontade para tirar dúvidas ou gerar seu próprio link de indicação por aqui:',
      '{LINK}',
    ].join('\n'),
  },
];

export const PURCHASE_WINDOW_OPTIONS_BY_PRESET: Record<BusinessPresetId, readonly string[]> = {
  consorcio: [
    'Planejando em até 12 meses (tenho reserva/FGTS para lance)',
    'Planejando de 1 a 3 anos (somente parcela mensal)',
    'Quero comparar cenários e entender como funciona',
  ],
  custom: [
    'Tenho interesse imediato (próximos 30 dias)',
    'Estou planejando para os próximos 2 a 6 meses',
    'Quero apenas conhecer e tirar dúvidas sem compromisso',
  ],
};

/** Generate URL-safe slug ID for custom referral themes created by the consultant. */
export function slugifyThemeId(label: string): string {
  const base = label
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 28);
  return base || `tema-${Date.now().toString(36)}`;
}

/** Resolve configured referral themes (falls back to consortium defaults for legacy tenants). */
export function resolveConfiguredThemes(
  themes: ReferralThemeItem[] | undefined,
  preset: BusinessPresetId = 'consorcio',
): ReferralThemeItem[] {
  if (Array.isArray(themes)) return themes;
  return preset === 'custom' ? [] : DEFAULT_CONSORTIUM_THEMES;
}

/** Return only enabled referral themes for public links and /portal. */
export function resolveActiveThemes(
  themes: ReferralThemeItem[] | undefined,
  preset: BusinessPresetId = 'consorcio',
): ReferralThemeItem[] {
  return resolveConfiguredThemes(themes, preset).filter((item) => item.enabled);
}

/** Match a ?tema= slug against active themes. */
export function findActiveThemeBySlug(
  themes: ReferralThemeItem[],
  slug?: string | null,
): ReferralThemeItem | null {
  const normalized = (slug ?? '').trim().toLowerCase();
  if (!normalized || normalized === 'geral') return null;
  return themes.find((item) => item.enabled && item.id.toLowerCase() === normalized) ?? null;
}

/** Pick the best matching active objective for a selected theme. */
export function matchObjectiveForTheme(
  objectives: string[],
  theme: ReferralThemeItem | null,
): string {
  if (objectives.length === 0) return '';
  if (!theme?.objectiveLabel) return objectives[0];
  const exact = objectives.find((obj) => obj === theme.objectiveLabel);
  if (exact) return exact;
  const partial = objectives.find((obj) =>
    obj.toLowerCase().includes(theme.label.toLowerCase()),
  );
  return partial ?? objectives[0];
}

/** Filter enabled templates and prioritize those linked to the chosen theme. */
export function resolveTemplatesForTheme(
  templates: WhatsappTemplate[],
  selectedThemeId: string,
): WhatsappTemplate[] {
  const active = templates.filter((tpl) => tpl.enabled !== false);
  const pool = active.length > 0 ? active : templates;
  if (!selectedThemeId || selectedThemeId === 'geral') {
    const general = pool.filter((tpl) => !tpl.themeId);
    return general.length > 0 ? general : pool;
  }
  const linked = pool.filter((tpl) => tpl.themeId === selectedThemeId);
  const universal = pool.filter((tpl) => !tpl.themeId);
  return [...linked, ...universal];
}

/** Build a clean preset patch for either Consortium or Blank/Custom White-Label onboarding. */
export function buildBusinessPresetPatch(
  preset: BusinessPresetId,
  current: TenantSettings,
): TenantSettings {
  if (preset === 'custom') {
    return {
      ...current,
      businessPreset: 'custom',
      roles: ['Indicador', 'Parceiro', 'Consultor Oficial'],
      availableTags: ['Quente', 'Bom Indicador', 'Recontato'],
      creditObjectives: [],
      referralThemes: [],
      whatsappTemplates: BLANK_WHATSAPP_TEMPLATES,
    };
  }
  return {
    ...current,
    businessPreset: 'consorcio',
    roles: ['Indicador', 'Parceiro', 'Embaixador', 'Consultor Oficial'],
    availableTags: [...SUGGESTED_TAGS],
    creditObjectives: DEFAULT_CREDIT_OBJECTIVES,
    referralThemes: DEFAULT_CONSORTIUM_THEMES,
    whatsappTemplates: DEFAULT_WHATSAPP_TEMPLATES,
  };
}
