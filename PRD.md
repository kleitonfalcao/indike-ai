# PRD — Indike (Clube de Vantagens & Árvore de Prospecção Contínua)

## 1. Visão Geral do Produto
**Indike** é uma aplicação web responsiva (Mobile-First e Desktop) hospedada na **Vercel**, projetada para prospecção contínua e geração infinita de contatos qualificados através de um modelo de clube de vantagens e indicação direta, voltado inicialmente ao mercado de consórcios e adaptável a qualquer operação de venda consultiva.

### Propósito Central (Regra de Ouro)
- **Clube de Vantagens com Prospecção Infinita:** Cada participante recebe um link exclusivo com a identidade do **Indike** (ou o nome personalizado configurado pelo consultor), incentivando o compartilhamento orgânico no WhatsApp sem resistência comercial.
- **Não é Marketing Multinível (MMN) com repasses em cascata:** A árvore mapeia a origem de cada contato em níveis ilimitados para que o consultor nunca fique sem leads para abordar, mas a bonificação financeira é **direta (1 para 1)** para quem gerou o contato da venda.
- **Funil de Recrutamento ("Formatura"):** Quando um indicador percebe que o retorno é atrativo e passa a gerar volume recorrente, o consultor pode promovê-lo a **Consultor Oficial** dentro do sistema, encerrando o ciclo de bônus pontual externo e integrando-o ao time comercial (preservando todo o histórico da árvore).
- **Neutralidade & Preparação White-Label:** Não exibe nomes ou logotipos de administradoras específicas por padrão, permitindo uso imediato pelo consultor e futura comercialização como **Micro-SaaS** (assinatura mensal ou implantação personalizada).

---

## 2. Arquitetura Técnica e Segurança

### Fase 1 (Atual — Hospedagem Vercel + Base Local Criptografada)
- **Stack:** HTML5, CSS3 moderno (variáveis CSS, layout responsivo Mobile/Desktop) e JavaScript ES6+ modular (estrutura estática otimizada para deploy imediato na Vercel).
- **Segurança Local (Proteção contra Inspeção no Navegador):**
  - Os dados são armazenados localmente (`localStorage`), mas **nunca em texto legível**.
  - **Login:** Senha mestra definida no primeiro acesso, validada via hash **SHA-256 + Salt** (sem senha exposta no código-fonte ou no armazenamento).
  - **Criptografia de Dados:** O cofre de dados é cifrado com **AES-GCM (256 bits)** derivado da senha via `PBKDF2`. Ao inspecionar o navegador (`F12 > Application`), nomes, CPFs, telefones e valores financeiros permanecem ilegíveis.
- **Portabilidade e Backup:** Exportação e importação completa em `.JSON` e exportação de relatórios em `.CSV`.

### Fase 2 (Evolução Planejada — Nuvem / SaaS Multi-Tenant)
- Modelagem de dados estruturada com IDs únicos (`id`, `parentId`) e separação entre `settings` e `people`, pronta para migração futura para **Supabase (PostgreSQL + Auth + Row Level Security)** com isolamento por `tenant_id`.

---

## 3. Fluxos de Usuário

### 3.1. Fluxo Público — Link de Indicação Sem Fricção (`?ref=ID_DO_INDICADOR`)
Ao acessar o link de um indicador (ex: `.../indike?ref=IND-XXXXX`), o visitante encontra uma interface amigável com identidade de clube de vantagens, sem senha e sem burocracia:
1. **Bifurcação de Intenção (Logo no topo):**
   - **Opção A — "Quero apenas indicar e ganhar bônus" (Zero Fricção):** Solicita apenas **Nome Completo***, **WhatsApp*** e **Chave Pix** (opcional no cadastro inicial).
   - **Opção B — "Tenho interesse em simular consórcio" (Qualificação de Lead):** Além dos campos básicos, exibe seletores rápidos de **Objetivo** (Imóvel, Automóvel, Motocicleta, Pesados/Agro, Serviços) e **Faixa de Crédito Desejada**, destacando o contato como prioridade na fila comercial.
2. **Geração Instantânea de Link + Copywriting de Alta Conversão:**
   - Após o envio, o novo participante recebe imediatamente **seu próprio link exclusivo do Indike** (criando automaticamente o próximo nível na árvore) acompanhado de **3 modelos de mensagens persuasivas** prontas para copiar ou enviar em 1 clique via API do WhatsApp (`wa.me/?text=...`).

### 3.2. Fluxo Administrativo — Painel do Consultor
1. **Tela de Login:** Autenticação via senha mestra + alternância de tema Claro/Escuro (inicia em Modo Claro por padrão, paleta **Grafite Mineral `#1C1D1F`** e **Cobre `#A86544`**).
2. **Barra Superior Global:**
   - Pesquisa instantânea por **Nome, Telefone, E-mail, CPF ou ID**.
   - Botão `+ Novo Cadastro`.
   - Botão `Meu Link` (acesso rápido ao link raiz e copys).
   - Controles de Tema (`Claro/Escuro`) e Bloqueio/Logout (`🔒`).

---

## 4. Requisitos Funcionais Detalhados

### 4.1. Cadastro e Ficha do Participante
- **Campos Automáticos / Estruturais:**
  - `ID de Cadastro` (gerado automaticamente).
  - `Nível na Organização` (calculado dinamicamente pela profundidade na árvore: `0` = Raiz/Consultor, `1` = Indicado direto, `2` = Nível 2, sem limite de profundidade).
  - `Data e Hora do Cadastro` (timestamp automático).
  - `Origem (Indicado por)` (vínculo com o nó pai na árvore).
  - `Nomenclatura / Papel` (selecionável a partir das nomenclaturas criadas nos Ajustes, ex: *Indicador, Parceiro, Embaixador, Consultor Oficial*).
