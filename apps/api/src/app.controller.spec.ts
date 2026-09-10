import { AppController } from './app.controller';

describe('AppController', () => {
  it('returns the API bootstrap status', () => {
    const controller = new AppController();

    expect(controller.getRoot()).toEqual({
      service: 'agro-brain-api',
      status: 'ok'
    });
  });
});
