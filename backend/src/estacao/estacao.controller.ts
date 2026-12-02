import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { EstacaoService } from './estacao.service';

// Telas de cozinha e bar: sem login na demo (a tela fica no notebook da apresentação).
@Controller('api')
export class EstacaoController {
  constructor(private readonly svc: EstacaoService) {}

  @Get('estacoes/:nome/tickets')
  listar(@Param('nome') nome: string) {
    return this.svc.listar(nome);
  }

  @Post('tickets/:id/confirmar')
  confirmar(@Param('id') id: string) {
    return this.svc.avancar(id, 'confirmar');
  }

  @Post('tickets/:id/saiu')
  saiu(@Param('id') id: string) {
    return this.svc.avancar(id, 'saiu');
  }

  @Post('tickets/:id/cancelar')
  cancelar(@Param('id') id: string) {
    return this.svc.cancelar(id);
  }

  @Post('itens/:id/cancelar')
  cancelarItem(@Param('id') id: string, @Body() corpo: { qtd?: number }) {
    return this.svc.cancelarItem(id, corpo?.qtd ?? 1);
  }
}
