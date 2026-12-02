import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { erro } from './erro';

/** Exige o cabeçalho x-sessao, emitido após a validação dos 4 dígitos. */
@Injectable()
export class SessaoGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const token = req.headers['x-sessao'];
    if (typeof token !== 'string' || token.length < 10) throw erro(401, 'SEM_SESSAO', 'Escaneie o QR da comanda novamente.');
    const sessao = await this.prisma.sessao.findUnique({ where: { token } });
    if (!sessao) throw erro(401, 'SESSAO_INVALIDA', 'Sessão expirada. Escaneie o QR da comanda novamente.');
    req.comandaId = sessao.comandaId;
    return true;
  }
}
