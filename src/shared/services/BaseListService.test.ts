/// <reference types="mocha" />
import { expect } from 'chai';
import {
  buildDiscussionPageUrl,
  buildDisplayFormUrl,
  buildGetItemsUrl,
  buildItemsUrl,
  buildItemUrl,
  buildListUrl,
  buildNotExpiredFilter,
  buildRootFolderUrl,
  describeStatus,
  escapeListTitle,
  MAX_TOP,
  normalizeTop,
  toAbsoluteUrl,
  toODataDateTime
} from './ODataHelpers';

const WEB: string = 'https://intranet.contoso.local/sites/rh';

describe('ODataHelpers (BaseListService)', () => {

  describe('escapeListTitle', () => {
    it('duplica aspas simples antes de codificar', () => {
      expect(escapeListTitle("Q1 'draft'")).to.equal("Q1%20''draft''");
    });

    it('codifica & e espaços', () => {
      expect(escapeListTitle('RH & Pessoas')).to.equal('RH%20%26%20Pessoas');
    });

    it('codifica acentos', () => {
      expect(escapeListTitle('Comunicações')).to.equal('Comunica%C3%A7%C3%B5es');
    });

    it('aceita título vazio/nulo sem lançar', () => {
      expect(escapeListTitle('')).to.equal('');
      expect(escapeListTitle(null as any)).to.equal('');
    });
  });

  describe('buildListUrl', () => {
    it('remove barra final do site', () => {
      expect(buildListUrl(WEB + '/', 'Anúncios'))
        .to.equal(WEB + "/_api/web/lists/GetByTitle('An%C3%BAncios')");
    });
  });

  describe('buildItemsUrl', () => {
    it("monta $select, $expand, $filter, $orderby e $top para títulos com apóstrofo (Q1 'draft')", () => {
      const url: string = buildItemsUrl(WEB, "Q1 'draft'", {
        select: ['Id', 'Title', 'Author/Title'],
        expand: ['Author'],
        filter: 'FSObjType eq 1',
        orderBy: 'Modified desc',
        top: 15
      });
      expect(url).to.equal(
        WEB + "/_api/web/lists/GetByTitle('Q1%20''draft''')/items" +
        '?$select=Id,Title,Author/Title&$expand=Author&$filter=FSObjType%20eq%201&$orderby=Modified%20desc&$top=15');
    });

    it('escapa & (RH & Pessoas) para não quebrar a query string', () => {
      const url: string = buildItemsUrl(WEB, 'RH & Pessoas', { select: ['Id'], top: 5 });
      expect(url).to.equal(WEB + "/_api/web/lists/GetByTitle('RH%20%26%20Pessoas')/items?$select=Id&$top=5");
    });

    it('trata títulos com espaços e acentos', () => {
      const url: string = buildItemsUrl(WEB, 'Discussões da Equipe', { select: ['Id'], top: 1 });
      expect(url).to.contain("GetByTitle('Discuss%C3%B5es%20da%20Equipe')");
    });

    it('sempre inclui $top, usando o padrão quando ausente', () => {
      expect(buildItemsUrl(WEB, 'X', { select: ['Id'] })).to.contain('$top=20');
    });

    it('limita $top ao máximo permitido', () => {
      expect(buildItemsUrl(WEB, 'X', { select: ['Id'], top: 99999 })).to.contain('$top=' + MAX_TOP);
    });

    it('omite parâmetros não informados', () => {
      const url: string = buildItemsUrl(WEB, 'X', { select: ['Id'], top: 3 });
      expect(url).to.not.contain('$expand');
      expect(url).to.not.contain('$filter');
      expect(url).to.not.contain('$orderby');
    });
  });

  describe('buildItemUrl / buildGetItemsUrl / buildRootFolderUrl', () => {
    it('monta a URL de um item sem $top', () => {
      expect(buildItemUrl(WEB, 'X', 42, { select: ['Id', 'Body'] }))
        .to.equal(WEB + "/_api/web/lists/GetByTitle('X')/items(42)?$select=Id,Body");
    });

    it('monta a URL do GetItems', () => {
      expect(buildGetItemsUrl(WEB, 'X', { select: ['Id'], expand: ['Author'] }))
        .to.equal(WEB + "/_api/web/lists/GetByTitle('X')/GetItems?$select=Id&$expand=Author");
    });

    it('monta a URL da pasta raiz', () => {
      expect(buildRootFolderUrl(WEB, "Comunicados 'TI'"))
        .to.equal(WEB + "/_api/web/lists/GetByTitle('Comunicados%20''TI''')/RootFolder?$select=ServerRelativeUrl");
    });
  });

  describe('normalizeTop', () => {
    it('aceita inteiros válidos e strings numéricas', () => {
      expect(normalizeTop(10)).to.equal(10);
      expect(normalizeTop('7')).to.equal(7);
    });

    it('usa o fallback para valores inválidos', () => {
      expect(normalizeTop(undefined)).to.equal(20);
      expect(normalizeTop('abc', 5)).to.equal(5);
      expect(normalizeTop(0)).to.equal(20);
      expect(normalizeTop(-3)).to.equal(20);
    });
  });

  describe('describeStatus', () => {
    it('401 → notAuthenticated', () => { expect(describeStatus(401)).to.equal('notAuthenticated'); });
    it('403 → accessDenied', () => { expect(describeStatus(403)).to.equal('accessDenied'); });
    it('404 → notFound', () => { expect(describeStatus(404)).to.equal('notFound'); });
    it('429 → throttled', () => { expect(describeStatus(429)).to.equal('throttled'); });
    it('503 → throttled', () => { expect(describeStatus(503)).to.equal('throttled'); });
    it('500 → unknown', () => { expect(describeStatus(500)).to.equal('unknown'); });
    it('0 (falha de rede) → unknown', () => { expect(describeStatus(0)).to.equal('unknown'); });
  });

  describe('datas OData', () => {
    it('formata datetime em UTC', () => {
      expect(toODataDateTime(new Date(Date.UTC(2026, 11, 1, 9, 5, 3)))).to.equal("datetime'2026-12-01T09:05:03Z'");
    });

    it('monta o filtro de não expirados', () => {
      expect(buildNotExpiredFilter(new Date(Date.UTC(2026, 0, 2, 0, 0, 0))))
        .to.equal("(Expires ge datetime'2026-01-02T00:00:00Z') or (Expires eq null)");
    });
  });

  describe('URLs nativas', () => {
    it('converte caminho relativo ao servidor em absoluto', () => {
      expect(toAbsoluteUrl(WEB, '/sites/rh/Lists/Comunicados')).to.equal('https://intranet.contoso.local/sites/rh/Lists/Comunicados');
    });

    it('mantém URLs já absolutas e trata vazio', () => {
      expect(toAbsoluteUrl(WEB, 'https://outro/x')).to.equal('https://outro/x');
      expect(toAbsoluteUrl(WEB, '')).to.equal('');
    });

    it('monta DispForm.aspx', () => {
      expect(buildDisplayFormUrl('https://srv/sites/rh/Lists/Comunicados/', 7))
        .to.equal('https://srv/sites/rh/Lists/Comunicados/DispForm.aspx?ID=7');
    });

    it('monta Flat.aspx com RootFolder codificado', () => {
      expect(buildDiscussionPageUrl('https://srv/sites/rh/Lists/Discussao', '/sites/rh/Lists/Discussao/Férias & folgas'))
        .to.equal('https://srv/sites/rh/Lists/Discussao/Flat.aspx?RootFolder=%2Fsites%2Frh%2FLists%2FDiscussao%2FF%C3%A9rias%20%26%20folgas');
    });
  });
});
