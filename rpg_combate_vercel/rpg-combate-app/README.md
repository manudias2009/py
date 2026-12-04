# Painel de Combate RPG — Projeto Modularizado

Estrutura modular separada entre **frontend** (ES Modules + Tailwind CSS) e **backend** (Node.js + Express).

## Estrutura de Pastas

```
rpg-combate-app/
├── vercel.json                   # Deploy estático da pasta frontend/
├── .vercelignore                 # Mantém o backend fora do deploy
├── backend/
│   ├── package.json
│   ├── server.js                 # Servidor Express + arquivos estáticos do frontend
│   ├── routes/
│   │   └── combatRoutes.js       # Rotas REST por funcionalidade
│   ├── services/
│   │   ├── combatRules.js        # REGRAS DE COMBATE (espelho de frontend/js/rules.js)
│   │   ├── statusService.js      # Calculadora de E.A (com Refinamento), Vida e Sangue + Registro
│   │   ├── skillService.js       # Habilidades, Ativar, Reativar, Zerar CD e Remover
│   │   └── turnService.js        # Passar 1 Turno e Desfazer
│   ├── store/
│   │   └── stateStore.js         # Estado inicial, normalização e persistência em JSON
│   └── data/                     # Criado automaticamente para salvar state.json
└── frontend/
    ├── index.html
    ├── css/
    │   └── styles.css
    └── js/
        ├── app.js                # Inicialização e orquestração
        ├── rules.js              # REGRAS DE COMBATE (fonte única do frontend)
        ├── state.js              # Estado local, clamp, migração e localStorage
        ├── combatants.js         # Meu Personagem + até 3 Oponentes
        ├── calculator.js         # E.A (Refinamento), Vida, Sangue + Subtrair/Somar
        ├── skills.js             # Habilidades, Ativar, Reativar, Zerar CD e Usos
        ├── turns.js              # Passar 1 Turno, Desfazer e Reset
        └── logs.js               # Registro sequencial de contas nos status
```

## Como Executar

O frontend é autossuficiente: ele guarda tudo no `localStorage` do navegador e **não
depende do backend**. Há duas formas de abrir:

**Opção A — só o frontend (precisa de um servidor local por causa dos ES Modules):**

```bash
cd frontend
python3 -m http.server 8080
```

Acesse `http://localhost:8080`. Abrir o `index.html` com duplo clique (`file://`) **não
funciona**, porque o navegador bloqueia ES Modules nesse protocolo.

**Opção B — com o backend Express:**

```bash
cd backend
npm install
npm start
```

Acesse `http://localhost:3000`.

> O `index.html` carrega Tailwind e os ícones Lucide via CDN, então é preciso internet
> para o painel aparecer estilizado. Sem internet a lógica continua funcionando, mas
> sem formatação visual.

## Deploy na Vercel

O deploy é **estático**: a Vercel serve apenas a pasta `frontend/`. O painel guarda
tudo no `localStorage` do navegador e não chama a API, então funciona inteiro assim —
sem servidor, sem cold start e sem custo de função.

A configuração já está pronta em `vercel.json` (`outputDirectory: "frontend"`) e o
`backend/` fica fora do upload pelo `.vercelignore`.

**Pela CLI:**

```bash
npm i -g vercel
vercel          # preview
vercel --prod   # produção
```

Rode da **raiz do projeto** (onde está o `vercel.json`), não de dentro de `frontend/`.

**Pelo Git (importando o repositório no painel da Vercel):**

Framework Preset `Other`, Build Command vazio, Output Directory `frontend`. Se preferir,
dá para deixar o `vercel.json` de lado e apenas apontar **Root Directory → `frontend`**
nas configurações do projeto; o resultado é o mesmo.

### Por que o backend não vai para a Vercel

`backend/store/stateStore.js` persiste o combate com `fs.writeFileSync` em
`backend/data/state.json`. Na Vercel isso não funciona:

- o filesystem das funções é **somente leitura**, exceto `/tmp`;
- `/tmp` é **efêmero** e **por instância**, então cada requisição pode cair numa
  instância diferente e o estado se perde ou fica inconsistente.

Para ter estado no servidor (combate compartilhado entre o mestre e os jogadores, por
exemplo), o `state.json` precisa virar armazenamento de verdade — Vercel KV, Postgres ou
Blob, ou qualquer banco externo —, e as rotas de `backend/routes/combatRoutes.js` viram
funções em `api/`. A lógica em si já está isolada em `backend/services/combatRules.js`,
então essa migração mexe só na camada de persistência.

Enquanto isso, o Express continua servindo para rodar local (`npm start`), onde a
gravação em disco funciona normalmente.

