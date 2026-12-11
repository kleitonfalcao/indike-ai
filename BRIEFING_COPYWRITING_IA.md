# Briefing de Copywriting para IA — Projeto Indike

Use este documento como contexto para criar **modelos de mensagens prontas para WhatsApp** de alta conversão que serão cadastrados na aba **Ajustes** do sistema **Indike**.

---

## 1. O que é o Indike?

O **Indike** é uma plataforma web de **Clube de Vantagens e Indicação Direta**, voltada inicialmente para o mercado de **consórcios** (Imóvel, Automóvel, Motocicleta, Pesados/Agro e Serviços), mas estruturada de forma neutra (sem citar nomes de administradoras específicas).

### Regra de Ouro do Modelo (MUITO IMPORTANTE)
- **NÃO é Marketing Multinível (MMN), NÃO é pirâmide e NÃO existe ganho em cascata.**
- A bonificação é **direta (1 para 1)**: quem indica um conhecido que fecha um consórcio recebe uma **bonificação em dinheiro via Pix** (paga pelo consultor após o fechamento/recebimento da comissão).
- O objetivo do compartilhamento em cadeia é gerar um fluxo contínuo de novos contatos qualificados e permitir que qualquer pessoa transforme sua rede de conhecidos em **renda extra simples, sem precisar vender nada** — basta compartilhar o link.

---

## 2. Como funciona a jornada de quem recebe a mensagem

Quando uma pessoa clica no link exclusivo enviado no WhatsApp (`?ref=IND-XXXXXX`):
1. Abre uma tela limpa e rápida (leva menos de 30 segundos, sem burocracia).
2. A pessoa escolhe entre **2 opções**:
   - **Opção A — Quero apenas indicar e ganhar bônus:** informa Nome, WhatsApp, cria um PIN curto de 4 números e (opcionalmente) já coloca a Chave Pix. Na hora, já recebe **seu próprio link exclusivo** e mensagens prontas para indicar amigos.
   - **Opção B — Tenho interesse em simular consórcio:** além dos dados básicos, escolhe o objetivo (Imóvel, Carro, Moto, Pesados/Agro ou Serviços) e a faixa de crédito desejada para receber uma simulação sem compromisso com um especialista.
3. Depois do cadastro, o participante pode voltar a qualquer momento na **Área do Indicador** (usando WhatsApp + PIN de 4 números) para pegar seu link, QR Code e acompanhar seus bônus a receber e pagos.

---

## 3. Variáveis Dinâmicas Suportadas pelo Sistema

O Indike substitui automaticamente estas **4 variáveis exatas** (respeite maiúsculas e chaves):

| Variável | O que o sistema insere automaticamente |
| --- | --- |
| `{OPERACAO}` | Nome do clube/operação configurado nos Ajustes (padrão: `Indike`). |
| `{EMPRESA}` | Nome da empresa/administradora de consórcio representada pelo consultor, configurada nos Ajustes (ex.: `Ademicon`, `Porto Seguro`, `Rodobens`). Se o consultor não preencher, o sistema usa automaticamente o nome de `{OPERACAO}`. **Use esta variável para trazer autoridade e confiança da marca forte na mensagem!** |
| `{LINK}` | URL exclusiva de indicação de quem está enviando a mensagem (ex.: `https://indike-ai.vercel.app/?ref=IND-7K9P2M`). |
| `{NOME}` | Primeiro nome de quem está compartilhando o link (ex.: `Maria`). |

> **Atenção:** não invente outras variáveis (como `{VALOR}` ou `{CIDADE}`), pois o sistema substitui apenas `{OPERACAO}`, `{EMPRESA}`, `{LINK}` e `{NOME}`.

---

## 4. Diretrizes de Copywriting para WhatsApp

- **Tom de voz:** natural, amigável, humano e direto — como uma recomendação genuína entre conhecidos no WhatsApp (evitar cara de propaganda genérica, spam ou texto robótico).
- **Tamanho ideal:** curto a médio (entre **180 e 450 caracteres**; limite técnico do sistema é **1.000 caracteres**). Textos grandes não são lidos no WhatsApp.
- **Formatação WhatsApp:** pode usar quebras de linha curtas e no máximo 1–2 negritos (`*texto*`) ou emojis sutis se fizer sentido, sem poluir.
- **Compliance de Consórcio (NUNCA prometer):**
  - Nunca usar *"contemplação garantida"*, *"dinheiro fácil"*, *"sem análise"* ou *"aprovação na hora"*.
  - Preferir termos corretos e éticos: *"compra planejada"*, *"sem juros de financiamento"*, *"parcela que cabe no bolso"*, *"simulação sem compromisso"*, *"bônus direto no Pix quando a indicação fecha"*.
- **Uso estratégico de `{EMPRESA}`:** sempre use a variável `{EMPRESA}` em vez de escrever o nome fixo de uma administradora — assim as copys continuam reutilizáveis e trazem toda a força da marca configurada nos Ajustes (ex.: *"consorcio da {EMPRESA}"*, *"clube de indicações {OPERACAO} com cartas da {EMPRESA}"*).
- **Chamada para Ação (CTA):** encerrar sempre com um convite claro levando ao `{LINK}`.

---

## 5. Sugestão de Ângulos para os Modelos

Peça à IA variações cobrindo contextos reais de disparo no WhatsApp:
1. **Convite Híbrido (Clube de Vantagens):** para mandar para amigos/família — serve tanto se a pessoa quiser simular quanto se quiser indicar conhecidos e ganhar bônus.
2. **Foco em Renda Extra (Indicador):** para pessoas bem relacionadas (corretores, barbeiros, vendedores, síndicos, autônomos) que querem indicar sem precisar vender.
3. **Foco em Simulação de Consórcio (Comprador):** para quem está planejando comprar imóvel, carro, moto ou maquinário fugindo dos juros altos do financiamento.
4. **Abordagem para Grupos / Status do WhatsApp (Opcional):** mensagem mais aberta e curiosa para publicar no Status ou em grupos de networking.
5. **Follow-up / Reativação (Opcional):** mensagem curta e leve para reenviar dias depois sem ser invasivo.

---

## 6. Prompt Pronto (copie e cole junto com este arquivo na outra IA)

```text
Com base no briefing do projeto Indike acima, crie [X] modelos de mensagens prontas para WhatsApp com técnicas modernas de copywriting conversacional.

Regras obrigatórias:
1. Cada modelo deve ter um "Título" curto (máx. 60 caracteres) e o "Texto da Mensagem" (entre 180 e 450 caracteres, máximo 1.000).
2. Use apenas as variáveis suportadas: {OPERACAO}, {EMPRESA}, {LINK} e (quando fizer sentido) {NOME}. Aproveite {EMPRESA} para gerar autoridade e credibilidade na oferta de consórcio.
3. Tom humano e natural de WhatsApp, sem cara de spam, sem mencionar MMN/pirâmide e sem promessas proibidas de consórcio (como contemplação garantida).
4. Inclua variedade de ângulos: (a) convite híbrido para conhecidos, (b) foco em renda extra indicando amigos, (c) foco em quem quer simular consórcio sem juros de financiamento.
5. Entregue pronto para copiar e colar na aba Ajustes do Indike.
```
