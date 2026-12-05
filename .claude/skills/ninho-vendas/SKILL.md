---
name: ninho-vendas
description: >
  Plano e passo a passo para cobrar pelo Ninho Baby (PWA em Netlify) com liberação
  e revogação 100% automáticas: webhooks da Kiwify, da Cakto ou do Stripe, conta
  marcada como "paga" no servidor (Netlify Blobs), compra que vale como convite de
  cadastro, e plano aplicado no app via MONETIZATION_ENABLED. Use quando o dono
  pedir para monetizar, vender, cobrar, criar checkout, configurar webhook de
  pagamento, ou liberar/cortar acesso por compra, reembolso ou cancelamento.
---

# Vendas automáticas do Ninho Baby

Adaptação para a stack real do Ninho (não use Firebase/Firestore):
- **Login:** Netlify Identity (`@netlify/identity`). Servidor confere o usuário com
  `identityUser(req)` em `netlify/lib/auth.ts`.
- **Servidor:** Netlify Functions v2 + Netlify Blobs.
- **Dados do bebê/enxoval:** ficam no aparelho (Dexie). O servidor só guarda
  **se a conta tem direito ao plano**, nunca os dados da família.
- **Planos:** `src/domain/plans.ts` (`PLANS`, `entitlementsFor`, `PRICING` em BRL/EUR/USD/GBP).
  `MONETIZATION_ENABLED = false` hoje: tudo liberado.
- **Convites:** `netlify/lib/invites.ts` + `netlify/functions/identity.mts`
  (cadastro só com código válido ou e-mail já autorizado).

## Estado atual (decidido pelo dono)
- Gateway: **Stripe** (conta em Portugal). Foco inicial no Brasil: **Pix + cartão** em BRL;
  outras moedas (EUR/USD/GBP) com cartão. Kiwify/Cakto ficaram de fora.
- Preço BR aprovado: **R$ 19,90/mês e R$ 99,90/ano** (dez/2026, com base em Gravidez+, Engravidei, amma, Papai).
- Pix só pelo Stripe por enquanto. Se o volume de Pix crescer e houver CNPJ no Brasil, avaliar Asaas só para Pix (cartão segue no Stripe).
- Assinatura **mensal e anual**, preços de `PRICING` (`src/domain/plans.ts`), criados na hora
  (`price_data`), sem cadastrar preço no painel.
- Pix recorrente = **Pix Automático** (`payment_method_options.pix.mandate_options`,
  `payment_schedule: monthly|yearly`, só BRL). Conferido nos tipos do SDK `stripe` 23.x.
  O cliente brasileiro paga IOF por ser empresa de fora do Brasil.
- Já implementado e **desligado** (`MONETIZATION_ENABLED = false`):
  - `netlify/lib/billing.ts`, `netlify/functions/billing.ts` (`/api/billing/me|checkout|portal`),
    `netlify/functions/billing-webhook.ts` (`/api/billing/webhook/stripe`).
  - App: `src/lib/billing.ts` (`syncPlan` ao abrir), `src/features/settings/PlanCard.tsx`
    (só o dono vê, como prévia, enquanto desligado).
  - Fundadores (testadores): variáveis `NINHO_FOUNDERS_UNTIL`, `NINHO_FOUNDERS_FREE_UNTIL`,
    `STRIPE_FOUNDERS_COUPON`. Benefício ainda **não decidido** pelo dono.
- Variáveis secretas (o dono cola no Netlify): `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`.
  Opcional: `BILLING_PIX=off` para esconder o Pix.
- Para ligar: testar em modo de teste do Stripe → aprovar → `MONETIZATION_ENABLED = true` → deploy.

## 0. Regras do dono (sempre)
- Responder em pt-BR, passo a passo, sem jargão.
- "Salva e não aplica": implementar e deixar **desligado** até o dono aprovar.
  Ligar a cobrança é uma decisão separada e explícita.
