import { Controller, Get, HttpCode, Post, Query, Redirect, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { UpstoxUser } from '../decorators/upstox-user.decorator';
import { UpstoxCallbackQueryDto } from '../dto/upstox-callback-query.dto';
import { UpstoxLoginQueryDto } from '../dto/upstox-login-query.dto';
import { UpstoxUserQueryDto } from '../dto/upstox-user-query.dto';
import { UpstoxConnectionEntity } from '../entities/upstox-connection.entity';
import { UpstoxUserGuard } from '../guards/upstox-user.guard';
import { UpstoxService } from '../services/upstox.service';

@ApiTags('Upstox')
@Controller('upstox')
export class UpstoxController {
  constructor(private readonly upstoxService: UpstoxService) {}

  @Get('login')
  @Redirect()
  @ApiOperation({ summary: 'Redirect user to the Upstox OAuth login page.' })
  @ApiFoundResponse({ description: 'Redirects to Upstox OAuth authorization dialog.' })
  @ApiQuery({ name: 'state', required: false, description: 'Opaque callback state, commonly your user id.' })
  login(@Query() query: UpstoxLoginQueryDto) {
    return { url: this.upstoxService.login(query.state), statusCode: 302 };
  }

  @Get('callback')
  @ApiOperation({ summary: 'Exchange Upstox OAuth authorization code for an access token.' })
  @ApiOkResponse({ description: 'Upstox account connected successfully.', type: UpstoxConnectionEntity })
  @ApiUnauthorizedResponse({ description: 'Invalid authorization code or credentials.' })
  @ApiTooManyRequestsResponse({ description: 'Upstox rate limit exceeded.' })
  callback(@Query() query: UpstoxCallbackQueryDto) {
    return this.upstoxService.exchangeCode(query.code, query.state);
  }

  @Post('refresh-token')
  @HttpCode(200)
  @UseGuards(UpstoxUserGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Refresh an existing Upstox token when a refresh token is available.' })
  @ApiOkResponse({ description: 'Token refreshed.', type: UpstoxConnectionEntity })
  refreshToken(@UpstoxUser() userId: string) {
    return this.upstoxService.refreshToken(userId);
  }

  @Get('profile')
  @UseGuards(UpstoxUserGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Fetch Upstox profile for the connected account.' })
  @ApiOkResponse({ description: 'Profile returned by Upstox.' })
  @ApiUnauthorizedResponse({ description: 'Upstox account is not connected or token is invalid.' })
  getProfile(@Query() _query: UpstoxUserQueryDto, @UpstoxUser() userId: string) {
    return this.upstoxService.getProfile(userId);
  }

  @Post('logout')
  @HttpCode(200)
  @UseGuards(UpstoxUserGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Revoke the local Upstox connection.' })
  @ApiOkResponse({ description: 'Local Upstox token revoked.' })
  logout(@UpstoxUser() userId: string) {
    return this.upstoxService.logout(userId);
  }
}
