import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';
import { UPSTOX_DEFAULT_USER_ID } from '../constants/upstox.constants';

export const UpstoxUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): string => {
  const request = ctx.switchToHttp().getRequest<Request>();
  const queryUserId = request.query.userId;

  if (typeof queryUserId === 'string' && queryUserId.trim()) {
    return queryUserId;
  }

  return request.header('x-upstox-user-id') ?? UPSTOX_DEFAULT_USER_ID;
});
