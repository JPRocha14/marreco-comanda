-- Cadastro de comanda pelo atendente (número do cartão) e pagamentos
CREATE TYPE "FormaPagamento" AS ENUM ('CREDITO', 'DEBITO', 'PIX', 'DINHEIRO');

ALTER TABLE "Comanda" ADD COLUMN "numero" INTEGER;
ALTER TABLE "Comanda" ADD COLUMN "encerradaEm" TIMESTAMP(3);

-- um cartão (número) só pode ter uma comanda ativa por vez
CREATE UNIQUE INDEX "Comanda_numero_ativa_key" ON "Comanda"("numero") WHERE "encerradaEm" IS NULL AND "numero" IS NOT NULL;

CREATE TABLE "Pagamento" (
    "id" TEXT NOT NULL,
    "comandaId" TEXT NOT NULL,
    "forma" "FormaPagamento" NOT NULL,
    "valorCents" INTEGER NOT NULL,
    "descricao" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Pagamento_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Pagamento" ADD CONSTRAINT "Pagamento_comandaId_fkey" FOREIGN KEY ("comandaId") REFERENCES "Comanda"("id") ON DELETE CASCADE ON UPDATE CASCADE;
