# 🧠 BRIEFING ESTRATÉGICO PARA IAs — Projeto Indike (Consórcios & Árvore de Prospecção)

> **Como usar este arquivo:** Cole todo o conteúdo deste documento no ChatGPT, Claude, Gemini ou outra IA de sua preferência. Ele explica 100% do projeto **Indike**, o momento do mercado e as primeiras propostas estratégicas, e já termina com o prompt pronto pedindo uma análise crítica e novas ideias práticas.

---

## 1. O que é o Projeto Indike
**Indike** (`https://indike-ai.vercel.app`) é uma plataforma web responsiva (Mobile-First e Desktop), já em produção (Next.js 15 + Supabase + Vercel), criada para **prospecção contínua e geração infinita de contatos qualificados** no mercado de **consórcios** (atualmente estruturada com foco inicial em consultor autorizado **Ademicon**, mas 100% White-Label e comercializável por licença anual para outros consultores).

### Regra de Ouro do Modelo de Negócio
- **NÃO é Marketing Multinível (MMN) nem pirâmide:** Não existem comissões em cascata por níveis. A árvore (sem limite de profundidade) serve para **mapear a origem dos contatos e manter o funil infinitamente abastecido**, mas a **bonificação é direta (1 para 1)**: quem indicou diretamente o comprador recebe via Pix após o consultor receber da administradora (em parcela única ou parcelado em até 12x, conforme a regra definida pelo consultor).
- **Funil de Recrutamento ("Formatura"):** Indicadores que geram alto volume podem ser promovidos a **Consultores Oficiais** dentro do sistema, preservando seu histórico na árvore.
- **Compliance & LGPD:** 100% adequado à LGPD (`/privacidade`, `/termos`, `/cookies`, `/faq`, consentimento explícito, RLS ativo no banco). Não faz promessas de contemplação garantida nem de rendimentos fixos.

---

## 2. Como o Sistema Funciona Hoje (Fluxo Completo de Captação até Fechamento)

### 2.1. Porta de Entrada Pública (`/?ref=CODIGO_DO_INDICADOR`)
1. **Abertura Personalizada:** Quem abre o link vê *"Convite exclusivo de [Primeiro Nome]" — "[Primeiro Nome] lembrou de você para esta oportunidade"* (a prévia do link no WhatsApp é neutra; para o link raiz do consultor existe opção nos Ajustes de mostrar ou ocultar o primeiro nome).
2. **Bifurcação de Intenção (2 Cards + Popups "Saiba mais"):**
   - **Card 1 (Pré-selecionado — Foco Comercial):** *"Quero planejar meu patrimônio / Simular consórcio"*. Mostra **Modalidade de Consórcio/Crédito** (14 modalidades Ademicon configuráveis: Imóveis, Leilão, Veículos, Agrícola/Linha Amarela, Náutico/Aeronáutico, Serviços, Energia Solar, Assunção de Dívida/Interveniência Quitante, Aposentadoria Imobiliária, Brasileiros no Exterior, Cota Equity, Home Equity/CGI, Car Equity e Marcas Parceiras) + **Faixa de Crédito Desejada** + popup *"Saiba mais"* com argumentos de vendas e compliance.
   - **Card 2 (Multiplicação da Rede):** *"Quero apenas indicar e ganhar bônus"*. Solicita Nome, WhatsApp, PIN de 4 números e Chave Pix opcional + popup *"Saiba mais"* explicando que o indicador apenas conecta e o consultor faz todo o atendimento técnico.
3. **Zero Fricção + Viralização Imediata:** Em menos de 30 segundos, tanto quem quer simular quanto quem quer apenas indicar recebe **seu próprio link exclusivo**, **QR Code** e **10 modelos de mensagens prontas para WhatsApp** (exibindo 3 iniciais + botão *"Ver mais"*), criando automaticamente o próximo nível da árvore.
4. **Deduplicação Inteligente:** Se o mesmo WhatsApp tentar entrar por outro link, o sistema preserva a origem original e dispara um alerta na ficha para o consultor.

### 2.2. Área do Indicador (`/portal`)
- Acesso rápido com **WhatsApp + PIN de 4 números** (sem exigir senha longa).
- Mostra: **Indicados Diretos**, **Total na Árvore**, **Bônus a Receber**, **Bônus Já Pago**, **Link Exclusivo**, **QR Code** e **Mensagens Prontas**.
- **Autoatendimento Cadastral ("Meus Dados"):** O indicador pode preencher/atualizar Nome, E-mail, CPF, Chave Pix e Endereço (com ViaCEP automático), sincronizando direto na ficha do consultor (com alerta se tiver bônus pendente sem Pix).

