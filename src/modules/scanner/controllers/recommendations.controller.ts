import { Controller, Get } from '@nestjs/common'; import { ApiTags } from '@nestjs/swagger'; import { ScannerService } from '../services/scanner.service';
@ApiTags('Recommendations') @Controller('recommendations') export class RecommendationsController { constructor(private readonly scanner:ScannerService) {} @Get() get(){return this.scanner.run()} }
