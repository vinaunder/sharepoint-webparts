# sharepoint-componentes

Solução SPFx **1.4.1** (React 15 / Office UI Fabric React 5 / TypeScript 2.4) com duas Web Parts para
**SharePoint Server 2019** e **SharePoint Server Subscription Edition**:

| Web Part | Pasta | Lista de origem |
| :--- | :--- | :--- |
| Discussion List | `src/webparts/discussionList` | Quadro de Discussão (*Discussion Board*) |
| Announcement List | `src/webparts/announcementList` | Anúncios (*Announcements*) |

A arquitetura e as regras do projeto estão em [`CLAUDE.md`](CLAUDE.md).

## Ambiente (Windows)

O SPFx 1.4.1 exige **Node 8**. Com [nvm-windows](https://github.com/coreybutler/nvm-windows):

```bash
nvm install 8.17.0
nvm use 8.17.0
npm install gulp-cli@2.3.0 yo@2.0.6 @microsoft/generator-sharepoint@1.10.0 --global
npm install
```

## Comandos

| Comando | O que faz |
| :--- | :--- |
| `gulp serve --nobrowser` | Servidor local (porta 4321). Ajuste `initialPage` em `config/serve.json` para o workbench do farm. |
| `gulp test --initkarma` | Gera o `karma.config.js` (uma única vez). |
| `gulp test` | Testes unitários (`*.test.ts`). |
| `npm run ship` | `clean` + `bundle --ship` + `package-solution --ship` → `sharepoint/solution/sharepoint-componentes.sppkg` |

Antes de cada novo `.sppkg`, incremente `solution.version` em `config/package-solution.json`.

## Estrutura

```text
src/shared/
  models/IListServiceModels.ts    ServiceStatus, ViewState, OpenMode, IServiceError
  services/ODataHelpers.ts        Funções puras: buildItemsUrl, describeStatus, filtros e URLs nativas
  services/BaseListService.ts     Wrapper de SPHttpClient (reexporta ODataHelpers)
  utils/htmlSanitizer.ts          Sanitização por lista branca + texto puro para prévias
  utils/parsers.ts, utils/text.ts Parsers tolerantes, formatação, busca sem acentos
  components/StatusView.tsx       Estados loading / empty / accessDenied / error
  loc/                            Textos comuns (pt-br, en-us)
src/webparts/<webpart>/
  services/*Models.ts             Interfaces + mapeadores puros (testados)
  services/*Service.ts            Chamadas REST
  components/                     Lista, painel de detalhes, estilos
```
