import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get()
  getRoot(): { service: string; status: string } {
    return {
      service: 'agro-brain-api',
      status: 'ok'
    };
  }
}
