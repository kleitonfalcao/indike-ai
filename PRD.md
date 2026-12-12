# PRD — Indike (Clube de Vantagens & Árvore de Prospecção Contínua)

> **Status:** Em Produção (`https://indike-ai.vercel.app`) · **Última atualização:** 12/12/2026

---

## 1. Visão Geral do Produto
**Indike** é um Micro-SaaS web responsivo (Mobile-First e Desktop) hospedado na **Vercel** com backend **Supabase**, projetado para prospecção contínua e geração infinita de contatos qualificados através de um clube de vantagens com indicação direta — voltado inicialmente ao mercado de consórcios e adaptável a qualquer operação de venda consultiva.

### Propósito Central (Regra de Ouro)
- **Prospecção Infinita sem MMN:** A árvore mapeia a origem de cada contato em níveis ilimitados para manter o funil sempre abastecido, mas **não é Marketing Multinível (MMN)** — a bonificação é **direta (1 para 1)** para quem indicou o comprador.
- **Funil de Recrutamento ("Formatura"):** Indicadores de alto volume podem ser promovidos a **Consultor Oficial** dentro do painel, preservando integralmente seu histórico na árvore.
- **Preparação White-Label & SaaS Anual:** Neutro por padrão (sem nomes ou logotipos de administradoras fixos no código), configurável por operação (`{OPERACAO}` e `{EMPRESA}`) e pronto para comercialização por licença anual com gestão centralizada via Super Admin (`/admin`).
- **Identidade Visual:** Paleta **Grafite Mineral (`#1C1D1F`)** e **Cobre (`#A86544`)**, iniciando em Modo Claro com alternância para Modo Escuro, logos oficiais e de perfil com fundo transparente e imagem Open Graph neutra para prévia de links no WhatsApp.

---

## 2. Arquitetura Técnica, Segurança e LGPD (Produção)

### 2.1. Stack & Banco Multi-Tenant
- **Frontend & API:** Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, API REST versionada em `/api/v1/...` com validação **Zod**.
- **Banco & Autenticação:** Supabase (**PostgreSQL + Auth + Row Level Security**) com isolamento completo por `tenant_id` em 4 tabelas (`tenants`, `people`, `sales`, `bonus_installments`), soft delete (`deleted_at`) e migrations versionadas (`001` a `003`).
- **Hospedagem:** Vercel com deploy contínuo via GitHub (`main`) e HTTPS forçado.

### 2.2. Camadas de Segurança Aplicadas
- **RLS 100% ativo:** Todas as 4 tabelas possuem políticas `TO authenticated` vinculadas a `auth.uid()` e trigger `protect_tenant_billing_fields()` impedindo adulteração de status/validade de assinatura pelo cliente.
- **Segredos isolados no servidor:** `SUPABASE_SERVICE_ROLE_KEY` e `SUPER_ADMIN_EMAIL` existem apenas em módulos server-side (zero exposição no front-end ou histórico Git).
- **Criptografia & Senhas:** Senhas de consultores via bcrypt (Supabase Auth); PINs de 4 dígitos dos indicadores via **Node `scrypt` + salt aleatório de 16 bytes + `timingSafeEqual`**.
- **Anti-abuso e Força Bruta:** Honeypot invisível no formulário público (`?ref=`), rate limit por IP nas rotas públicas e **trava por número de telefone no PIN** (bloqueio de 15 min após 5 erros).
- **Headers HTTP & XSS:** `Content-Security-Policy` (CSP), `Permissions-Policy`, `Strict-Transport-Security` (HSTS), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `poweredByHeader: false` e **zero `dangerouslySetInnerHTML`** em todo o projeto (QR Code via `DataURL`).
- **Blindagem de Importação/Exportação:** Importação `.JSON` limitada a **2 MB** e **2.000 contatos** com validação Zod; exportação `.CSV` protegida contra **CSV Formula Injection**.

