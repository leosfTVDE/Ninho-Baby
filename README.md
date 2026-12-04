# Ninho Baby 🪺 (`ninho.baby`)

PWA de enxoval inteligente, guarda-roupa do bebê com reconhecimento por foto e lista de presentes compartilhada.
pt-BR · pt-PT · en. Arquitetura e roadmap: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Rodar

```bash
npm install
npm run dev        # app + funções Netlify emuladas (Blobs local) em http://localhost:5173
npm run build      # build de produção em dist/
```

A identificação por foto usa o Netlify AI Gateway, que só é ativado depois do **primeiro deploy de produção**.
Antes disso o app funciona normalmente: detecta a cor no aparelho e você escolhe o tipo.

## Deploy (Netlify)

```bash
npx netlify-cli login
npx netlify-cli init          # cria/vincula o site
npx netlify-cli deploy --prod
```

Variável opcional: `NINHO_VISION_MODEL` (padrão `claude-opus-5-5`).
