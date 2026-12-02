import { Module } from '@nestjs/common';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'node:path';
import { ComandaController } from './comanda/comanda.controller';
import { ComandaService } from './comanda/comanda.service';
import { SessaoGuard } from './common/sessao.guard';
import { DemoController } from './demo/demo.controller';
import { DemoService } from './demo/demo.service';
import { EstacaoController } from './estacao/estacao.controller';
import { EstacaoService } from './estacao/estacao.service';
import { EventosModule } from './eventos/eventos.module';
import { PosController } from './pos/pos.controller';
import { PosService } from './pos/pos.service';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    PrismaModule,
    EventosModule,
    // O mesmo serviço entrega as telas (build do Expo web) e a API: um único endereço para o QR.
    ServeStaticModule.forRoot({
      rootPath: process.env.WEB_DIST ?? join(__dirname, '..', '..', 'web', 'dist'),
      exclude: ['/api{/*path}', '/qr'],
    }),
  ],
  controllers: [ComandaController, EstacaoController, DemoController, PosController],
  providers: [ComandaService, EstacaoService, DemoService, PosService, SessaoGuard],
})
export class AppModule {}
