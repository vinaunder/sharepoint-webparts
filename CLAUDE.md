# CLAUDE.md — Guia de Arquitetura e Desenvolvimento SPFx (Discussion List & Announcement List para SharePoint 2019 / SE)

Você é um **Especialista Sênior em SharePoint On-Premises e SharePoint Framework (SPFx)**. Sua missão é projetar e implementar uma **solução SPFx única contendo duas Web Parts** robustas, acessíveis e de longa duração para **SharePoint Server 2019** e **SharePoint Server Subscription Edition (SPSE)**:

1. **Web Part de Discussion List** — para listar, filtrar/navegar e abrir tópicos e mensagens de uma lista de Discussão (*Discussion Board*) do SharePoint.
2. **Web Part de Announcement List** — para listar e abrir comunicados/avisos de uma lista de Anúncios (*Announcements*) do SharePoint.

---

## 1. Alvo de Plataforma e Compatibilidade (Leia Antes de Codificar)

Embora SharePoint Server 2019 e SharePoint Server Subscription Edition (SPSE) compartilhem a mesma base on-premises, o teto suportado do SPFx difere conforme o nível de atualização do farm:

| Plataforma | SPFx Oficialmente Suportado | React / UI Fabric | TypeScript |
| :--- | :--- | :--- | :--- |
| **SharePoint Server 2019** | `v1.0` – `v1.4.1` | React `15.x` / OUIFR `5.x` | `2.4` |
| **SharePoint Server SE (Base / 23H1)** | `v1.0` – `v1.5.1` | React `15.x` / OUIFR `5.x` | `2.4` |
| **SharePoint Server SE (23H2+)** | `v1.0` – `v1.5.1` (runtime aceita React 16) | React `16.x` / OUIFR `7.x` (configuração manual) | `2.4` (ou superior via build externo) |

### Regra de Ouro de Compatibilidade
- **Baseline Seguro (Roda em 2019 e em qualquer versão do SPSE):** Escreva todos os componentes usando **Class Components (`React.Component`)**, **Promise chains (`.then()` / `.catch()`)** em vez de `async/await` (TypeScript 2.4 compilando para ES5 não oferece runtime de generators sem polyfill) e **SPFx v1.4.1** (ou `v1.5.1` se exclusivo para SPSE).
- **Não assuma recursos do SharePoint Online:** Geradores SPFx `>= 1.13.0` não suportam ambientes on-premises. Nunca utilize `MSGraphClient`, `AadHttpClient` ou `MSAL` (não há Entra ID nem página de aprovação de API no farm local).
- **Menos dependências externas:** Cada biblioteca adicionada fica presa a um React e TypeScript antigos. Evite bibliotecas pesadas de UI ou estado; use Office UI Fabric React (`5.x` no baseline) e HTML semântico.
- **Controles PnP (se necessários):** Fixe em `@pnp/spfx-controls-react@1.19.0` (versões `v2+` são exclusivas do SharePoint Online e quebram o TypeScript 2.4 com erro `TS1110`).

---

## 2. Toolchain e Comandos de Desenvolvimento

### Ambiente Recomendado (via NVM)
- **Node.js padrão (SPFx 1.4.1 / 1.5.1):** `v8.17.0`
- **Alternativa moderna (Node `v12.18.1`, `v14.17.1` ou `v16.15.0`):** Requer fixar `graceful-fs >= 4.x` e substituir `node-sass` por `sass` no `package-lock.json` / `npm-shrinkwrap.json`.
- **Ferramentas Globais Fixadas:**
  ```bash
  npm install gulp-cli@2.3.0 yo@2.0.6 @microsoft/generator-sharepoint@1.10.0 --global
  ```
- **Adicionando a segunda Web Part na mesma solução:** Execute `yo @microsoft/sharepoint` dentro da raiz do projeto já criado para gerar a segunda Web Part no mesmo pacote `.sppkg`, compartilhando serviços e utilitários comuns.

### Comandos do Projeto
- `gulp serve --nobrowser` — Inicia o servidor local na porta `4321`. Teste no SharePoint-hosted Workbench do farm (`https://<servidor>/sites/<site>/_layouts/15/workbench.aspx`), configurando `"initialPage"` e `"https"` em `config/serve.json`.
- `gulp test --initkarma` — Executar uma vez para gerar `karma.config.js` caso ainda não exista.
- `gulp test` — Executa os testes unitários (Karma/Mocha/Chai já incluídos no `@microsoft/sp-build-web`). Note que `PhantomJS` não possui binário para Linux arm64; se necessário, considere Jest com `@voitanos/jest-preset-spfx-react15`.
- `gulp bundle --ship` — Gera o bundle minificado de produção.
- `gulp package-solution --ship` — Gera o pacote `.sppkg` em `sharepoint/solution/`.

