import type {
  BonusRuleMode,
  FunnelStage,
  SaleStatus,
  TenantSettings,
} from '@/types/domain';

export const INTEREST_GOALS = [
  'Imóvel',
  'Automóvel',
  'Motocicleta',
  'Pesados / Agro',
  'Serviços',
] as const;

export const CREDIT_RANGES = [
  'Até R$ 50 mil',
  'R$ 50 mil a R$ 100 mil',
  'R$ 100 mil a R$ 250 mil',
  'R$ 250 mil a R$ 500 mil',
  'Acima de R$ 500 mil',
] as const;

export const FUNNEL_STAGE_LABELS: Record<FunnelStage, string> = {
  new: 'Novo Lead',
  contacted: 'Contatado',
  negotiating: 'Em Simulação',
  closed: 'Venda Fechada',
  cold: 'Frio / Sem Interesse',
  referrer_only: 'Apenas Indicador',
};

export const SALE_STATUS_LABELS: Record<SaleStatus, string> = {
  active: 'Ativa',
  paused: 'Inadimplente / Pausada',
  cancelled: 'Cancelada',
  paid_off: 'Quitada',
};

export const BONUS_RULE_LABELS: Record<BonusRuleMode, string> = {
  fixed: 'Valor Fixo (R$)',
  percent_sale: '% sobre a Carta',
  percent_commission: '% sobre a Comissão (10x)',
};

export const LOSS_REASONS = [
  'Sem orçamento agora',
  'Vai esperar alguns meses',
  'Já tem financiamento',
  'Optou por outra opção',
  'Apenas indicador',
  'Sem retorno / Não respondeu',
] as const;

export const SUGGESTED_TAGS = [
  'Imóvel',
  'Automóvel',
  'Moto',
  'Pesados / Agro',
  'Quente',
  'Bom Indicador',
  'Recontato',
] as const;

export const DEFAULT_TENANT_SETTINGS: TenantSettings = {
  companyName: '',
  defaultBonus: {
    mode: 'fixed',
    value: 300,
    defaultInstallments: 1,
    defaultCommissionRate: 2.0,
  },
  roles: ['Indicador', 'Parceiro', 'Embaixador', 'Consultor Oficial'],
  customFields: [],
  visibleKpis: {
    registrations: true,
    salesCount: true,
    salesVolume: true,
    bonusPending: true,
    bonusPaid: true,
    promotedConsultants: true,
  },
  whatsappTemplates: [
    {
      id: 'tpl-1',
      title: 'Convite Direto (Clube de Vantagens)',
      body: 'Oi! Entrei no clube de indicações {OPERACAO} e lembrei de você. Se você conhece alguém pensando em imóvel, carro ou moto sem juros de financiamento — ou quiser indicar e ganhar bônus no Pix — é só acessar meu link: {LINK}',
    },
    {
      id: 'tpl-2',
      title: 'Foco em Renda Extra',
      body: 'Tudo bem? Estou participando do {OPERACAO}. Você indica conhecidos que queiram simular consórcio e recebe bônus direto no Pix quando a venda fecha. Cadastro leva 30 segundos pelo meu link: {LINK}',
    },
    {
      id: 'tpl-3',
      title: 'Foco em Simulação de Crédito',
      body: 'Olá! Se você ou alguém da sua família está planejando comprar imóvel, carro, moto ou maquinário pagando menos que financiamento, dá pra fazer uma simulação sem compromisso aqui pelo meu convite do {OPERACAO}: {LINK}',
    },
  ],
};
