import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { MarketDataSubscribeDto } from '../dto/market-data-subscribe.dto';
import { MarketDataUnsubscribeDto } from '../dto/market-data-unsubscribe.dto';
import { MarketDataService } from '../services/market-data.service';

@ApiTags('Market Data')
@Controller('market-data')
export class MarketDataController {
  constructor(private readonly marketDataService: MarketDataService) {}

  @Post('subscribe')
  @ApiOperation({ summary: 'Subscribe the Upstox market data feed for instrument keys.' })
  @ApiOkResponse({ description: 'Subscription state.' })
  subscribe(@Body() dto: MarketDataSubscribeDto) {
    return this.marketDataService.subscribe(dto);
  }

  @Post('unsubscribe')
  @ApiOperation({ summary: 'Unsubscribe instrument keys from the Upstox market data feed.' })
  @ApiOkResponse({ description: 'Subscription state.' })
  unsubscribe(@Body() dto: MarketDataUnsubscribeDto) {
    return this.marketDataService.unsubscribe(dto);
  }

  @Post('connect')
  @ApiOperation({ summary: 'Open the upstream Upstox market data WebSocket connection.' })
  @ApiQuery({ name: 'userId', required: false, example: 'default' })
  connect(@Query('userId') userId = 'default') {
    return this.marketDataService.connect(userId);
  }

  @Post('disconnect')
  @ApiOperation({ summary: 'Close the upstream Upstox market data WebSocket connection.' })
  @ApiQuery({ name: 'userId', required: false, example: 'default' })
  disconnect(@Query('userId') userId = 'default') {
    return this.marketDataService.disconnect(userId);
  }

  @Get('status')
  @ApiOperation({ summary: 'Get Upstox market data WebSocket status.' })
  @ApiQuery({ name: 'userId', required: false, example: 'default' })
  status(@Query('userId') userId?: string) {
    return this.marketDataService.getStatus(userId);
  }
}