### 2.3. Conformidade LGPD & Páginas Institucionais
- Páginas públicas dedicadas: `/privacidade` (Política de Privacidade LGPD), `/termos` (Termos de Uso), `/cookies` (Política de Cookies — apenas cookies estritamente necessários de sessão/tema, sem rastreadores de terceiros) e `/faq` (Perguntas Frequentes para Consultores e Indicadores).
- **Aceite obrigatório no `/login`:** Checkbox obrigatório vinculando Termos, Privacidade e Cookies (registrando `lgpd_accepted_at` e `terms_version` no cadastro).
- **Consentimento no `?ref=ID`:** Checkbox LGPD vinculado à Privacidade e Termos, gravando `lgpd_consent_at`.
- **Canal de Suporte:** Link `Suporte` (`mailto:`) nos rodapés do sistema e na Política de Privacidade.

---

## 3. Fluxos Públicos e de Autenticação

### 3.1. Página Inicial (`/`)
- Acesso rápido ao **Painel do Consultor** (`/login`), à **Área do Indicador** (`/portal`), popup explicativo **"Como funciona o Indike"** e rodapé com FAQ, Termos, Privacidade, Cookies e Suporte.

### 3.2. Vitrine Pública de Captação (`/?ref=CODIGO`)
- **Abertura personalizada:** Exibe `Convite exclusivo de [Primeiro Nome]` (sempre ativo nos links de indicadores; opcional no link raiz via chavinha nos Ajustes), mantendo a prévia do link no WhatsApp neutra.
- **Bifurcação de Intenção (Consórcio primeiro + Popups "Saiba mais"):**
  1. **Card 1 (Pré-selecionado) — "Quero planejar meu patrimônio / Simular consórcio":** Solicita Nome Completo*, WhatsApp* (máscara e validação), PIN de 4 números* (com botão de olho), **Modalidade de Consórcio/Crédito** (lista dinâmica configurável) e **Faixa de Crédito Desejada**. Possui popup **"Saiba mais"** com argumentos de consórcio (sem juros de banco, parcela acessível, lance embutido + FGTS, aposentadoria imobiliária, crédito aplicado e possibilidade de venda de cota contemplada) e nota de compliance.
  2. **Card 2 — "Quero apenas indicar e ganhar bônus":** Solicita Nome Completo*, WhatsApp*, PIN de 4 números* e Chave Pix (opcional). Possui popup **"Saiba mais"** detalhando a parceria (sem precisar vender, divisão de papéis, 4 passos, perfis ideais, não é MMN e bonificação alinhada com o consultor).
- **Deduplicação & Entrega Instantânea:** Evita duplicidade por WhatsApp dentro do mesmo consultor (mantendo o indicador original e gerando alerta na ficha). Ao concluir, entrega na hora o **novo link exclusivo**, **QR Code** e **mensagens prontas para WhatsApp** (3 iniciais + botão `Ver mais`).

### 3.3. Área do Indicador (`/portal`)
- Login com **WhatsApp + PIN de 4 números** (com botão de olho) e fluxo **"Esqueci meu PIN"** que monta mensagem pronta já com Nome + WhatsApp para pedir redefinição ao consultor.
- Exibe contadores de **Indicados Diretos**, **Total na Árvore**, **Bônus a Receber** e **Bônus Já Pago**.
- Exibe **Link Exclusivo**, **QR Code** e **Mensagens Prontas** (3 iniciais + botão `Ver mais`).
- **Autoatendimento Cadastral ("Meus Dados"):** Botão de atalho `Meus Dados` no topo + seção expansível (Nome, WhatsApp somente leitura, E-mail, CPF validado, Chave Pix e Endereço completo com ViaCEP) sincronizada em tempo real com a ficha do consultor (`PATCH /api/v1/public/portal`), com alerta automático quando há bônus a receber sem Chave Pix.

### 3.4. Login e Recuperação do Consultor (`/login` e `/redefinir-senha`)
- Autenticação por e-mail e senha (com botão de olho), criação automática de ambiente/nó raiz no primeiro acesso, aceite LGPD obrigatório e recuperação de senha por e-mail via Supabase Auth (`/redefinir-senha`).

---

## 4. Painel do Consultor (`/dashboard`)