- **Nunca** pedir chave, token ou segredo no chat. O dono cola os segredos no painel
  do Netlify (Project configuration → Environment variables). Diga o nome exato da
  variável e onde colar.
- Nada de e-mail pessoal, segredo ou relatório de segurança no repositório (é público).

## 1. Decisões antes de codar (perguntar só o que faltar)
1. **Meio de pagamento**, pensando no público:
   - Brasil (reais, Pix, boleto): **Kiwify** ou **Cakto**.
   - Portugal/Europa (euro, cartão, MB Way): **Stripe** (Payment Links).
   - Os dois públicos: um gateway BR + Stripe. O código aceita vários ao mesmo tempo.
2. **Modelo:** assinatura (mensal/anual, preços em `PRICING`) ou pagamento único.
3. **Testadores atuais:** ganham o Pro de graça (recomendado: "fundadores")
   ou passam a pagar? Gravar a resposta como regra no servidor, não no app.
4. **Links de checkout** de cada produto (o dono cria no painel do gateway).

## 2. Verificar a documentação ANTES de escrever o webhook
Os formatos de payload e de assinatura mudam e não devem ser lembrados de memória.
Ler a documentação oficial atual de cada gateway e confirmar:
- como a assinatura é enviada e calculada (o que é assinado, algoritmo, onde vem);
- nomes dos eventos de aprovado, renovado, reembolso, chargeback, cancelado, atrasado;
- onde ficam e-mail do comprador, id do pedido/assinatura, data do evento e
  próxima cobrança.

Referência inicial, **a confirmar**:
- Kiwify: costuma enviar `?signature=` = HMAC-SHA1 do corpo cru com o token do webhook.
- Cakto: há relatos de um campo `secret` no corpo. Cabeçalhos de assinatura **não confirmados**.
- Stripe: cabeçalho `stripe-signature` (HMAC-SHA256 de `${t}.${corpoCru}`), com tolerância de tempo.

Se a documentação não for clara: publicar o endpoint em modo "só registra",
disparar o **evento de teste** do painel e olhar a estrutura do payload nos logs
(`netlify-observability-services-reader`). Registrar só os **nomes dos campos**,
nunca e-mail, nome ou telefone do comprador.

## 3. Arquitetura

### Servidor
- `netlify/lib/billing.ts`
  - Store Blobs `billing` (consistency: 'strong').
  - `acct/{emailMinúsculo}` → `{ plan: 'pro', status: 'active'|'past_due'|'revoked', gateway, ref, expiresAt?: ISO, eventAt: ISO, updatedAt: ISO }`.
  - `evt/{gateway}/{eventId}` → gravado com `onlyIfNew: true`. Se já existia,
    responder 200 e não fazer nada (**idempotência**).
  - Aplicar um evento só se `eventAt` for **mais novo** que o registrado (os avisos
    podem chegar fora de ordem: um reembolso não pode ser desfeito por uma
    "aprovação" atrasada).
  - Funções: `getEntitlement(email)`, `applyEvent({...})`, `hasPaid(email)`.
- `netlify/functions/billing-webhook.ts`, `path: '/api/billing/webhook/:gateway'`
  - Ler o corpo **cru** com `await req.text()` antes de `JSON.parse`.
  - Recusar corpos acima de ~256 KB.
  - Conferir a assinatura com comparação de tempo constante
    (`timingSafeEqual` de `node:crypto`, com tamanhos iguais). Inválida → 401.
  - Mapear o evento para `active` / `past_due` / `revoked` e chamar `applyEvent`.
  - Evento desconhecido → 200 e ignora (evita repetições infinitas do gateway).
  - Responder rápido (bem abaixo de 5 s). Nada de e-mail ou tarefa lenta dentro do webhook.
  - Segredos em variáveis de ambiente: `KIWIFY_WEBHOOK_TOKEN`, `CAKTO_WEBHOOK_SECRET`,
    `STRIPE_WEBHOOK_SECRET`. Gateway sem segredo configurado → 503 (nunca aceitar sem conferir).
