import { Controller, Get, Header, Post, Req } from '@nestjs/common';
import * as QRCode from 'qrcode';
import { DemoService, TELEFONE_DEMO_FINAL, TOKEN_DEMO } from './demo.service';

@Controller()
export class DemoController {
  constructor(private readonly demo: DemoService) {}

  @Get('api/saude')
  saude() {
    return { ok: true };
  }

  @Post('api/demo/reiniciar')
  reiniciar() {
    return this.demo.reiniciar();
  }

  /** Página de apoio da apresentação: QR fake da comanda da mesa 14 + atalhos. */
  @Get('qr')
  @Header('Content-Type', 'text/html; charset=utf-8')
  async qr(@Req() req: { protocol: string; get(h: string): string | undefined; headers: Record<string, string | undefined> }) {
    const proto = req.headers['x-forwarded-proto'] ?? req.protocol;
    const origem = process.env.PUBLIC_URL ?? `${proto}://${req.get('host')}`;
    const url = `${origem}/c/${TOKEN_DEMO}`;
    const png = await QRCode.toDataURL(url, { margin: 1, width: 360 });
    return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>QR da comanda · O Marreco</title>
<body style="font-family:system-ui;max-width:420px;margin:32px auto;padding:0 16px;text-align:center;color:#222">
<h2 style="margin-bottom:4px">Comanda da Mesa 14</h2>
<p style="margin-top:0;color:#666">QR de demonstração · últimos 4 dígitos do telefone: <b>${TELEFONE_DEMO_FINAL}</b></p>
<img src="${png}" width="320" height="320" alt="QR da comanda">
<p><a href="${url}">${url}</a></p>
<hr style="margin:24px 0;border:0;border-top:1px solid #ddd">
<p><a href="/cozinha">Tela da cozinha</a> · <a href="/bar">Tela do bar</a></p>
<p style="color:#888;font-size:13px">Para repetir a apresentação, use “Reiniciar demo” no rodapé da tela da cozinha.</p>
</body>`;
  }
}
