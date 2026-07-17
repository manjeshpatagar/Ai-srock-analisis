import { Test } from '@nestjs/testing';
import { UpstoxController } from './upstox.controller';
import { UpstoxService } from '../services/upstox.service';

describe('UpstoxController', () => {
  const upstoxService = {
    login: jest.fn(),
    exchangeCode: jest.fn(),
    refreshToken: jest.fn(),
    getProfile: jest.fn(),
    logout: jest.fn(),
  };

  let controller: UpstoxController;

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      controllers: [UpstoxController],
      providers: [{ provide: UpstoxService, useValue: upstoxService }],
    }).compile();

    controller = moduleRef.get(UpstoxController);
  });

  it('returns redirect metadata for login', () => {
    upstoxService.login.mockReturnValueOnce('https://api.upstox.com/v2/login/authorization/dialog');

    expect(controller.login({ state: 'user_123' })).toEqual({
      url: 'https://api.upstox.com/v2/login/authorization/dialog',
      statusCode: 302,
    });
  });

  it('passes callback code and state to service', async () => {
    upstoxService.exchangeCode.mockResolvedValueOnce({ success: true });

    await expect(controller.callback({ code: 'code', state: 'user_123' })).resolves.toEqual({ success: true });
    expect(upstoxService.exchangeCode).toHaveBeenCalledWith('code', 'user_123');
  });
});
