import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Request } from 'express';

@Injectable()
export class UpstoxUserGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const queryUserId = request.query.userId;
    const userId = typeof queryUserId === 'string' ? queryUserId : request.header('x-upstox-user-id');

    return !userId || /^[a-zA-Z0-9:_-]{1,128}$/.test(userId);
  }
}
