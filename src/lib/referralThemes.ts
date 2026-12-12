import type { WhatsappTemplate } from '@/types/domain';

export type ReferralThemeId =
  | 'geral'
  | 'imovel'
  | 'veiculo'
  | 'quitacao'
  | 'agro'
  | 'empresarial';

export interface ReferralThemeConfig {
  id: ReferralThemeId;
  label: string;
  headline: string;
  subtitle: string;
  objectiveKeywords: string[];
  shortTemplateTitle: string;
  shortTemplateBody: string;
}

export const REFERRAL_THEMES: ReferralThemeConfig[] = [
  {
    id: 'geral',
    label: 'Geral',
    headline: 'lembrou de você para esta oportunidade',
    subtitle:
      'Boas oportunidades valem ser compartilhadas — seja para planejar seu próximo patrimônio sem juros abusivos ou para transformar seus contatos em renda extra.',
    objectiveKeywords: [],
    shortTemplateTitle: '',
    shortTemplateBody: '',
  },
  {
    id: 'imovel',
    label: 'Imóvel',
    headline: 'lembrou de você para planejar seu próximo imóvel',
    subtitle:
      'Compare caminhos para comprar, construir, reformar ou montar renda passiva imobiliária sem juros bancários e com parcela planejada.',
    objectiveKeywords: ['imóv', 'imov', 'aposentadoria', 'leilão'],
    shortTemplateTitle: 'Curta sob medida — Imóvel',
    shortTemplateBody:
      'Oi! Lembrei de você porque estou acompanhando um planejamento bem sério para imóvel pela *{EMPRESA}* (sem juros de banco, com opção de lance e FGTS).\n\nSe quiser comparar cenários sem compromisso, preencha rapidinho aqui:\n{LINK}',
  },
  {
    id: 'veiculo',
    label: 'Veículo',
    headline: 'lembrou de você para planejar seu próximo veículo',
    subtitle:
      'Avalie cenários para comprar ou trocar carro, moto, caminhão ou frota com planejamento inteligente e poder de compra à vista.',
    objectiveKeywords: ['veíc', 'veic', 'carro', 'moto'],
    shortTemplateTitle: 'Curta sob medida — Veículo',
    shortTemplateBody:
      'Oi! Lembrei de você que está pensando em trocar de carro/moto. Tem uma opção planejada pela *{EMPRESA}* sem juros bancários que vale entrar na sua comparação.\n\nDá uma olhada e pede uma simulação sem compromisso por aqui:\n{LINK}',
  },
  {
    id: 'quitacao',
    label: 'Quitação',
    headline: 'compartilhou uma alternativa para estudar seu financiamento',
    subtitle:
      'Entenda como funciona o estudo de planejamento e quitação de financiamento após contemplação, conforme regras do grupo e perfil financeiro.',
    objectiveKeywords: ['assunção', 'interveniência', 'quitação', 'home equity'],
    shortTemplateTitle: 'Curta sob medida — Estudo de Financiamento',
    shortTemplateBody:
      'Oi! Lembrei de você comentando sobre parcela de financiamento. Um consultor da *{EMPRESA}* faz um estudo gratuito para avaliar se vale usar planejamento de consórcio para reorganizar ou quitar após contemplação.\n\nSe quiser conversar sem compromisso:\n{LINK}',
  },
  {
    id: 'agro',
    label: 'Agro',
    headline: 'lembrou de você para planejar máquinas e estrutura agro',
    subtitle:
      'Compare opções para tratores, máquinas, linha amarela, energia solar e expansão rural com parcelas planejadas.',
    objectiveKeywords: ['agrí', 'agri', 'linha amarela', 'solar'],
    shortTemplateTitle: 'Curta sob medida — Agro & Máquinas',
    shortTemplateBody:
      'Oi! Lembrei de você para planejamento de máquinas, implementos ou estrutura rural pela *{EMPRESA}* sem comprometer o caixa com juros altos.\n\nSe quiser avaliar cenários com um especialista:\n{LINK}',
  },
  {
    id: 'empresarial',
    label: 'Empresas',
    headline: 'compartilhou soluções patrimoniais para sua empresa',
    subtitle:
      'Avalie planejamento para sede própria, frota, energia solar ou projetos estruturados sem descapitalizar o caixa do negócio.',
    objectiveKeywords: ['aposentadoria', 'solar', 'veíc', 'imóv', 'home equity'],
    shortTemplateTitle: 'Curta sob medida — Empresas & Frota',
    shortTemplateBody:
      'Oi! Lembrei de você porque conheço um consultor da *{EMPRESA}* que monta planejamento para empresas (sede, frota, solar ou capital patrimonial) sem juros de banco.\n\nVale uma conversa rápida para comparar cenários:\n{LINK}',
  },
];

export const PURCHASE_WINDOW_OPTIONS = [
  'Planejando em até 12 meses (tenho reserva/FGTS para lance)',
  'Planejando de 1 a 3 anos (somente parcela mensal)',
  'Quero comparar cenários e entender como funciona',
] as const;

/** Resolve a URL ?tema= slug safely into a known theme config. */
export function resolveReferralTheme(slug?: string | null): ReferralThemeConfig {
  const normalized = (slug ?? '').trim().toLowerCase();
  return REFERRAL_THEMES.find((item) => item.id === normalized) ?? REFERRAL_THEMES[0];
}

/** Pick the best matching active credit objective for a chosen theme. */
export function matchObjectiveForTheme(
  objectives: string[],
  theme: ReferralThemeConfig,
): string {
  if (objectives.length === 0) return '';
  if (theme.objectiveKeywords.length === 0) return objectives[0];
  const found = objectives.find((obj) => {
    const lower = obj.toLowerCase();
    return theme.objectiveKeywords.some((kw) => lower.includes(kw));
  });
  return found ?? objectives[0];
}

/** Filter templates enabled for referrers (falls back to all if none enabled). */
export function resolveActiveTemplates(templates: WhatsappTemplate[]): WhatsappTemplate[] {
  const active = templates.filter((tpl) => tpl.enabled !== false);
  return active.length > 0 ? active : templates;
}
