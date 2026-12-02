-- CreateEnum
CREATE TYPE "Estacao" AS ENUM ('COZINHA', 'BAR');

-- CreateEnum
CREATE TYPE "StatusTicket" AS ENUM ('NOVO', 'CONFIRMADO', 'SAIU');

-- CreateTable
CREATE TABLE "Perfil" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "precoCents" INTEGER NOT NULL,
    CONSTRAINT "Perfil_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Item" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "descricao" TEXT,
    "categoria" TEXT NOT NULL,
    "ordemCategoria" INTEGER NOT NULL,
    "ordem" INTEGER NOT NULL,
    "precoCents" INTEGER,
    "estacao" "Estacao" NOT NULL,
    "perfisIncluso" TEXT[],
    "maxPorPessoaRodizio" INTEGER,
    CONSTRAINT "Item_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Comanda" (
    "id" TEXT NOT NULL,
    "qrToken" TEXT NOT NULL,
    "mesa" INTEGER NOT NULL,
    "clienteNome" TEXT NOT NULL,
    "telefoneFinal" TEXT NOT NULL,
    "perfilId" TEXT NOT NULL,
    "pessoas" INTEGER NOT NULL DEFAULT 1,
    "taxaServicoPct" INTEGER NOT NULL DEFAULT 10,
    "tentativasErradas" INTEGER NOT NULL DEFAULT 0,
    "bloqueadaAte" TIMESTAMP(3),
    "criadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Comanda_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Sessao" (
    "token" TEXT NOT NULL,
    "comandaId" TEXT NOT NULL,
    "criadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Sessao_pkey" PRIMARY KEY ("token")
);

-- CreateTable
CREATE TABLE "Pedido" (
    "id" TEXT NOT NULL,
    "comandaId" TEXT NOT NULL,
    "numero" INTEGER NOT NULL,
    "temRodizio" BOOLEAN NOT NULL DEFAULT false,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Pedido_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Ticket" (
    "id" TEXT NOT NULL,
    "pedidoId" TEXT NOT NULL,
    "comandaId" TEXT NOT NULL,
    "estacao" "Estacao" NOT NULL,
    "status" "StatusTicket" NOT NULL DEFAULT 'NOVO',
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "confirmadoEm" TIMESTAMP(3),
    "saiuEm" TIMESTAMP(3),
    CONSTRAINT "Ticket_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PedidoItem" (
    "id" TEXT NOT NULL,
    "pedidoId" TEXT NOT NULL,
    "ticketId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "qtd" INTEGER NOT NULL,
    "precoUnitCents" INTEGER NOT NULL,
    "incluso" BOOLEAN NOT NULL DEFAULT false,
    "estacao" "Estacao" NOT NULL,
    CONSTRAINT "PedidoItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Evento" (
    "id" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "comandaId" TEXT,
    "pedidoId" TEXT,
    "ticketId" TEXT,
    "mesa" INTEGER,
    "tela" TEXT,
    "dados" JSONB,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Evento_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Comanda_qrToken_key" ON "Comanda"("qrToken");
CREATE UNIQUE INDEX "Pedido_comandaId_numero_key" ON "Pedido"("comandaId", "numero");
CREATE INDEX "Ticket_estacao_status_idx" ON "Ticket"("estacao", "status");
CREATE INDEX "Evento_tipo_criadoEm_idx" ON "Evento"("tipo", "criadoEm");
CREATE INDEX "Evento_comandaId_idx" ON "Evento"("comandaId");

-- AddForeignKey
ALTER TABLE "Comanda" ADD CONSTRAINT "Comanda_perfilId_fkey" FOREIGN KEY ("perfilId") REFERENCES "Perfil"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Sessao" ADD CONSTRAINT "Sessao_comandaId_fkey" FOREIGN KEY ("comandaId") REFERENCES "Comanda"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Pedido" ADD CONSTRAINT "Pedido_comandaId_fkey" FOREIGN KEY ("comandaId") REFERENCES "Comanda"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Ticket" ADD CONSTRAINT "Ticket_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "Pedido"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Ticket" ADD CONSTRAINT "Ticket_comandaId_fkey" FOREIGN KEY ("comandaId") REFERENCES "Comanda"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PedidoItem" ADD CONSTRAINT "PedidoItem_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "Pedido"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PedidoItem" ADD CONSTRAINT "PedidoItem_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "Ticket"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Evento" ADD CONSTRAINT "Evento_comandaId_fkey" FOREIGN KEY ("comandaId") REFERENCES "Comanda"("id") ON DELETE CASCADE ON UPDATE CASCADE;
