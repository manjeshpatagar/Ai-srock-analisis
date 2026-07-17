import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { Server, Socket } from 'socket.io';
import { MarketDataSubscribeDto } from '../dto/market-data-subscribe.dto';
import { MarketDataUnsubscribeDto } from '../dto/market-data-unsubscribe.dto';
import { MarketDataService } from '../services/market-data.service';

@WebSocketGateway({
  namespace: 'market-data',
  cors: {
    origin: true,
    credentials: true,
  },
})
export class MarketDataGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  private server!: Server;

  private readonly logger = new Logger(MarketDataGateway.name);

  constructor(private readonly marketDataService: MarketDataService) {}

  afterInit() {
    this.marketDataService.setBroadcaster((event, payload, room) => {
      if (room) {
        this.server.to(room).emit(event, payload);
        return;
      }

      this.server.emit(event, payload);
    });
  }

  handleConnection(client: Socket) {
    this.logger.log(`Socket.IO client connected id=${client.id}`);
    client.emit('market:status', this.marketDataService.getStatus());
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Socket.IO client disconnected id=${client.id}`);
  }

  @SubscribeMessage('market:subscribe')
  async subscribe(@MessageBody() body: unknown, @ConnectedSocket() client: Socket) {
    const dto = this.validatePayload(MarketDataSubscribeDto, body);

    for (const instrumentKey of dto.instrumentKeys) {
      await client.join(this.instrumentRoom(instrumentKey));
    }

    return {
      event: 'market:status',
      data: await this.marketDataService.subscribe(dto),
    };
  }

  @SubscribeMessage('market:unsubscribe')
  async unsubscribe(@MessageBody() body: unknown, @ConnectedSocket() client: Socket) {
    const dto = this.validatePayload(MarketDataUnsubscribeDto, body);

    for (const instrumentKey of dto.instrumentKeys) {
      await client.leave(this.instrumentRoom(instrumentKey));
    }

    return {
      event: 'market:status',
      data: this.marketDataService.unsubscribe(dto),
    };
  }

  @SubscribeMessage('market:status')
  status() {
    return {
      event: 'market:status',
      data: this.marketDataService.getStatus(),
    };
  }

  private validatePayload<T extends object>(type: new () => T, payload: unknown): T {
    const dto = plainToInstance(type, payload);
    const errors = validateSync(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });

    if (errors.length > 0) {
      throw new WsException(errors.map((error) => Object.values(error.constraints ?? {}).join(', ')).join('; '));
    }

    return dto;
  }

  private instrumentRoom(instrumentKey: string) {
    return `instrument:${instrumentKey}`;
  }
}
