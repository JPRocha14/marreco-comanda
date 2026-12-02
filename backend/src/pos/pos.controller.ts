import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import type { ItemSolicitado } from '../domain/regras';
import { PosService, type Cadastro, type PedidoPagamento, type PessoaCadastro } from './pos.service';

// API do atendente (maquineta). Na demo não tem login; no produto, cada maquineta teria credencial própria.
@Controller('api/pos')
export class PosController {
  constructor(private readonly svc: PosService) {}

  @Get('perfis') perfis() { return this.svc.perfis(); }
  @Get('comandas') listar() { return this.svc.listar(); }
  @Get('comandas/buscar') buscar(@Query('codigo') codigo: string) { return this.svc.buscar(codigo); }
  @Post('comandas') cadastrar(@Body() b: Cadastro) { return this.svc.cadastrar(b); }
  @Get('comandas/:id') comanda(@Param('id') id: string) { return this.svc.comanda(id); }
  @Patch('comandas/:id') alterar(@Param('id') id: string, @Body() b: { pessoas?: PessoaCadastro[]; taxaPct?: number }) { return this.svc.alterar(id, b ?? {}); }
  @Get('comandas/:id/cardapio') cardapio(@Param('id') id: string) { return this.svc.cardapio(id); }
  @Post('comandas/:id/pedidos') pedido(@Param('id') id: string, @Body() b: { itens: ItemSolicitado[] }) { return this.svc.pedido(id, b?.itens); }
  @Post('comandas/:id/pagamentos') pagar(@Param('id') id: string, @Body() b: PedidoPagamento) { return this.svc.pagar(id, b); }
}
