# Ninho Baby — Arquitetura e plano

## Visão geral

```
┌──────────── PWA (React + Vite, instalável, offline) ────────────┐
│  UI (features/*)  →  domínio puro (domain/*)  →  IndexedDB (Dexie)│
│  i18n pt-BR/pt-PT/en · tema claro/escuro · service worker (Workbox)│
└───────────────┬──────────────────────────────────┬───────────────┘
                │ /api/recognize (foto → JSON)      │ /api/lists/*
        Netlify Function + AI Gateway       Netlify Function + Blobs
        (Claude visão, sem chave no app)    (lista pública + reservas)
```

**Local-first**: tudo que é da família (bebê, enxoval, guarda-roupa, fotos) fica no aparelho.
Só vai para a nuvem (1) a foto em análise (não é guardada) e (2) a lista de presentes publicada.
Resultado: abre instantâneo, funciona offline, custo de servidor ~zero no MVP e menos risco LGPD/RGPD.

## Stack

| Camada | Escolha | Por quê |
|---|---|---|
| App | React 19 + TypeScript + Vite 8 | rápido, ecossistema maduro |
| Estilo | Tailwind v4 (tokens em `src/index.css`) | consistência, dark mode por classe |
| PWA | vite-plugin-pwa (Workbox) | manifesto, ícones, precache, offline |
| Dados locais | Dexie (IndexedDB) + `useLiveQuery` | reativo, offline, suporta Blob (fotos) |
| Backend | Netlify Functions | já conectado; deploy junto do front |
| IA | Netlify AI Gateway → Claude (visão + saída JSON estruturada) | sem gerenciar chave |
| Compartilhamento | Netlify Blobs (consistência forte, `onlyIfNew`) | reservas atômicas por unidade |

## Estrutura

```
src/
  domain/      regras puras e testáveis (catálogo, tamanhos, clima, estoque, planos)
  db/          esquema Dexie + hooks
  i18n/        dicionários tipados (pt-BR base; pt-PT sobrescreve; en completo)
  lib/         imagem (resize + cor dominante on-device), API, formatação, afiliados
  components/  UI base (Button, Card, Sheet, Chip, Stepper…)
  features/    onboarding · home · enxoval · wardrobe · gifts · settings
netlify/functions/
  recognize.ts  POST /api/recognize
  gift-list.ts  GET/PUT /api/lists/:slug · POST /api/lists/:slug/reserve
```

## Regras de negócio principais

- **Enxoval adaptativo** (`domain/enxoval.ts`): para cada tamanho (RN, P, M…) calcula a *data em que ele será usado*
  e a estação naquele período (hemisfério + zona climática) → ajusta body curto × longo, casaquinho, manta etc.
  Tamanhos maiores viram "recomendado" (compra depois / presente).
- **Quantidades configuráveis**: cada linha guarda `suggestedQty` (o que o app sugere) e `targetQty` (o que a família quer);
  `userSetQty` marca escolha manual, que o recálculo nunca sobrescreve. Estilo do enxoval (enxuto ×0,75 / padrão / completo ×1,35)
  e ritmo de lavagem (±15% por dia em relação a "a cada 2 dias", só roupas) ajustam as sugestões, com teto total de ×1,75.
  Itens sugeridos são ocultados (restauráveis), não excluídos. Mudar estilo, lavagem, clima ou data recalcula automaticamente.
- **Adquirido = marcado à mão + peças no guarda-roupa** da mesma categoria/tamanho: fotografar uma peça já dá baixa no enxoval.
- **Estoque/giro** (`domain/stock.ts`): `dias de cobertura = peças limpas no tamanho atual ÷ uso diário`;
  alerta se < ciclo de lavagem + 1. Alertas de "ficando pequeno" (~3 semanas antes do fim da faixa), "próximo tamanho vazio"
  e "peças que não servem mais" (guardar/doar/vender). Ordem de uso sugerida: menos usadas primeiro.