- `netlify/functions/billing.ts`, `path: '/api/billing/me'`
  - Exige login (`identityUser`), senão 401.
  - Devolve `{ plan, status, expiresAt }` do e-mail da conta. Sem `rateLimit` alto:
    usar `config.rateLimit` como em `invites.ts`.
- **Compra vale como convite:** em `identity.mts`, `userSignup`/`userValidate` passam
  a aceitar também `await hasPaid(email)`. A pessoa compra e se cadastra no app com
  **o mesmo e-mail**, sem código. Não é preciso criar contas pelo servidor nem
  contratar serviço de e-mail.
- **E-mail de entrega:** usar a página/e-mail de entrega do próprio gateway apontando
  para `https://ninhobaby.app/?comprou=1` com o texto "Abra o link e crie sua conta
  com o mesmo e-mail da compra". Só adicionar um serviço de e-mail (Resend etc.)
  se o dono pedir.

### App
- `src/lib/billing.ts`: `fetchEntitlement()` com `authHeaders()` (`src/lib/session.ts`).
  Chamar ao abrir o app e a cada volta ao primeiro plano (no máximo 1x por hora).
- Salvar o resultado em `settings.plan` e `settings.planCheckedAt`.
- **Sem internet:** manter o último plano conhecido até `expiresAt` + 7 dias de folga.
  Nunca bloquear o app por falta de rede.
- **Revogado ou vencido:** volta ao plano `free` (limites de `PLANS.free`).
  **Nunca apagar dados do aparelho.** A pessoa só perde os extras.
- `?comprou=1`: tela curta "Obrigado! Crie sua conta (ou entre) com o mesmo e-mail
  da compra" + botão "Já comprei, atualizar" que chama `fetchEntitlement()`.
- Ajustes: cartão "Seu plano" (status, renovação, link "Gerenciar assinatura"
  do gateway). Tela de planos com os links de checkout, preços de `PRICING` conforme o idioma/país.
- E-mail diferente na compra: o cartão de dono (como `InvitesCard`) ganha
  "Vincular compra a outro e-mail" (só dono, via `isOwnerUser`).

### Ligar a cobrança (só com aprovação)
1. Conferir tudo com eventos de teste dos painéis (aprovado → Pro; reembolso → free).
2. Aplicar a regra dos fundadores escolhida no passo 1.3.
3. `MONETIZATION_ENABLED = true`, commit, deploy, e confirmar nos logs.

## 4. Segurança (checar antes de entregar)
- O app **nunca** decide sozinho que alguém é Pro. Só `/api/billing/me` decide.
- Assinatura conferida em todos os webhooks, com o corpo cru e tempo constante.
- Idempotência por id do evento e proteção contra eventos fora de ordem.
- Sem dados do comprador em logs. Sem segredos no repositório.
- `rateLimit` em `/api/billing/me`. Webhooks sem rateLimit agressivo (o gateway repete avisos).
- Rodar a skill `security-audit` focada nos arquivos novos.

## 5. Legal (lembrar o dono, sem dar parecer jurídico)
- Direito de arrependimento: 7 dias no Brasil (CDC art. 49) e 14 dias na UE.
  O reembolso já corta o acesso sozinho.
- Atualizar Termos e Privacidade (`/sobre`) com cobrança, renovação e cancelamento.
- Impostos/fatura: confirmar com o gateway quem emite nota/fatura e cobra IVA.

## 6. Entrega ao dono (sempre, em pt-BR)
1. O que foi criado/alterado, em linguagem simples.
2. Variáveis para colar no Netlify, com o nome exato (sem pedir o valor no chat).
3. Guia de 3 minutos por gateway: URL do webhook
   (`https://ninhobaby.app/api/billing/webhook/kiwify|cakto|stripe`), eventos a marcar,
   onde fica o segredo, e como mandar o evento de teste.
4. O que ficou desligado e o que falta para ligar.