### 4.1. Barra Superior Global & Alertas Diários
- Pesquisa instantânea contextual (filtra na aba em que o usuário está sem trocar de aba à força), botão `+ Novo Cadastro`, modal `Meu Link`, tema Claro/Escuro e Logout.
- **Alertas Diários (Custo Zero):** Banner interno sinalizando retornos (follow-ups) vencidos/hoje e parcelas de bônus vencendo/atrasadas, com ação direta para a aba correspondente.

### 4.2. Aba Dashboard
- Filtro de período: **Todo o Período**, **Mensal** e **Anual**.
- **6 KPIs clicáveis (Drill-down):** Indicações Registradas (quebra por nível), Geraram Venda (quantidade e volume por nível), Volume de Venda Efetuada, Bonificação a Pagar (lista de beneficiários com Pix e acesso à ficha), Bonificação Já Paga e Promovidos a Consultores.
- **Fila de Prospecção & Retornos:** Lista priorizada por data/urgência para contatos sem abordagem inicial ou com follow-up agendado.

### 4.3. Aba Rede (3 Modos + Foco por Subárvore + Filtro de Linha + Impressão A4 + Arquivados)
- **Filtros rápidos:** `Ativos`, `Geladeira (Frios)`, `Todos`, `Sem Contato`, `Quer Comprar`, `Venda Realizada`, `Bônus a Pagar`, `Viraram Consultores`, além de **Etiqueta (Tag)** e seletor dinâmico de **Linha / Nível** (`Todas as linhas`, `Linha 1`, `Linha 2`...).
- **Foco em Subárvore ("Ver linha"):** Qualquer participante com descendentes (`+N na rede`) exibe o botão **`Ver linha`** nos 3 modos (mantendo o clique no card/linha abrindo a edição). Ao focar em uma pessoa, todos os filtros, busca e seletor de linhas passam a operar **relativos àquela pessoa** (exibindo `Linha 1 (N4 geral)` para clareza), com **trilha de navegação (Breadcrumb)** clicável (`Minha Raiz › ...`) e botão **`← Voltar para minha raiz`**.
- **3 Visualizações:** **Lista** (paginada para alto volume), **Detalhes** (cards completos com progresso de parcelas) e **Árvore Visual** (hierarquia ramificada ilimitada com resumo por nível, contadores `+N na rede` e botões **`Expandir tudo` / `Recolher tudo`**).
- **Impressão Limpa A4 (`Imprimir`):** Gera folha de trabalho formatada em A4 paisagem (ou Salvar como PDF) contendo **todos os contatos do filtro ativo** (sem corte de paginação e sem menus do painel), com cabeçalho da operação, escopo, filtros aplicados, checkbox `[ ]`, WhatsApp, modalidade/faixa de crédito e coluna **`Anotações`** para trabalho fora do computador (preservando indentação hierárquica no modo Árvore).
- **Arquivados (Soft Delete):** Modal dedicado para consultar e desarquivar cadastros inativos com segurança.

### 4.4. Aba Pagamentos
- Fila dedicada de parcelas de bonificação ordenadas por vencimento (**Atrasadas**, **Vencendo Hoje**, **Próximas** e **Pagas**), com resumo por indicador, cópia rápida da Chave Pix e baixa individual em 1 clique.

### 4.5. Aba Campanhas / Lotes (Extrator de Recontato)
- Segmentação combinada por **Estágio do Funil** (incluindo Geladeira/Frios), **Intenção**, **Modalidade de Crédito**, **Etiqueta (Tag)**, **Nível na Árvore** (dinâmico) e **Trava Anti-Repetição** (`last_contacted_at`).
- Divisão em lotes seguros (20, 30, 50 ou 100 contatos), exportação compatível com **Flowchat** (`+55 DD 99999-0101, Nome`), `.TXT` e `.CSV` (por lote ou **Baixar Todos**), marcação de lote como abordado e **Disparo Assistido 1-a-1 no WhatsApp**.

