/// <reference types="mocha" />
import { expect } from 'chai';
import { parseCount, parseDate, parseId, parsePerson, parseString } from './parsers';
import { foldText, formatString, matchesSearch } from './text';

describe('parsers', () => {

  describe('parseDate', () => {
    it('lê datas ISO do SharePoint', () => {
      const date: Date | undefined = parseDate('2026-11-30T14:22:10Z');
      expect(date).to.not.equal(undefined);
      expect((date as Date).getTime()).to.equal(Date.UTC(2026, 10, 30, 14, 22, 10));
    });

    it('retorna undefined para ausentes e inválidas', () => {
      expect(parseDate(undefined)).to.equal(undefined);
      expect(parseDate(null)).to.equal(undefined);
      expect(parseDate('')).to.equal(undefined);
      expect(parseDate('não é data')).to.equal(undefined);
    });
  });

  describe('parsePerson', () => {
    it('lê Author expandido', () => {
      expect(parsePerson({ Id: 12, Title: 'Ana Souza' })).to.deep.equal({ id: 12, title: 'Ana Souza' });
    });

    it('retorna undefined para ausente ou sem Title', () => {
      expect(parsePerson(undefined)).to.equal(undefined);
      expect(parsePerson({})).to.equal(undefined);
      expect(parsePerson('Ana')).to.equal(undefined);
    });
  });

  describe('parseCount', () => {
    it('lê número, string e lookup "id;#valor"', () => {
      expect(parseCount(3)).to.equal(3);
      expect(parseCount('4')).to.equal(4);
      expect(parseCount('12;#5')).to.equal(5);
      expect(parseCount(0)).to.equal(0);
    });

    it('retorna undefined quando indisponível', () => {
      expect(parseCount(undefined)).to.equal(undefined);
      expect(parseCount(null)).to.equal(undefined);
      expect(parseCount('')).to.equal(undefined);
      expect(parseCount('abc')).to.equal(undefined);
    });
  });

  describe('parseId / parseString', () => {
    it('valida ids positivos', () => {
      expect(parseId(5)).to.equal(5);
      expect(parseId('8')).to.equal(8);
      expect(parseId(0)).to.equal(undefined);
      expect(parseId(undefined)).to.equal(undefined);
    });

    it('converte nulos em string vazia', () => {
      expect(parseString(null)).to.equal('');
      expect(parseString(undefined)).to.equal('');
      expect(parseString(7)).to.equal('7');
    });
  });
});

describe('text', () => {
  it('formatString substitui placeholders e preserva os ausentes', () => {
    expect(formatString('Lista "{0}" com {1} itens', 'RH', 3)).to.equal('Lista "RH" com 3 itens');
    expect(formatString('{0} {1}', 'a')).to.equal('a {1}');
  });

  it('foldText remove acentos e caixa', () => {
    expect(foldText('Reunião de Férias ÇÃO')).to.equal('reuniao de ferias cao');
  });

  it('matchesSearch ignora acentos e exige todos os termos', () => {
    expect(matchesSearch('ferias reuniao', ['Reunião sobre férias', 'Ana'])).to.equal(true);
    expect(matchesSearch('ana', ['Reunião', 'Ana Souza'])).to.equal(true);
    expect(matchesSearch('orçamento', ['Reunião', 'Ana'])).to.equal(false);
    expect(matchesSearch('   ', ['qualquer'])).to.equal(true);
  });
});