### Cache

`vercel.json` marca `/js/*` e `/css/*` como `must-revalidate` de propósito: os arquivos
não têm hash no nome, então cache agressivo faria o navegador servir JS antigo depois de
um deploy. O `index.html` e os CDNs (Tailwind e Lucide) seguem o padrão da Vercel.

## Regras de Combate

| Conceito | O que é |
|---|---|
| **E.A / Vida / Sangue** | Status do combatente, sempre entre `0` e o máximo configurado. |
| **Refinamento** | Reduz em `%` apenas o dano de **E.A**, e apenas em **Subtrair**. Não afeta Vida, Sangue nem as somas. |
| **DC** | Quantos turnos a habilidade fica acesa. Cai 1 por turno. |
| **CD (Recarga)** | Turnos de espera. O campo `CD` guarda a recarga **base**; o valor que está correndo aparece no selo `Recarga · N`. |
| **Usos p. Batalha** | Quantas vezes a habilidade pode ser acionada. Cada **Ativar** ou **Reativar** gasta 1. |

Ciclo de uma habilidade:

```
Pronta ──Ativar (gasta 1 uso)──▶ Ativa (DC cai 1/turno)
                                    │ DC chega a 0
                                    ▼
                              Recarga (CD cai 1/turno)
                                    │ CD chega a 0
                                    ▼
                                  Pronta ──Reativar (gasta 1 uso, devolve o DC inicial)──▶ ...
```

- **Ativar** só funciona com `DC > 0`, `Recarga = 0` e `Usos > 0`.
- **Reativar** só funciona com `DC = 0`, `Recarga = 0`, `Usos > 0` e um DC inicial já registrado.
- **Zerar CD** aparece durante a recarga, para o mestre liberar a habilidade na hora.
- Editar o DC na mão também funciona: ao passar o turno, o DC inicial é registrado
  automaticamente (sem gastar uso), então o **Reativar** passa a funcionar depois.
- **Desfazer** reverte a última passagem de turno, restaurando DC, recarga, usos,
  status, refinamento e o registro de contas.

## Correções aplicadas

1. **Reset quebrava o painel.** Os listeners guardavam uma referência ao objeto de
   estado antigo, enquanto o reset criava um novo. Depois de "Resetar Tudo", a
   calculadora, a edição de status, o "+ Oponente" e o "Limpar" paravam de responder.
   O reset agora muta o estado no lugar (`resetStateInPlace`), mantendo uma única
   referência durante toda a vida da página.
2. **Status sem limite.** E.A, Vida e Sangue podiam ficar negativos ou passar do
   máximo. Agora todo cálculo e toda edição manual passam por um clamp em `[0, máx]`,
   e o registro marca `(limite)` quando o valor bateu no piso ou no teto.
3. **Cooldown nunca re-armava.** O CD contava até 0 e ficava lá para sempre. Agora o
   campo `CD` guarda a recarga base e a recarga reinicia sozinha quando o DC chega a 0.
4. **"Usos p. Batalha" descontava no lugar errado.** O uso era consumido na passagem
   de turno (e também ao digitar um DC na mão). Agora só **Ativar** e **Reativar**
   gastam uso, e ambos exigem `Usos > 0` e `Recarga = 0`.
5. **Desfazer era parcial.** O snapshot guardava apenas turno e combatentes. Agora
   inclui o registro de contas e o refinamento.
6. **Estado antigo travava a abertura.** Um `localStorage` sem `history` lançava
   `TypeError` na primeira renderização. `normalizeState` agora migra estados de
   versões anteriores (cria `history`, deriva `baseCooldown`, limita valores fora
   da faixa e corrige o combatente ativo inválido).
7. **Nomes de oponente repetidos.** Remover o "Oponente 1" e adicionar outro gerava
   dois com o mesmo nome. Agora o próximo número livre é calculado.

Extras: `PUT /api/state` passou a validar e normalizar o corpo antes de gravar, e foi
adicionada a rota `POST /api/combatants/:id/skills/:skillId/clear-cooldown`.

## Nota sobre duplicação de lógica

As regras de combate existem em **dois arquivos** — `frontend/js/rules.js` (ES Modules)
e `backend/services/combatRules.js` (CommonJS) — porque os dois lados usam sistemas de
módulo diferentes. **Alterou um, altere o outro.** Hoje o frontend não chama a API: ele
opera no `localStorage` e o backend só serve os arquivos estáticos, então a divergência
não aparece em uso normal — mas aparece no dia em que o frontend passar a consumir
`/api`. Unificar isso (frontend consumindo a API e uma única fonte de verdade) é o
próximo passo natural do projeto.
