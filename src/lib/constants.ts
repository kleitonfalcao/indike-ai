import type {
  BonusRuleMode,
  FunnelStage,
  SaleStatus,
  TenantSettings,
  WhatsappTemplate,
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

export const DEFAULT_WHATSAPP_TEMPLATES: WhatsappTemplate[] = [
  {
    id: 'tpl-1',
    title: '1. Convite pessoal — duas oportunidades',
    body: [
      'Oi! Aqui é *{NOME}*.',
      '',
      'Quero te apresentar uma oportunidade ligada à *{EMPRESA}*.',
      '',
      'Pelo *{OPERACAO}*, você escolhe como participar:',
      '• Conhecer opções de consórcio para seus planos;',
      '• Ou indicar pessoas pensando em comprar imóvel, carro ou moto.',
      '',
      'E tem um detalhe interessante: quando sua indicação fecha e o consultor recebe a comissão, *você recebe uma bonificação via Pix*.',
      '',
      'Conheça por aqui:',
      '{LINK}',
    ].join('\n'),
  },
  {
    id: 'tpl-2',
    title: '2. Renda extra — sem precisar vender',
    body: [
      'Você conhece bastante gente? Então essa oportunidade pode te interessar!',
      '',
      'Através do *{OPERACAO}*, você recebe seu próprio link para indicar pessoas interessadas em consórcio da *{EMPRESA}*.',
      '',
      'Você *não precisa vender*, negociar nem cuidar da contratação.',
      '',
      'Se sua indicação fechar e o consultor receber a comissão, *você recebe sua bonificação diretamente via Pix*.',
      '',
      'Veja como funciona:',
      '{LINK}',
    ].join('\n'),
  },
  {
    id: 'tpl-3',
    title: '3. Para profissionais bem relacionados',
    body: [
      'Tenho uma oportunidade para te apresentar!',
      '',
      'Trabalho com soluções de consórcio da *{EMPRESA}* e também com o *{OPERACAO}*, que permite transformar indicações em bonificações.',
      '',
      'É bem simples: você compartilha seu link com pessoas que tenham interesse em comprar um imóvel, veículo ou equipamento.',
      '',
      'Se a indicação fechar e a comissão for recebida pelo consultor, *você ganha sua bonificação via Pix*.',
      '',
      'Conheça os detalhes:',
      '{LINK}',
    ].join('\n'),
  },
  {
    id: 'tpl-4',
    title: '4. Para quem deseja comprar imóvel',
    body: [
      'Está pensando em *comprar um imóvel ou construir*?',
      '',
      'Vale conhecer as soluções de consórcio da *{EMPRESA}*.',
      '',
      'Pelo *{OPERACAO}*, você pode solicitar uma *simulação sem compromisso* e conversar com um especialista para avaliar crédito, parcelas, taxas e condições.',
      '',
      'É uma alternativa de compra planejada que merece entrar na sua comparação.',
      '',
      'Confira por aqui:',
      '{LINK}',
    ].join('\n'),
  },
  {
    id: 'tpl-5',
    title: '5. Para quem deseja comprar carro ou moto',
    body: [
      'Está planejando *trocar de carro ou comprar uma moto*?',
      '',
      'Antes de decidir, vale conhecer as opções de consórcio da *{EMPRESA}*.',
      '',
      'Pelo *{OPERACAO}*, você solicita uma *simulação sem compromisso* e pode avaliar diferentes possibilidades de crédito e parcelas.',
      '',
      'Tudo começa com alguns dados, sem obrigação de contratar.',
      '',
      'Conheça por aqui:',
      '{LINK}',
    ].join('\n'),
  },
  {
    id: 'tpl-6',
    title: '6. Para empresários e produtores rurais',
    body: [
      'Está planejando investir em *máquinas, equipamentos, veículos ou ampliar sua estrutura*?',
      '',
      'Conheça as soluções de consórcio da *{EMPRESA}*.',
      '',
      'Pelo *{OPERACAO}*, você informa seu objetivo e a faixa de crédito desejada para receber uma *simulação sem compromisso* com um especialista.',
      '',
      'Uma ótima alternativa para planejar seus próximos investimentos.',
      '',
      'Acesse por aqui:',
      '{LINK}',
    ].join('\n'),
  },
  {
    id: 'tpl-7',
    title: '7. Convite híbrido — indique ou compre',
    body: [
      'Quero te apresentar o *{OPERACAO}*, uma iniciativa ligada à *{EMPRESA}* com duas possibilidades interessantes:',
      '',
      '1) Conhecer opções de consórcio para realizar seus próprios planos;',
      '2) Participar indicando pessoas que tenham interesse.',
      '',
      'Na segunda opção, quando uma indicação fecha e o consultor recebe a comissão, *você recebe uma bonificação via Pix*.',
      '',
      'Você escolhe como participar:',
      '{LINK}',
    ].join('\n'),
  },
  {
    id: 'tpl-8',
    title: '8. Divulgação em grupos e Status',
    body: [
      'Uma oportunidade interessante para quem está planejando comprar *imóvel, carro, moto ou equipamento*!',
      '',
      'Pelo *{OPERACAO}*, você pode conhecer as soluções de consórcio da *{EMPRESA}*, solicitar uma *simulação sem compromisso* ou participar indicando conhecidos.',
      '',
      'Quem indica pode receber uma *bonificação via Pix* quando a indicação fecha e o consultor recebe a comissão.',
      '',
      'Saiba mais:',
      '{LINK}',
    ].join('\n'),
  },
  {
    id: 'tpl-9',
    title: '9. Follow-up — retomada amigável',
    body: [
      'Oi! Conseguiu conhecer o *{OPERACAO}* que te enviei?',
      '',
      'A proposta é bem prática porque você pode tanto conhecer as soluções de consórcio da *{EMPRESA}* quanto participar indicando pessoas e receber *bonificação via Pix* quando houver fechamento e recebimento da comissão pelo consultor.',
      '',
      'Vale dar uma olhada para entender as possibilidades:',
      '{LINK}',
    ].join('\n'),
  },
  {
    id: 'tpl-10',
    title: '10. Follow-up — pergunta para gerar resposta',
    body: [
      'Conseguiu dar uma olhada na oportunidade ligada à *{EMPRESA}*?',
      '',
      'Fiquei curioso para saber qual das duas possibilidades combina mais com você:',
      '• Conhecer uma opção de consórcio para algum plano seu;',
      '• Ou participar indicando pessoas e receber uma *bonificação via Pix* quando houver fechamento?',
      '',
      'No *{OPERACAO}*, você encontra as duas opções:',
      '{LINK}',
    ].join('\n'),
  },
];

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
  whatsappTemplates: DEFAULT_WHATSAPP_TEMPLATES,
};