- **Lista de presentes**: snapshot só do que falta (sem dados privados); cada unidade é um slot `onlyIfNew` →
  impossível dois convidados reservarem a mesma unidade. Nomes de quem reservou só aparecem para a família (token).

## Monetização (preparada)

- `domain/plans.ts`: entitlements como dados (free × pro): limite de peças, itens customizados, scans de IA/mês,
  alertas completos, exportação, vários bebês. Hoje aplicado no app; com contas, o servidor devolve o mesmo formato.
- Preço por moeda já definido (`PRICING`). Pagamento: Stripe Checkout (web) — ver Etapa 3.
- `lib/affiliate.ts`: ponto único para decorar links de lojas parceiras (Amazon, Awin, Lomadee…) por região;
  links na lista pública usam `rel="sponsored"`.

## Plano de execução

| Etapa | Entrega | Status |
|---|---|---|
| 0 | Base PWA, i18n, tema, domínio, onboarding | ✅ |
| 1 — MVP | Enxoval adaptativo, guarda-roupa com foto + IA, giro/alertas, lista de presentes com reservas | ✅ código pronto · falta deploy |
| 2 | Contas (Netlify Identity) + sync na nuvem (Netlify DB/Postgres, LWW por linha via `updatedAt`) + compartilhar com parceiro(a) | próximo |
| 3 | Pagamentos (Stripe) + entitlements no servidor + limite de IA no servidor + rate limit | |
| 4 | Notificações push (alerta de tamanho/estoque), múltiplos bebês na UI, modo "lote" de fotos, revenda/doação | |
| 5 | Afiliados/parcerias, temas da lista, analytics de produto, lojas (TWA Play Store / iOS wrapper) | |

## Riscos / decisões pendentes

- Limite de IA é contado no aparelho (MVP). Antes de abrir ao público: rate limit por IP na Netlify e contagem por conta.
- Modelo de visão configurável por `NINHO_VISION_MODEL` (padrão `claude-opus-5-5`). Para reduzir custo em escala, testar `claude-haiku-5-5`.

## Custo da IA por foto (estimativa, dez/2026)

Base: foto reduzida para 768 px (~600 tokens de imagem) + instruções ≈ **1.300 tokens de entrada**; resposta JSON + raciocínio curto ≈ **400 tokens de saída**.
Câmbio aproximado: US$ 1 ≈ R$ 5,50 ≈ € 0,90 (verifique o câmbio do dia).

| Modelo (`NINHO_VISION_MODEL`) | Preço (entrada/saída por 1M tokens) | Por foto | 300 fotos (1 enxoval) |
|---|---|---|---|
| `claude-opus-5-5` | US$ 4 / US$ 20 | ~US$ 0,013 · R$ 0,07 · € 0,012 | ~US$ 3,90 · R$ 21 |
| `claude-sonnet-5-5` | US$ 2 / US$ 10 | ~US$ 0,0066 · R$ 0,036 · € 0,006 | ~US$ 2,00 · R$ 11 |
| `claude-haiku-5-5` (padrão) | US$ 0,10 / US$ 0,50 | ~US$ 0,0003 · R$ 0,002 | ~US$ 0,10 · R$ 0,55 |

Estratégia atual: Haiku 5.5 analisa; se a confiança < 0,6 (`NINHO_MIN_CONFIDENCE`), a foto é reanalisada pelo Sonnet 5.5 (`NINHO_VISION_FALLBACK_MODEL`).
O número real de cada foto é registrado nos logs da função `recognize` (`recognize_usage`). Pelo Netlify AI Gateway o preço é o mesmo
do provedor, cobrado em créditos (US$ 1 = 180 créditos).

## Produção

- Site: https://ninho-baby.netlify.app (projeto `ninho-baby`, time leonardospinasse)
- Produção pública; deploy previews protegidos por login do time Netlify.
- Fase de validação: `MONETIZATION_ENABLED = false` em `src/domain/plans.ts` (tudo liberado).