### 4.6. Ficha do Participante (`PersonModal` — 3 Abas)
- **Aba Ficha & Funil:**
  - Barra inteligente **Dados Faltantes** (detecta E-mail, CPF, Pix e Endereço vazios e gera pedido pronto para WhatsApp apontando para `/portal`).
  - Seletor pesquisável e alfabético de **Origem (Indicado por)**, Nomenclatura/Papel, redefinição de PIN de 4 números, validação de WhatsApp/CPF/E-mail/CEP (ViaCEP), mini-funil (`Novo`, `Contatado`, `Em Negociação`, `Fechou`, `Frio / Sem Interesse`, `Apenas Indicador`), motivo de perda/geladeira, data de próximo retorno, etiquetas, promoção a Consultor Oficial e campos extras.
- **Aba Vendas & Bônus (1:N):**
  - Múltiplas vendas por cliente, seleção de beneficiário, valor da carta, comissão do consultor, regra de bônus (**Padrão**, **Fixo R$**, **% da Carta** ou **% da Comissão 10x**), parcelamento (**1x a 12x**) com datas individuais, baixa parcela a parcela e controle de status da cota (**Ativa**, **Pausada**, **Cancelada** — cancelando parcelas futuras pendentes — ou **Quitada**).
- **Aba Link & WhatsApp:** Link exclusivo da pessoa, QR Code e envio direto no WhatsApp dela.

### 4.7. Aba Ajustes (5 Sub-abas + Barra Fixa de Salvamento)
- Navegação limpa em 5 sub-abas com detector automático de alterações pendentes e barra fixa inferior (**Descartar / Salvar ajustes**):
  1. **Geral & Bônus:** Identidade White-Label (`{OPERACAO}`, `{EMPRESA}`, chavinha de nome no link raiz), Regra Geral de Bonificação Padrão, Visibilidade dos KPIs no Dashboard e seletor colapsável de **Preset White-Label** (`Consórcio & Planejamento` vs `Em Branco`).
  2. **Papéis & Campos:** Nomenclaturas dos níveis e Construtor de Campos Extras (Texto, Checkbox, Seleção).
  3. **Temas & Catálogo:** Gestão de **Temas de Link (`?tema=...`)** ativáveis/editáveis/personalizáveis, 14 modalidades padrão de consórcio/crédito (Ademicon) com ativação por checkbox + criação/remoção personalizada, e gestão de Etiquetas (Tags) globais.
  4. **Mensagens:** 13 modelos profissionais pré-carregados de copywriting para WhatsApp com variáveis `{NOME}`, `{LINK}`, `{OPERACAO}` e `{EMPRESA}`, toggle `Ativa / Oculta` sem precisar apagar e vínculo opcional de **Tema** por mensagem.
  5. **Backup:** Exportar `.JSON` / `.CSV`, importar `.JSON` validado e alterar senha do consultor (com botão de olho).

### 4.8. Rodapé do Painel
- Modais interativos **"Como funciona o Indike"** e **"Guia do Sistema (Mapa de Funcionalidades)"**, além de links para `/faq`, `/termos`, `/privacidade`, `/cookies` e **Suporte**.

---

## 5. Super Painel Admin (`/admin`) — Licenciamento SaaS Anual
- Acesso restrito exclusivamente ao `SUPER_ADMIN_EMAIL` via URL direta `/admin`.
- Visão consolidada de todos os consultores cadastrados com KPIs globais (Total, Ativos Anuais, Em Teste/Degustação, Expirados/Suspensos), busca instantânea (e-mail, operação, código ou anotação) e filtros de status.
- Ações em 1 clique por consultor: **`+1 Ano (Pago)`**, **`+30d Degustação`**, **`+7d Trial`**, **`Editar`** (validade customizada e anotações) e **`Suspender`**.
- Banner de validade e tela de bloqueio automático para consultores com licença expirada/suspensa (oculto para o Super Admin), com botão de ativação/renovação via WhatsApp já preenchido com código da operação, nome, e-mail e telefone.

---

## 6. Roadmap Futuro (Evoluções Opcionais)
- Checkout automatizado anual (Pix/Cartão via gateway + webhook renovando `plan_expires_at` automaticamente).
- Domínios customizados por consultor White-Label.
- Proteção CAPTCHA invisível (Cloudflare Turnstile / Vercel BotID) caso passe a rodar tráfego pago de alto volume no `?ref=`.