- **Dados Pessoais e Sanitização:**
  - `*Nome Completo` (obrigatório).
  - `*Telefone / WhatsApp` (obrigatório, máscara automática `(00) 00000-0000`).
  - `E-mail` (opcional, validação de formato).
  - `CPF` (opcional, máscara `000.000.000-00` e validação matemática dos dígitos verificadores).
  - `Chave Pix` (para pagamento do bônus).
  - `Endereço Completo` (seção expansível): **CEP primeiro** com máscara `00000-000` e consulta automática na API **ViaCEP** preenchendo Rua, Bairro, Cidade e Estado (UF), restando apenas Número e Complemento.
- **Campos Dinâmicos:** Renderização automática dos campos extras criados na aba de Ajustes (Texto, Checkbox ou Lista de Seleção).

### 4.2. Acompanhamento Comercial, Venda e Parcelamento de Bônus
Dentro do card de edição de cada pessoa:
- **Checkboxes de Status:**
  - `[ ] Contato realizado`
  - `[ ] Venda realizada`
  - `[ ] Promovido a Consultor Oficial` (sinaliza a transição do indicador para o time comercial).
- **Módulo Financeiro (Exibido ao marcar `Venda realizada`):**
  - Exibe quem é o **Beneficiário (Indicador direto)** que receberá o bônus.
  - `Valor da Venda / Carta (R$)`.
  - `Regra de Bonificação`: Seletor entre **Padrão do Sistema**, **Valor Fixo Individual (R$)** ou **Percentual Individual (%) sobre a venda**.
  - `Parcelamento do Bônus`: Seletor de **1x a 12x** (para acompanhar o recebimento das parcelas junto à administradora).
  - **Checkboxes Dinâmicos de Parcelas:** Ao selecionar `N` parcelas, gera `N` checkboxes individuais com o valor de cada parcela (`1/N`, `2/N`...). Marcar uma parcela move o valor de *"Bônus a Pagar"* para *"Bônus Já Pago"*.
- **Compartilhamento Individual:** Exibe o link exclusivo da pessoa com botão de copiar e botão para enviar o link + copy pronta diretamente para o WhatsApp dela.

### 4.3. Dashboard Gerencial (Mensal, Anual e Geral)
- Filtro de período no topo: **Todo o Período**, **Mensal (Mês/Ano)** e **Anual (Ano)**.
- **Cards Clicáveis (Drill-down):**
  1. **Indicações Registradas:** Ao clicar, abre modal detalhando a contagem exata por nível (`Nível 1: X`, `Nível 2: Y`...).
  2. **Geraram Venda:** Ao clicar, abre modal detalhando quantidade e volume financeiro por nível.
  3. **Volume de Venda Efetuada (R$):** Soma das cartas fechadas no período.
  4. **Bonificação a Pagar (R$):** Soma das parcelas pendentes. Ao clicar, lista cada indicador a receber, o comprador de origem, a chave Pix, quantas parcelas faltam e abre o card correspondente em 1 clique.
  5. **Bonificação Já Paga (R$):** Soma das parcelas quitadas. Ao clicar, exibe o histórico detalhado de pagamentos.
  6. **Promovidos a Consultores:** Contagem de indicadores que evoluíram para o time oficial.
- **Fila de Prospecção:** Lista rápida na tela inicial exibindo leads cadastrados que ainda aguardam `Contato realizado`.

### 4.4. Visualização da Rede (3 Modos + Filtros)
- **Filtros Rápidos (Pills):** `Todos`, `Sem Contato`, `Quer Comprar`, `Venda Realizada`, `Bônus a Pagar`, `Viraram Consultores`.
- **Alternador de Visualização:**
  1. **Lista:** Exibe Nível, Nomenclatura, Nome, Telefone, quantidade de sub-indicados e status.
  2. **Detalhes:** Cards completos com Nível, Nome, Origem, Data/Hora de cadastro, Valor da Venda, Valor do Bônus e progresso das parcelas (`X/Y pagas`).
  3. **Árvore Visual:** Estrutura hierárquica ramificada descendo por níveis sem limite, exibindo no topo o resumo de quantos cadastrados existem em cada nível e, em cada nó, o contador de pessoas abaixo dele (`+N na rede`), com destaque visual para vendas realizadas e consultores promovidos.

### 4.5. Ajustes e Personalização (Preparação White-Label)
- **Identidade:** Nome da operação/clube (padrão **Indike**, editável para outros consultores no futuro).
- **Regra Geral de Bônus:** Tipo padrão (`R$ Fixo` ou `% sobre venda`) e valor padrão.
- **Nomenclaturas dos Níveis:** Criar e remover papéis personalizados (ex: *Indicador, Parceiro, Gerente, Afiliado, Licenciado*).
- **Construtor de Campos Extras:** Criar campos personalizados (`Texto`, `Checkbox` ou `Seleção com opções`) que passam a integrar todas as fichas de cadastro.
- **Visibilidade do Dashboard:** Checkboxes para ativar/desativar quais KPIs aparecem na tela inicial.
- **Backup & Senha:** Exportar `.JSON`, Importar `.JSON`, Exportar `.CSV` e alterar a senha mestra recriptografando o cofre local.