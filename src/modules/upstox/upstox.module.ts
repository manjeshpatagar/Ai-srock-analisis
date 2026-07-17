import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { UpstoxController } from './controllers/upstox.controller';
import { UpstoxUserGuard } from './guards/upstox-user.guard';
import { UpstoxService } from './services/upstox.service';
import { UpstoxTokenRepository } from './services/upstox-token.repository';

@Module({
  imports: [HttpModule],
  controllers: [UpstoxController],
  providers: [UpstoxService, UpstoxTokenRepository, UpstoxUserGuard],
  exports: [UpstoxService, UpstoxTokenRepository],
})
export class UpstoxModule {}