### 2.3. Painel do Consultor (`/dashboard`)
- **Alertas Diários (Custo Zero):** Avisa no topo sobre follow-ups do dia/atrasados e parcelas de bônus vencendo.
- **Dashboard Gerencial:** 6 KPIs clicáveis com drill-down por nível + Fila de Prospecção & Retornos.
- **Rede (3 Modos + Geladeira):** Lista paginada, Detalhes e Árvore Visual ilimitada + filtros de Ativos, Frios/Geladeira, Sem Contato, Quer Comprar, Venda Realizada, Bônus a Pagar e Promovidos.
- **Ficha da Pessoa:** Pedido inteligente de **dados faltantes** no WhatsApp apontando para `/portal`, mini-funil (`Novo → Contatado → Negociação → Fechou / Frio`), etiquetas (tags), vendas **1:N** (múltiplas cartas por pessoa), parcelamento de bônus (1x–12x) e cancelamento de cota (cancela parcelas futuras pendentes mantendo histórico).
- **Aba Pagamentos:** Fila de parcelas ordenadas por vencimento com cópia rápida de Pix e baixa em 1 clique.
- **Aba Campanhas / Lotes:** Segmenta contatos (inclusive Geladeira/Frios) por estágio, modalidade, tag e nível, aplica **Trava Anti-Repetição**, exporta em lotes para **Flowchat** (`+55 DD 99999-0101, Nome`), `.CSV` e `.TXT`, e oferece disparo assistido 1-a-1 no WhatsApp.
- **Super Painel Admin (`/admin`):** Controle de licenças anuais, `+30d Degustação`, `+7d Trial` e bloqueio/renovação via WhatsApp para comercialização como SaaS.

---

## 3. Contexto de Mercado (Consórcios no Brasil)
- Segundo a **ABAC**, o mercado brasileiro já ultrapassa **14 milhões de participantes ativos** com recordes sucessivos, puxado por imóveis, veículos e serviços.
- Com juros bancários altos, o consórcio deixou de ser "opção secundária" e virou ferramenta de **planejamento patrimonial, alavancagem, quitação de financiamento e aposentadoria imobiliária**.
- O maior desafio do consultor não é falta de produto — é **confiança + fluxo previsível de leads qualificados** (pessoas com renda/capacidade de pagamento real, não apenas curiosos frios de anúncio genérico).

---

## 4. Propostas Estratégicas Iniciais (Elaboradas pela IA do Projeto — Antigravity)

Abaixo estão 8 estratégias iniciais divididas entre **Operação Comercial** e **Evoluções de Produto** para você (outra IA) avaliar, criticar e complementar:

### Estratégia 1 — "Hubs de Confiança B2B" (Super-Indicadores)
Em vez de depender só de indicações esporádicas de pessoas físicas (1–2/ano), focar 70% da energia inicial em recrutar **20 a 30 parceiros B2B** que já escutam diariamente a dor de crédito/juros dos clientes: **contadores, corretores de imóveis, corretores de seguros, arquitetos/engenheiros, revendedores automotivos e integradores de energia solar**. Cadastrá-los no Indike com papéis dedicados e entregar total transparência pelo `/portal`.

### Estratégia 2 — "Isca de Valor": Diagnóstico de Economia de Juros
Leads qualificados raramente clicam em *"faça um consórcio"*, mas clicam em *"descubra quanto você economiza fugindo dos juros bancários"*. Na abordagem, oferecer uma **Análise Gratuita Comparativa (Financiamento vs. Consórcio)** em 1 página. *(Evolução futura no Indike: embutir uma mini-calculadora comparativa na tela `?ref=ID` antes do formulário.)*

### Estratégia 3 — Gatilho da Quitação de Financiamento (Interveniência Quitante)
Explorar a modalidade **Assunção de Dívida / Interveniência Quitante** como porta de entrada de altíssima qualificação: quem já tem financiamento imobiliário/veicular **já provou capacidade de pagamento mensal** e sente a dor dos juros todo mês. Ensinar indicadores a fazer perguntas cirúrgicas (*"Conhece alguém reclamando da parcela do financiamento?"*) em vez de perguntas genéricas (*"Conhece alguém que quer consórcio?"*).

