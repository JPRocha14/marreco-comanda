import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import menu from './menu.json';

export const TOKEN_DEMO = 'demo-mesa-14';
export const TELEFONE_DEMO_FINAL = '4444';

@Injectable()
export class DemoService implements OnModuleInit {
  private readonly log = new Logger('Demo');
  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    await this.semear();
  }

  /** Cardápio (lido do site em 02/12/2026), perfis do rodízio e a comanda fake da demo. */
  async semear() {
    for (const p of menu.perfis) {
      await this.prisma.perfil.upsert({ where: { id: p.id }, create: p, update: { nome: p.nome, precoCents: p.precoCents } });
    }
    let ordem = 0;
    for (const i of menu.itens) {
      const dados = {
        nome: i.nome,
        descricao: i.descricao,
        categoria: i.categoria,
        ordemCategoria: i.ordemCategoria,
        ordem: ordem++,
        precoCents: i.precoCents,
        estacao: i.estacao as 'COZINHA' | 'BAR',
        perfisIncluso: i.perfisIncluso,
        maxPorPessoaRodizio: i.maxPorPessoaRodizio,
      };
      await this.prisma.item.upsert({ where: { id: i.id }, create: { id: i.id, ...dados }, update: dados });
    }
    await this.prisma.comanda.upsert({
      where: { qrToken: TOKEN_DEMO },
      create: {
        qrToken: TOKEN_DEMO,
        mesa: 14,
        clienteNome: 'João Pedro',
        telefoneFinal: TELEFONE_DEMO_FINAL,
        perfilId: 'mini-entradinhas',
        pessoas: 1,
        numero: 173,
      },
      update: { numero: 173 },
    });
    const demo = await this.prisma.comanda.findUniqueOrThrow({ where: { qrToken: TOKEN_DEMO } });
    if ((await this.prisma.comandaPessoa.count({ where: { comandaId: demo.id } })) === 0) {
      await this.prisma.comandaPessoa.create({ data: { comandaId: demo.id, ordem: 1, perfilId: 'mini-entradinhas' } });
    }
    this.log.log(`Cardápio com ${menu.itens.length} itens e comanda demo prontos`);
  }

  /** Volta a comanda ao começo para repetir a apresentação. O log de eventos é mantido. */
  async reiniciar() {
    const comanda = await this.prisma.comanda.findUniqueOrThrow({ where: { qrToken: TOKEN_DEMO } });
    await this.prisma.$transaction([
      this.prisma.pedido.deleteMany({ where: { comandaId: comanda.id } }),
      this.prisma.sessao.deleteMany({ where: { comandaId: comanda.id } }),
      this.prisma.pagamento.deleteMany({ where: { comandaId: comanda.id } }),
      this.prisma.comanda.update({ where: { id: comanda.id }, data: { tentativasErradas: 0, bloqueadaAte: null } }),
    ]);
    return { ok: true };
  }
}
