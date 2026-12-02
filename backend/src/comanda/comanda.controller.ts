import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { SessaoGuard } from '../common/sessao.guard';
import type { ItemSolicitado } from '../domain/regras';
import { ComandaService } from './comanda.service';

@Controller('api')
export class ComandaController {
  constructor(private readonly svc: ComandaService) {}

  @Get('qr/:token')
  abrirQr(@Param('token') token: string) {
    return this.svc.abrirQr(token);
  }

  @Post('validar')
  validar(@Body() body: { qrToken: string; digitos: string }) {
    return this.svc.validar(String(body?.qrToken ?? ''), String(body?.digitos ?? ''));
  }

  @UseGuards(SessaoGuard)
  @Get('cardapio')
  cardapio(@Req() req: { comandaId: string }) {
    return this.svc.cardapio(req.comandaId);
  }

  @UseGuards(SessaoGuard)
  @Get('comanda')
  estado(@Req() req: { comandaId: string }) {
    return this.svc.estado(req.comandaId);
  }

  @UseGuards(SessaoGuard)
  @Get('conta')
  conta(@Req() req: { comandaId: string }) {
    return this.svc.conta(req.comandaId, true);
  }

  @UseGuards(SessaoGuard)
  @Post('pedidos')
  criar(@Req() req: { comandaId: string }, @Body() body: { itens: ItemSolicitado[] }) {
    return this.svc.criarPedido(req.comandaId, body?.itens);
  }
}