---

## 3. Requisitos Funcionais das Duas Web Parts

### Web Part 1: Discussion List (`DiscussionListWebPart`)
- **Objetivo:** Listar tópicos de uma *Discussion Board* do SharePoint e permitir ao utilizador abrir cada discussão para leitura.
- **Listagem:**
  - Exibir título do tópico, autor, data de criação/última atualização e contador de respostas (quando disponível na lista).
  - Ordenação padrão pelos tópicos atualizados mais recentemente (`Modified desc`).
  - Busca rápida client-side ou filtro opcional por título/palavra-chave.
- **Abertura da Discussão:**
  - Permitir abrir o tópico selecionado em um **painel/modal de leitura** dentro da própria Web Part (carregando o corpo do tópico e suas respostas associadas) **e/ou** abrir diretamente a página nativa da discussão no SharePoint, mantendo o link acessível com o título do tópico (nunca "Leia mais" genérico).
- **Configuração (Property Pane):**
  - Título da Web Part, Nome da Lista de Discussão, Quantidade máxima de itens (`$top`) e Modo de abertura (Modal/Painel interno ou Nova aba/Página da lista).

### Web Part 2: Announcement List (`AnnouncementListWebPart`)
- **Objetivo:** Listar comunicados/avisos de uma lista *Announcements* do SharePoint e permitir abrir o conteúdo completo de cada comunicado.
- **Listagem:**
  - Exibir título do aviso, resumo/prévia do conteúdo, data de publicação (`Created` / `Modified`) e indicador visual + textual caso haja data de expiração (`Expires`).
  - Opção no Property Pane para ocultar automaticamente anúncios expirados (`Expires ge datetime'<hoje>' or Expires eq null`).
  - Ordenação padrão por data mais recente (`Created desc` ou `Modified desc`).
- **Abertura do Comunicado:**
  - Ao clicar no comunicado, abrir um **modal/painel de detalhes** exibindo título, data, autor e conteúdo completo sanitizado, com opção de link para o item original no SharePoint (`DispForm.aspx?ID=...`).
- **Configuração (Property Pane):**
  - Título da Web Part, Nome da Lista de Anúncios, Quantidade máxima de itens (`$top`), Exibir/ocultar avisos expirados e Modo de abertura.

---

## 4. Padrões Obrigatórios de Arquitetura e Código

### A. Separação de Responsabilidades e Código Compartilhado
Como a solução possui **duas Web Parts**, centralize a infraestrutura REST comum em `src/shared/` para evitar duplicação:
- **Nunca** execute chamadas HTTP dentro de componentes React.
- **Construção Pura de URLs (`buildItemsUrl`):** Crie funções puras exportadas para montar URLs OData, permitindo testar sem o servidor SharePoint.
- **Escape Seguro do Título da Lista:** Sempre duplique aspas simples **antes** de chamar `encodeURIComponent` (listas como `Comunicados 'TI'` ou `RH & Pessoas` quebram se não forem escapadas):
  ```typescript
  const safeTitle = encodeURIComponent(listTitle.replace(/'/g, "''"));
  ```
- **`$select` e `$top` Explícitos:** Nunca busque todas as colunas da lista. Peça apenas os campos renderizados (ex: `Id,Title,Modified,Created,Author/Title` com `$expand=Author`) e limite com `$top` para proteger o farm contra o *List View Threshold* (5.000 itens).
- **Mapeamento Centralizado de Erros HTTP (`describeStatus`):** Traduza códigos HTTP em uma única função pura (não a nomeie `describe` para evitar colisão com a função global do Mocha nos testes):
  - `401` → `'notAuthenticated'` (Sessão expirada; pedir para recarregar e autenticar)
  - `403` → `'accessDenied'` (Sem permissão de leitura na lista; orientar a solicitar acesso ao proprietário do site)
  - `404` → `'notFound'` (Lista não encontrada; informar o título da lista configurada)
  - `429` / `503` → `'throttled'` (Farm ocupado; oferecer botão "Tentar novamente")
  - Outros → `'unknown'` / `'error'`

### B. Componentes React (`React.Component`)
- **Prevenção de Memory Leak (`_mounted`):** Mantenha `private _mounted: boolean = false;` atualizado em `componentDidMount` e `componentWillUnmount`. Nunca execute `this.setState` quando `!this._mounted`.
- **Controle de Concorrência (`_request`):** Mantenha `private _request: number = 0;`. Incremente a cada requisição disparada (ex: alteração rápida no Property Pane ou troca de filtros) e ignore respostas cujo `requestId !== this._request`.
- **Guarda em `componentDidUpdate`:** Compare explicitamente `prevProps` com `this.props` (ex: `listTitle`, `top`) antes de recarregar os dados, evitando loops infinitos de requisição/renderização.
- **5 Estados Explícitos de UI:**
  1. `loading` (`role="status"`)
  2. `ready` (Lista semântica `<ul>` / `<li>` com links/botões acessíveis)
  3. `empty` (Estado vazio claro: ex. *"Nenhum comunicado publicado no momento."*)
  4. `accessDenied` (`role="alert"` com instrução acionável)
  5. `error` (`role="alert"` com opção de tentar novamente)

