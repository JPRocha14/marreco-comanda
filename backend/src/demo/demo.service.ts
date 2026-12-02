import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import menu from './menu.json';

export const TOKEN_DEMO = 'demo-mesa-14';
export const TELEFONE_DEMO_FINAL = '4444';

/** Comandas de exemplo para a demonstração do painel do atendente (dados fictícios). */
const EXEMPLOS = [
  { numero: 4, nome: 'Mariana Costa', mesa: 3, telefone: '71900000004', perfis: ['mini-entradinhas', 'mini-infantil'] },
  { numero: 7, nome: 'Rafael Souza', mesa: 9, telefone: '71900000007', perfis: ['mini-fritas'] },
];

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
    for (const e of EXEMPLOS) {
      if ((await this.prisma.comanda.count({ where: { numero: e.numero } })) === 0) await this.criarExemplo(e);
    }
    this.log.log(`Cardápio com ${menu.itens.length} itens e comanda demo prontos`);
  }

  private async criarExemplo(e: (typeof EXEMPLOS)[number]) {
    await this.prisma.comanda.create({
      data: {
        numero: e.numero, qrToken: `c-${e.numero}`, mesa: e.mesa, clienteNome: e.nome, telefone: e.telefone, telefoneFinal: e.telefone.slice(-4),
        perfilId: e.perfis[0], pessoas: e.perfis.length,
        pessoasLista: { create: e.perfis.map((perfilId, i) => ({ ordem: i + 1, perfilId })) },
      },
    });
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
    // painel do atendente: volta ao cenário de exemplo (2 comandas ativas)
    await this.prisma.comanda.deleteMany({ where: { numero: { in: EXEMPLOS.map((x) => x.numero) } } });
    for (const e of EXEMPLOS) await this.criarExemplo(e);
    return { ok: true };
  }
}
