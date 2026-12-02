import { HttpException } from '@nestjs/common';

export function erro(status: number, codigo: string, mensagem: string): HttpException {
  return new HttpException({ codigo, mensagem }, status);
}
