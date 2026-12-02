// Postgres local descartável para desenvolvimento e testes (sem Docker).
import EmbeddedPostgres from 'embedded-postgres';
const pg = new EmbeddedPostgres({ databaseDir: '/tmp/marreco-pgdata', user: 'postgres', password: 'pw', port: 54330, persistent: false });
await pg.initialise();
await pg.start();
await pg.createDatabase('marreco');
console.log('postgres pronto em 54330');
process.on('SIGTERM', async () => { await pg.stop(); process.exit(0); });
setInterval(() => {}, 1 << 30);
