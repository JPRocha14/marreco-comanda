import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export type TipoEvento =
  | 'qr_escaneado'
  | 'validacao_ok'
  | 'validacao_erro'
  | 'comanda_bloqueada'
  | 'leva_enviada'
  | 'item_fora_enviado'
  | 'pedido_recusado'
  | 'pedido_confirmado'
  | 'pedido_saiu'
  | 'pedido_cancelado'
  | 'pedido_item_cancelado'
  | 'conta_consultada'
  | 'comanda_cadastrada'
  | 'pessoas_alteradas'
  | 'pagamento_registrado';

export interface NovoEvento {
  tipo: TipoEvento;
  comandaId?: string | null;
  mesa?: number | null;
  pedidoId?: string;
  ticketId?: string;
  tela: 'cliente' | 'cozinha' | 'bar' | 'atendente';
  dados?: Prisma.InputJsonValue;
}

/**
 * Registro de eventos: cada ação vira uma linha com horário, mesa e comanda.
 * É a base do plano de dados/análise (documento "Plano de dados e análise").
 * No MVP só gravamos; não há painel nem dado pessoal aqui.
 */
@Injectable()
export class EventosService {
  constructor(private readonly prisma: PrismaService) {}

  async registrar(e: NovoEvento, tx: Prisma.TransactionClient | PrismaService = this.prisma) {
    await tx.evento.create({
      data: {
        tipo: e.tipo,
        comandaId: e.comandaId ?? null,
        mesa: e.mesa ?? null,
        pedidoId: e.pedidoId,
        ticketId: e.ticketId,
        tela: e.tela,
        dados: e.dados,
      },
    });
  }
}
