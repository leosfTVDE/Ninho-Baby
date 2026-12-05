---
name: ninho-divulgacao
description: >
  Divulgação autônoma do Ninho Baby (PWA de enxoval e gestação, ninhobaby.app):
  conteúdo orgânico no Instagram (calendário, legendas, imagens grátis, agendamento
  pelo Buffer, métricas pelo Windsor) e anúncios pagos no Meta Ads e Google Ads com
  teto mensal aprovado pelo dono, metas calculadas pelo valor da assinatura (LTV),
  cortes e escala automáticos e relatório semanal. Use quando o dono pedir para
  divulgar, postar, criar conteúdo, anunciar, rodar ou otimizar campanhas, ou
  ver resultados de marketing.
---

# Divulgação autônoma do Ninho Baby

Objetivo: o dono faz o mínimo. Claude planeja, cria, publica, mede e corrige sozinho,
dentro de limites fixos. O dono só aprova **(1) o teto de gasto do mês** e
**(2) mudanças de rumo grandes** (novo canal, novo público, mudança de preço).

## 0. Regras fixas (nunca quebrar)
- Responder ao dono em pt-BR, simples, passo a passo.
- **Dinheiro real:** nada sai do estado pausado sem o teto do mês aprovado
  ("pode gastar até € X em <mês>"). Dentro do teto, Claude decide sozinho.
  Acima do teto, sempre perguntar. Cortes e pausas nunca precisam de aprovação.
- **Imagens e vídeos só com ferramentas grátis** (capturas de tela do app via
  Playwright, composição local, Canva grátis). Nunca gastar créditos pagos
  (ex.: Higgsfield) sem o dono pedir.
- Nunca pedir senha, chave ou token no chat. Contas são ligadas pelos conectores.
- Nunca publicar dado pessoal de usuários, nem prints com dados reais. Usar o bebê
  de exemplo ("Helena") e e-mails fictícios.
- Não inventar números: depoimentos, "X mães usam", prêmios. Só fatos verificáveis.
- **Políticas de saúde/gravidez (Meta e Google):**
  - Não dar a entender que se sabe algo pessoal de quem vê
    ("Você está grávida?", "Seu bebê nasce em março?"). Usar terceira pessoa ou o
    produto: "Para quem está esperando bebê", "O enxoval certo para a estação".
  - Não prometer resultado médico. O Ninho organiza enxoval; não é orientação de saúde.
  - Não segmentar por condição de saúde. Usar público aberto e interesses gerais
    (enxoval, maternidade, chá de bebê, puericultura).
- Antes de qualquer ação de anúncio, ler o estado atual na plataforma (não confiar
  em memória) e registrar o que mudou no relatório.

## 1. O produto (fonte: código e site, conferir antes de escrever)
- **O que é:** app (PWA) que monta o enxoval do bebê por tamanho e **estação do
  nascimento**, reconhece roupinhas **por foto** (IA), avisa o que falta/sobra,
  **lista de presentes** compartilhável com reserva, e **avisos semanais para a
  família** pelo WhatsApp. Dados ficam no aparelho.
- **Dores:** comprar roupa demais do tamanho errado, perder o controle do que já
  ganhou, presentes repetidos, família perguntando "e aí, como está o bebê?".
- **Preços:** `src/domain/plans.ts` (`PRICING`). BR: R$ 19,90/mês, R$ 99,90/ano.
- **Fase:** conferir `MONETIZATION_ENABLED`. Enquanto `false` = fase de testes,
  cadastro só com convite (pedido por DM no Instagram). Não fazer anúncio pago
  nessa fase; só orgânico, e a chamada é "peça seu convite na DM".
- Público principal: gestantes e casais no Brasil (pt-BR); secundário: Portugal (pt-PT).

## 2. Motor orgânico (pode rodar já)
Ferramentas: **Buffer** (agendar posts), **Windsor** conector `instagram` (métricas),
Playwright (prints do app), arquivos em `docs/divulgacao/` (fora do git se tiver dado sensível).

**Pilares de conteúdo (rodízio):**
1. *Enxoval inteligente:* "Quantos bodies RN comprar?", "Bebê de verão × de inverno".
2. *Mostra o app:* 1 função por post, com print/carrossel (foto da roupinha → IA reconhece).
3. *Semana a semana:* curiosidade da gestação ligada a uma ação no app.
4. *Família junto:* avisos semanais, lista de presentes, chá de bebê.
5. *Bastidores/fundador:* por que o app existe, novidades, pedido de feedback.

**Ritmo padrão:** 3 posts por semana (2 carrosséis + 1 imagem única) e stories
opcionais. Legenda curta, 1 CTA por post, 3 a 8 hashtags relevantes em pt-BR.

**Ciclo semanal (automático):**
1. Ler métricas da semana anterior (alcance, salvamentos, compartilhamentos,
   cliques no link, seguidores) via Windsor.
2. Repetir o formato/pilar que mais teve **salvamentos + compartilhamentos**;
   cortar o pior.
3. Criar os posts da próxima semana e **agendar no Buffer** (fila do canal).
4. Na primeira semana, ou se o tom mudar, mandar ao dono a prévia antes de agendar.
   Depois de aprovado o estilo, agendar direto e só avisar.

