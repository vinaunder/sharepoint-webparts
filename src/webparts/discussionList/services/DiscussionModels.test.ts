/// <reference types="mocha" />
import { expect } from 'chai';
import { IDiscussionTopic, mapReplies, mapTopic, mapTopics } from './DiscussionModels';

describe('DiscussionModels', () => {

  it('mapeia um tópico completo', () => {
    const topic: IDiscussionTopic | undefined = mapTopic({
      Id: 3,
      Title: '  Férias coletivas  ',
      Created: '2026-11-01T10:00:00Z',
      Modified: '2026-11-02T10:00:00Z',
      DiscussionLastUpdated: '2026-11-05T08:30:00Z',
      ItemChildCount: '3',
      FileRef: '/sites/rh/Lists/Discussao/Ferias coletivas',
      Author: { Id: 9, Title: 'Ana Souza' }
    });
    const t: IDiscussionTopic = topic as IDiscussionTopic;
    expect(t.id).to.equal(3);
    expect(t.title).to.equal('Férias coletivas');
    expect(t.author).to.deep.equal({ id: 9, title: 'Ana Souza' });
    expect(t.replyCount).to.equal(3);
    expect((t.lastActivity as Date).getTime()).to.equal(Date.UTC(2026, 10, 5, 8, 30, 0));
    expect(t.fileRef).to.equal('/sites/rh/Lists/Discussao/Ferias coletivas');
  });

  it('tolera campos ausentes e datas inválidas', () => {
    const t: IDiscussionTopic = mapTopic({ Id: 1, Created: 'xx' }) as IDiscussionTopic;
    expect(t.title).to.equal('');
    expect(t.author).to.equal(undefined);
    expect(t.created).to.equal(undefined);
    expect(t.lastActivity).to.equal(undefined);
    expect(t.replyCount).to.equal(undefined);
    expect(t.fileRef).to.equal('');
  });

  it('usa Modified quando DiscussionLastUpdated não existe', () => {
    const t: IDiscussionTopic = mapTopic({ Id: 1, Modified: '2026-01-01T00:00:00Z' }) as IDiscussionTopic;
    expect((t.lastActivity as Date).getTime()).to.equal(Date.UTC(2026, 0, 1));
  });

  it('descarta itens sem Id válido e aceita listas vazias/nulas', () => {
    expect(mapTopics([{ Title: 'sem id' }, null, { Id: 2 }]).length).to.equal(1);
    expect(mapTopics([])).to.deep.equal([]);
    expect(mapTopics(null as any)).to.deep.equal([]);
  });

  it('mapeia respostas com o corpo sanitizado', () => {
    const replies = mapReplies([
      { Id: 10, Body: '<p onclick="x()">Concordo</p><script>alert(1)</script>', ParentItemID: 3, Author: { Title: 'Bruno' } },
      { Id: 0, Body: 'inválida' }
    ]);
    expect(replies.length).to.equal(1);
    expect(replies[0].bodyHtml).to.equal('<p>Concordo</p>');
    expect(replies[0].parentItemId).to.equal(3);
    expect(replies[0].author).to.deep.equal({ title: 'Bruno' });
  });
});
