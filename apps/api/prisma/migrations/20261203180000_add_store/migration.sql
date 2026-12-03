-- A loja do jogo: o que foi comprado com milhas. So cria tabela, nao mexe em nada que existe.
CREATE TABLE "store_purchases" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "item" TEXT NOT NULL,
    "cost" INTEGER NOT NULL,
    "usedOn" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "store_purchases_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "store_purchases_userId_idx" ON "store_purchases"("userId");

ALTER TABLE "store_purchases" ADD CONSTRAINT "store_purchases_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
