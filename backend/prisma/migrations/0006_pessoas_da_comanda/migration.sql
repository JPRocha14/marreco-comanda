-- Rodízio por pessoa (ou nenhum) dentro da mesma comanda
ALTER TABLE "Comanda" ALTER COLUMN "perfilId" DROP NOT NULL;

CREATE TABLE "ComandaPessoa" (
    "id" TEXT NOT NULL,
    "comandaId" TEXT NOT NULL,
    "ordem" INTEGER NOT NULL,
    "perfilId" TEXT,
    CONSTRAINT "ComandaPessoa_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "ComandaPessoa" ADD CONSTRAINT "ComandaPessoa_comandaId_fkey" FOREIGN KEY ("comandaId") REFERENCES "Comanda"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ComandaPessoa" ADD CONSTRAINT "ComandaPessoa_perfilId_fkey" FOREIGN KEY ("perfilId") REFERENCES "Perfil"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- comandas que já existiam: cada pessoa recebe o rodízio da comanda
INSERT INTO "ComandaPessoa" ("id", "comandaId", "ordem", "perfilId")
SELECT gen_random_uuid()::text, c."id", g.n, c."perfilId"
FROM "Comanda" c, LATERAL generate_series(1, c."pessoas") AS g(n);
