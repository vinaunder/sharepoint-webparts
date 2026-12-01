/// <reference types="mocha" />
import { expect } from 'chai';
import { htmlToPlainText, isSafeUrl, sanitizeHtml, truncateText } from './htmlSanitizer';

describe('htmlSanitizer', () => {

  describe('isSafeUrl', () => {
    it('aceita http, https, mailto e relativas', () => {
      expect(isSafeUrl('https://srv/a')).to.equal(true);
      expect(isSafeUrl('http://srv/a')).to.equal(true);
      expect(isSafeUrl('mailto:rh@contoso.local')).to.equal(true);
      expect(isSafeUrl('/sites/rh/Paginas/x.aspx')).to.equal(true);
      expect(isSafeUrl('#ancora')).to.equal(true);
    });

    it('bloqueia javascript:, vbscript: e data:, inclusive ofuscados', () => {
      expect(isSafeUrl('javascript:alert(1)')).to.equal(false);
      expect(isSafeUrl('  JavaScript:alert(1)')).to.equal(false);
      expect(isSafeUrl('java\tscript:alert(1)')).to.equal(false);
      expect(isSafeUrl('vbscript:msgbox(1)')).to.equal(false);
      expect(isSafeUrl('data:text/html;base64,AAAA')).to.equal(false);
    });

    it('rejeita nulo', () => {
      expect(isSafeUrl(null as any)).to.equal(false);
    });
  });

  describe('sanitizeHtml', () => {
    it('retorna string vazia para entrada ausente', () => {
      expect(sanitizeHtml('')).to.equal('');
      expect(sanitizeHtml(null as any)).to.equal('');
      expect(sanitizeHtml(undefined as any)).to.equal('');
    });

    it('remove <script> com o conteúdo', () => {
      const out: string = sanitizeHtml('<p>Olá</p><script>alert(1)</script>');
      expect(out).to.equal('<p>Olá</p>');
    });

    it('remove atributos on* e style/class', () => {
      const out: string = sanitizeHtml('<p onclick="x()" style="color:red" class="ExternalClass1">Texto</p>');
      expect(out).to.equal('<p>Texto</p>');
    });

    it('remove href javascript: e mantém o texto do link', () => {
      const out: string = sanitizeHtml('<a href="javascript:alert(1)">clique</a>');
      expect(out).to.contain('clique');
      expect(out).to.not.contain('javascript');
      expect(out).to.not.contain('href');
    });

    it('mantém links seguros abrindo em nova aba com rel=noopener', () => {
      const out: string = sanitizeHtml('<a href="https://srv/x">doc</a>');
      expect(out).to.contain('href="https://srv/x"');
      expect(out).to.contain('target="_blank"');
      expect(out).to.contain('rel="noopener noreferrer"');
    });

    it('remove <img> com src inseguro e onerror', () => {
      expect(sanitizeHtml('<img src="javascript:x" onerror="alert(1)">')).to.equal('');
      const ok: string = sanitizeHtml('<img src="/img/a.png" onerror="alert(1)" alt="A">');
      expect(ok).to.contain('src="/img/a.png"');
      expect(ok).to.not.contain('onerror');
    });

    it('remove iframe, object, form e svg', () => {
      const out: string = sanitizeHtml('<iframe src="x"></iframe><object></object><form><input></form><svg onload="x"></svg><b>ok</b>');
      expect(out).to.equal('<b>ok</b>');
    });

    it('desembrulha tags desconhecidas mantendo o conteúdo sanitizado', () => {
      const out: string = sanitizeHtml('<font color="red">a<script>x</script><b>b</b></font>');
      expect(out).to.equal('a<b>b</b>');
    });

    it('remove comentários e zero-width spaces', () => {
      expect(sanitizeHtml('<p>a<!-- c -->​b</p>')).to.equal('<p>ab</p>');
    });
  });

  describe('htmlToPlainText', () => {
    it('retorna string vazia para entrada ausente', () => {
      expect(htmlToPlainText('')).to.equal('');
      expect(htmlToPlainText(null as any)).to.equal('');
    });

    it('extrai texto, separa blocos e decodifica entidades', () => {
      expect(htmlToPlainText('<div class="ExternalClass"><p>Reunião&nbsp;geral</p><p>R&amp;D</p></div>'))
        .to.equal('Reunião geral R&D');
    });

    it('ignora o conteúdo de <script> e <style>', () => {
      expect(htmlToPlainText('<style>p{}</style><p>Texto</p><script>alert(1)</script>')).to.equal('Texto');
    });

    it('trunca na fronteira de palavra', () => {
      expect(htmlToPlainText('<p>um dois tres quatro cinco</p>', 10)).to.equal('um dois…');
    });
  });

  describe('truncateText', () => {
    it('não altera textos curtos', () => {
      expect(truncateText('abc', 10)).to.equal('abc');
    });

    it('trata vazio', () => {
      expect(truncateText('', 10)).to.equal('');
    });
  });
});
