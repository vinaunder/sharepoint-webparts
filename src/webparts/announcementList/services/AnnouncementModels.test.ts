/// <reference types="mocha" />
import { expect } from 'chai';
import { IAnnouncement, isExpired, mapAnnouncement, mapAnnouncements } from './AnnouncementModels';

const NOW: Date = new Date(Date.UTC(2026, 11, 1, 12, 0, 0));

describe('AnnouncementModels', () => {

  it('mapeia um anúncio com corpo sanitizado e prévia em texto puro', () => {
    const item: IAnnouncement = mapAnnouncement({
      Id: 4,
      Title: 'Manutenção do servidor',
      Body: '<div class="ExternalClass"><p>Sábado <b>das 8h</b> às 12h.</p><script>alert(1)</script></div>',
      Expires: '2026-12-10T00:00:00Z',
      Created: '2026-11-28T09:00:00Z',
      Author: { Id: 1, Title: 'TI' }
    }) as IAnnouncement;

    expect(item.id).to.equal(4);
    expect(item.bodyHtml).to.equal('<div><p>Sábado <b>das 8h</b> às 12h.</p></div>');
    expect(item.preview).to.equal('Sábado das 8h às 12h.');
    expect((item.expires as Date).getTime()).to.equal(Date.UTC(2026, 11, 10));
    expect(item.author).to.deep.equal({ id: 1, title: 'TI' });
  });

  it('tolera campos ausentes e datas inválidas', () => {
    const item: IAnnouncement = mapAnnouncement({ Id: 1, Expires: 'invalida' }) as IAnnouncement;
    expect(item.title).to.equal('');
    expect(item.bodyHtml).to.equal('');
    expect(item.preview).to.equal('');
    expect(item.expires).to.equal(undefined);
  });

  it('isExpired considera ausência de data como não expirado', () => {
    expect(isExpired(undefined, NOW)).to.equal(false);
    expect(isExpired(new Date(Date.UTC(2026, 10, 30)), NOW)).to.equal(true);
    expect(isExpired(new Date(Date.UTC(2026, 11, 2)), NOW)).to.equal(false);
  });

  it('mapAnnouncements oculta expirados apenas quando solicitado', () => {
    const raw: any[] = [
      { Id: 1, Title: 'Vigente', Expires: '2026-12-31T00:00:00Z' },
      { Id: 2, Title: 'Expirado', Expires: '2026-11-01T00:00:00Z' },
      { Id: 3, Title: 'Sem expiração' }
    ];
    expect(mapAnnouncements(raw, true, NOW).map((a: IAnnouncement) => a.id)).to.deep.equal([1, 3]);
    expect(mapAnnouncements(raw, false, NOW).length).to.equal(3);
  });

  it('aceita listas vazias/nulas', () => {
    expect(mapAnnouncements([], true, NOW)).to.deep.equal([]);
    expect(mapAnnouncements(null as any, true, NOW)).to.deep.equal([]);
  });
});