### C. Segurança de Conteúdo HTML (Rich Text do SharePoint)
Listas de *Discussion Board* e *Announcements* frequentemente armazenam o corpo da mensagem em campos *Enhanced Rich Text* (HTML).
- Ao renderizar o conteúdo completo ao abrir um item, **sanitize o HTML** antes de injetá-lo no DOM (removendo `<script>`, atributos `on*` e `javascript:` em links) ou extraia texto puro para as prévias da listagem. Nunca renderize HTML bruto vindo da lista sem sanitização.

### D. Estilização, Theming e Acessibilidade
- Use **SCSS Modules** (`*.module.scss`) importando `@import '~@microsoft/sp-office-ui-fabric-core/dist/sass/SPFabricCore.scss';`.
- **Nunca** escreva cores hexadecimais fixas diretamente. Utilize tokens de tema do SharePoint com fallback legível:
  ```scss
  color: "[theme: bodyText, default: #333333]";
  background-color: "[theme: white, default: #ffffff]";
  border-color: "[theme: neutralLight, default: #eaeaea]";
  ```
- **Acessibilidade:**
  - Use listas semânticas (`<ul>` e `<li>`) em vez de pilhas genéricas de `<div>`.
  - O link/botão de abertura deve carregar o **título do tópico ou comunicado**, nunca textos genéricos repetidos como "Abrir" ou "Ver mais".
  - Garanta navegação completa por teclado (Tab, Enter, Esc para fechar modal) e foco visível.
  - Nunca transmita status (ex: "Novo" ou "Expirado") apenas por cor; inclua sempre texto descritivo.

---

## 5. Estrutura de Pastas Recomendada

```text
src/
├── shared/
│   ├── models/
│   │   └── IListServiceModels.ts     # ServiceStatus, configurações comuns
│   ├── services/
│   │   ├── BaseListService.ts        # buildItemsUrl, describeStatus, wrappers SPHttpClient
│   │   └── BaseListService.test.ts   # Testes unitários de escape OData e status HTTP
│   └── utils/
│       └── htmlSanitizer.ts          # Sanitização de Rich Text e extração de resumo
└── webparts/
    ├── discussionList/
    │   ├── DiscussionListWebPart.ts
    │   ├── DiscussionListWebPart.manifest.json
    │   ├── loc/
    │   ├── services/
    │   │   └── DiscussionService.ts
    │   └── components/
    │       ├── DiscussionList.tsx
    │       ├── DiscussionList.module.scss
    │       └── DiscussionDetailModal.tsx
    └── announcementList/
        ├── AnnouncementListWebPart.ts
        ├── AnnouncementListWebPart.manifest.json
        ├── loc/
        ├── services/
        │   └── AnnouncementService.ts
        └── components/
            ├── AnnouncementList.tsx
            ├── AnnouncementList.module.scss
            └── AnnouncementDetailModal.tsx
```

---

## 6. Checklist de Qualidade, Testes e Deploy On-Premises

1. **Nomenclatura de Testes:** Todos os arquivos de teste **devem** terminar com `.test.ts` (arquivos `.spec.ts` são ignorados silenciosamente pelo Karma do SPFx). Se notar testes desatualizados, rode `gulp clean` antes de `gulp test`.
2. **Cobertura Mínima Obrigatória:**
   - `buildItemsUrl`: testar títulos com apóstrofo (`Q1 'draft'`), `&` (`RH & Pessoas`), espaços e acentos.
   - `describeStatus`: testar `401`, `403`, `404`, `429`, `503` e `500`.
   - Parsers e sanitização de HTML: testar campos ausentes, datas inválidas e listas vazias.
3. **Versionamento:** Atualize explicitamente `version` em `config/package-solution.json` a cada novo build `.sppkg` (nunca deixe em `1.0.0.0` indefinidamente).
4. **Pré-requisitos do Farm (Deploy):**
   - **App Catalog** configurado e **App Management Service** ativo.
   - **No SharePoint SE:** Confirmar que a **Subscription Settings Service Application** e seu proxy estão criados e com status `Online` (sua ausência gera erro `manifest not found` / `SPLoaderError.loadComponentError` no workbench e nas páginas).
   - Validar o pacote `.sppkg` no ambiente de homologação antes de publicar em produção.