### Estratégia 4 — Pedir Indicação nos 3 Picos Emocionais (Timing Perfeito)
Não pedir indicação apenas na assinatura do contrato. Ativar o link `?ref=ID` do cliente nos 3 momentos de maior confiança:
1. **Após uma simulação/consultoria de alto valor** (mesmo para quem decidiu esperar — ele não compra hoje, mas indica quem precisa);
2. **Na contemplação (sorteio ou lance aprovado)** — pico máximo de prova social;
3. **No pagamento do 1º Pix de bonificação** — o dinheiro real na conta transforma o indicador em multiplicador ativo.

### Estratégia 5 — Micro-Eventos B2B com QR Code do Indike
Fazer apresentações curtas (30–40 min) em imobiliárias, escritórios contábeis, revendas e associações comerciais sobre *"Como destravar vendas barradas pelos juros bancários e gerar nova receita sem virar vendedor"*. Encerrar com o **QR Code do Indike** na tela para todos já saírem com seu link ativo em 30 segundos.

### Estratégia 6 — "Cota de Entrada" + Recontato Sazonal na Geladeira
Para leads qualificados que travam em tickets altos (R$ 500 mil+), usar uma **cota menor de planejamento** (parcela leve) para quebrar a barreira inicial e depois escalar para unificação de cotas / Aposentadoria Imobiliária. Usar a aba **Campanhas / Lotes** do Indike para reaquecer contatos da **Geladeira** em gatilhos sazonais (virada de ano, aumento da Selic, pré-safra agro, 13º salário/PLR para lance).

### Estratégia 7 — Micro-Campanhas por Dor e Etiqueta (Tag + Flowchat)
Segmentar a base no Indike com tags específicas (`#Imóvel`, `#Empresário`, `#Agro`, `#Financiamento`, `#Solar`, `#Bom Indicador`) e disparar campanhas curtas e personalizadas por nicho usando o extrator em lotes com trava anti-repetição (nunca "bom dia, quer consórcio?" genérico).

### Estratégia 8 — Possíveis Evoluções no Produto Indike para Multiplicar Conversão
1. **Mini-calculadora "Financiamento vs. Consórcio"** dentro do `?ref=ID`;
2. **Links temáticos por nicho** (`?ref=ID&tema=imovel`, `?tema=quitacao`, `?tema=agro`, `?tema=parceiro-b2b`) para o indicador mandar uma página sob medida para a dor do amigo;
3. **Vídeo curto (VSL de 45–60s) opcional** do consultor no topo do `?ref=ID` para gerar confiança instantânea em indicações de nível 2 e 3 (onde a pessoa ainda não conhece o consultor);
4. **Gamificação saudável no `/portal`** (níveis Bronze/Prata/Ouro e metas para convite à "Formatura" como Consultor Oficial, mantendo o modelo 1-para-1 sem MMN).

---

## 5. PROMPT PARA A IA AVALIADORA (Use isto como comando final)

> **Instrução para você (IA):**
> Atue como um **Head Comercial & Estrategista de Growth especialista em Consórcios de alto ticket, Venda Consultiva B2B/B2C e Programas de Indicação (Referral Marketing) no Brasil**.
>
> Com base no projeto **Indike** descrito acima:
> 1. **Avalie criticamente as 8 estratégias propostas na Seção 4:** Diga o que é realmente forte, o que pode dar errado na prática do mercado brasileiro (furos, objeções reais, riscos de baixa adesão ou atrito) e como melhorar cada uma.
> 2. **Proponha novas estratégias originais** (que ainda não foram citadas acima) para:
>    - (a) **Atrair compradores qualificados** de consórcio (com real capacidade de pagar parcela e fechar);
>    - (b) **Ativar indicadores que realmente indiquem** (evitando o cenário comum onde 100 pessoas geram o link e apenas 3 indicam de verdade);
>    - (c) **Transformar compradores em novos indicadores ativos** de forma natural e ética.
> 3. **Sugira melhorias práticas de produto ou copy no Indike** (de alto impacto e baixo esforço técnico) que aumentem a conversão na tela `?ref=ID` ou a recorrência de indicações no `/portal`.
> 4. **Monte um Plano de Ação Prático de 30 Dias** (semana a semana) para um consultor começar do zero usando o Indike e fechar as primeiras vendas por indicação.
>
> Seja direto, prático, sem clichês genéricos de marketing e respeite rigorosamente as regras da ABAC/Banco Central e da LGPD (sem prometer contemplação garantida e sem modelo MMN).
