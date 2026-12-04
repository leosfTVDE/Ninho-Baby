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
