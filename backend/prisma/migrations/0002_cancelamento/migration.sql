-- Cancelamento de pedido pela cozinha/bar (demonstração)
ALTER TYPE "StatusTicket" ADD VALUE 'CANCELADO';
ALTER TABLE "Ticket" ADD COLUMN "canceladoEm" TIMESTAMP(3);