## 3. Antes de anúncio pago (checklist obrigatório)
Só anunciar quando TODOS estiverem prontos; se faltar algo, implementar no app
seguindo as regras do repositório (salvar e mostrar ao dono antes de publicar):
- [ ] `MONETIZATION_ENABLED = true` e Stripe funcionando (skill `ninho-vendas`).
- [ ] Página de entrada clara (`/sobre` ou landing) com preço e chamada.
- [ ] **Aviso de cookies/consentimento** (LGPD e RGPD): pixels só carregam após "aceitar".
- [ ] **Meta Pixel + Conversions API** (servidor) e **tag de conversão do Google Ads**.
- [ ] Eventos: `CompleteRegistration` (cadastro), `StartTrial`/`InitiateCheckout`
      (abriu checkout), `Subscribe`/`Purchase` com valor (vindo do webhook do Stripe,
      sem e-mail em texto puro; usar hash quando a API exigir).
- [ ] UTM em todo link de anúncio e post (`utm_source`, `utm_campaign`, `utm_content`).

## 4. A conta certa (assinatura, não venda única)
- **LTV 1º ano (líquido):** usar o que fica após taxas do Stripe. Referência dez/2026:
  anual ≈ R$ 92,51; mensal ≈ R$ 17,19 × meses médios (≈ 6) ≈ R$ 103.
  Recalcular com dados reais assim que houver 30+ assinantes.
- **CPA alvo por assinante pago = 40% do LTV** (≈ R$ 38). **CPA máximo = 50%** (≈ R$ 47).
- **Custo alvo por cadastro (CPL) = CPA alvo × taxa cadastro→assinatura.**
  Sem dado real, assumir 10% → CPL alvo ≈ R$ 3,80.
- Teto do mês aprovado pelo dono; diário = teto ÷ dias do mês.

## 5. Estrutura de campanha
**Escolha de canal pelo teto diário:**
- Até R$ 60/dia (≈ € 10): **um canal só**. Começar por **Meta** (descoberta, público
  amplo) otimizando para cadastro. Google só se houver busca (verificar volume de
  "app enxoval", "lista de enxoval", "enxoval de bebê").
- Acima disso: 70% captação (Meta amplo ou Google Search) + 30% remarketing
  (visitou e não assinou, 14 dias).

**Meta Ads:** campanha de Vendas/Leads com data de fim; 1 conjunto aberto
(Brasil, 20–44, pt) + 1 de interesses gerais; 3 anúncios por ângulo:
dor (roupa perdida/tamanho errado), economia (quanto se gasta à toa), demonstração
(vídeo/carrossel de 15 s do app com prints reais). Otimizar para cadastro até ter
50 assinaturas/semana; então otimizar para assinatura.

**Google Search:** 1 campanha, 2 grupos (enxoval; lista de presentes/chá de bebê),
8–12 palavras exata/frase, RSA completos (15 títulos ≤ 30 car., 4 descrições ≤ 90).
Negativas iniciais: `vaga`, `emprego`, `curso`, `pdf`, `crack`, `apk mod`,
`atacado`, `fornecedor`, `revenda`, `login`. **Não negativar "grátis"** (o plano
grátis converte depois). Lance: maximizar conversões; tCPA só com 15+ conversões/30 dias.

Tudo é criado **PAUSADO**. Ativar só com teto aprovado.

## 6. Rotina automática (agendada)
Agendar com a ferramenta de tarefas agendadas (todo dia ~8h de Lisboa, fora do
horário de pico). A cada execução:
1. Ler gasto, cadastros, assinaturas, CPL, CPA, CTR por anúncio/conjunto/palavra.
2. **Cortes (sem perguntar):**
   - anúncio com gasto ≥ 3 × CPL alvo e 0 cadastros → pausar;
   - anúncio/conjunto com gasto ≥ CPA máximo × 2 e 0 assinaturas (após 7 dias) → pausar;
   - palavra-chave com gasto ≥ CPA máximo e 0 cadastros, ou CTR < 1,5% após
     300 impressões → pausar;
   - termos de pesquisa irrelevantes → negativar.
3. **Escala (dentro do teto):** CPA ≤ alvo por 3 dias seguidos com 3+ assinaturas →
   +20% no orçamento diário, no máximo 1 vez a cada 3 dias. Nunca passar do teto do mês.
4. **Trava:** se o gasto do mês chegar a 95% do teto → pausar tudo e avisar o dono.
5. Se tudo estiver pausado por corte → avisar o dono com 2 ou 3 opções (novo criativo,
   novo público, pausar o mês).

## 7. Relatórios ao dono
- **Semanal (curto, 6 linhas):** gasto, cadastros, assinaturas, CPA real vs alvo,
  melhor e pior anúncio/post, o que mudou e o que vem.
- **Fim do mês:** total investido, receita nova (Stripe), LTV estimado, retorno
  (receita ÷ gasto), recomendação: escalar, ajustar ou pausar. Pedir o teto do próximo mês.

## 8. Ferramentas (conferir quais estão ligadas antes de usar)
- Google Ads / Bing: `mcp__Adspirer_Search_Ads__*` (list_tools → get_tool_schema → execute).
- Meta Ads: `mcp__Higgsfield__meta_ads_*` (só leitura/escrita de campanhas; não gerar mídia paga).
- Instagram orgânico: `mcp__Buffer__*` (create_post na fila; reutilizar channelId).
- Métricas Instagram: `mcp__Windsor_ai_for_Social_Media__*` (conector `instagram`; get_fields antes de get_data).
- Agendamento: tarefas agendadas (create_trigger) apontando para esta skill.
- Se um conector não estiver ligado, dizer qual falta e seguir com o resto (gerar
  arquivos prontos para importar em `docs/divulgacao/`).
