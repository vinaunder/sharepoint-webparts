/**
 * Sanitização de Rich Text do SharePoint (campos Body de Discussões e Anúncios).
 *
 * Estratégia de lista branca: o HTML é interpretado em um documento INERTE
 * (document.implementation.createHTMLDocument — sem execução de script nem carga de recursos),
 * e só sobrevivem tags/atributos conhecidos. Funciona em IE11, Edge, Chrome e PhantomJS.
 */

const ALLOWED_TAGS: { [tag: string]: boolean } = {
  a: true, b: true, blockquote: true, br: true, caption: true, code: true, div: true, em: true,
  h1: true, h2: true, h3: true, h4: true, h5: true, h6: true, hr: true, i: true, img: true, li: true,
  ol: true, p: true, pre: true, s: true, span: true, strike: true, strong: true, sub: true, sup: true,
  table: true, tbody: true, td: true, tfoot: true, th: true, thead: true, tr: true, u: true, ul: true
};

/** Removidas inteiramente, com todo o conteúdo. */
const DROPPED_TAGS: { [tag: string]: boolean } = {
  applet: true, base: true, button: true, embed: true, form: true, frame: true, frameset: true,
  iframe: true, input: true, link: true, math: true, meta: true, noscript: true, object: true,
  option: true, script: true, select: true, style: true, svg: true, template: true, textarea: true,
  title: true
};

const GLOBAL_ATTRS: { [attr: string]: boolean } = { title: true, dir: true, lang: true };

const TAG_ATTRS: { [tag: string]: { [attr: string]: boolean } } = {
  a: { href: true },
  img: { src: true, alt: true, width: true, height: true },
  ol: { start: true },
  td: { colspan: true, rowspan: true },
  th: { colspan: true, rowspan: true, scope: true }
};

const SAFE_SCHEMES: { [scheme: string]: boolean } = { 'http:': true, 'https:': true, 'mailto:': true, 'tel:': true };

/** Aceita http(s), mailto, tel e URLs relativas. Bloqueia javascript:, vbscript:, data: etc. */
export function isSafeUrl(url: string): boolean {
  if (url === null || url === undefined) {
    return false;
  }
  // Remove espaços e caracteres de controle usados para ofuscar o esquema (ex.: "java\tscript:").
  const normalized: string = String(url).replace(/[\u0000- \u007F-\u009F]/g, '').toLowerCase();
  const schemeMatch: RegExpMatchArray | null = normalized.match(/^([a-z][a-z0-9+.\-]*:)/);
  if (!schemeMatch) {
    return true; // relativa ou protocol-relative
  }
  return SAFE_SCHEMES[schemeMatch[1]] === true;
}

function createInertDocument(): Document {
  return document.implementation.createHTMLDocument('');
}

function sanitizeAttributes(element: Element, tag: string): void {
  const allowedForTag: { [attr: string]: boolean } = TAG_ATTRS[tag] || {};
  for (let i: number = element.attributes.length - 1; i >= 0; i--) {
    const name: string = element.attributes[i].name.toLowerCase();
    if (!GLOBAL_ATTRS[name] && !allowedForTag[name]) {
      element.removeAttribute(element.attributes[i].name);
    }
  }
  if (tag === 'a') {
    const href: string | null = element.getAttribute('href');
    if (href !== null && !isSafeUrl(href)) {
      element.removeAttribute('href');
    }
    if (element.getAttribute('href') !== null) {
      element.setAttribute('target', '_blank');
      element.setAttribute('rel', 'noopener noreferrer');
    }
  }
}

function sanitizeChildren(parent: Node): void {
  // Snapshot: a lista viva muda durante a iteração.
  const children: Node[] = [];
  for (let i: number = 0; i < parent.childNodes.length; i++) {
    children.push(parent.childNodes[i]);
  }

  for (let i: number = 0; i < children.length; i++) {
    const node: Node = children[i];

    if (node.nodeType === 3) { // texto
      continue;
    }
    if (node.nodeType !== 1) { // comentários, CDATA, PIs...
      parent.removeChild(node);
      continue;
    }

    const element: Element = node as Element;
    const tag: string = element.nodeName.toLowerCase();

    if (DROPPED_TAGS[tag]) {
      parent.removeChild(element);
      continue;
    }

    if (tag === 'img' && !isSafeUrl(element.getAttribute('src') || '')) {
      parent.removeChild(element);
      continue;
    }

    sanitizeChildren(element);

    if (!ALLOWED_TAGS[tag]) {
      // Desembrulha: mantém o conteúdo (já sanitizado), descarta a tag (ex.: <font>, <center>).
      while (element.firstChild) {
        parent.insertBefore(element.firstChild, element);
      }
      parent.removeChild(element);
      continue;
    }

    sanitizeAttributes(element, tag);
  }
}

/** Retorna HTML seguro para `dangerouslySetInnerHTML`. Nunca renderize Body bruto. */
export function sanitizeHtml(html: string): string {
  if (!html) {
    return '';
  }
  const doc: Document = createInertDocument();
  const container: HTMLElement = doc.createElement('div');
  container.innerHTML = String(html);
  sanitizeChildren(container);
  return container.innerHTML.replace(/​/g, '');
}

/** Corta o texto no limite, preferindo a fronteira de palavra, e acrescenta reticências. */
export function truncateText(text: string, maxLength: number): string {
  if (!text || text.length <= maxLength) {
    return text || '';
  }
  let cut: string = text.substring(0, maxLength);
  const lastSpace: number = cut.lastIndexOf(' ');
  if (lastSpace > maxLength * 0.6) {
    cut = cut.substring(0, lastSpace);
  }
  return cut.replace(/[\s.,;:!?\-]+$/, '') + '…';
}

/** Texto puro para prévias da listagem (sem HTML, entidades decodificadas, espaços normalizados). */
export function htmlToPlainText(html: string, maxLength?: number): string {
  if (!html) {
    return '';
  }
  // Garante separação entre blocos: "<p>a</p><p>b</p>" -> "a b".
  const spaced: string = String(html).replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr|\/td|\/th)\b[^>]*>/gi, ' $&');
  const doc: Document = createInertDocument();
  const container: HTMLElement = doc.createElement('div');
  container.innerHTML = spaced;

  const removable: NodeListOf<Element> = container.querySelectorAll('script,style,noscript,template');
  for (let i: number = removable.length - 1; i >= 0; i--) {
    const node: Element = removable[i];
    if (node.parentNode) {
      node.parentNode.removeChild(node);
    }
  }

  const text: string = (container.textContent || '')
    .replace(/[​﻿]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  return maxLength && maxLength > 0 ? truncateText(text, maxLength) : text;
}
