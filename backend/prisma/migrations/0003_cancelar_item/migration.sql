-- Cancelamento parcial de itens de um pedido
ALTER TABLE "PedidoItem" ADD COLUMN "qtdCancelada" INTEGER NOT NULL DEFAULT 0;
