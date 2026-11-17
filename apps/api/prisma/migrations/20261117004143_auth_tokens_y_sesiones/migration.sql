-- CreateEnum
CREATE TYPE "TipoToken" AS ENUM ('VERIFICACION_EMAIL', 'RECUPERACION_PASSWORD', 'INVITACION');

-- CreateTable
CREATE TABLE "TokenUsuario" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "tipo" "TipoToken" NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiraEn" TIMESTAMP(3) NOT NULL,
    "usadoEn" TIMESTAMP(3),
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TokenUsuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SesionRefresco" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiraEn" TIMESTAMP(3) NOT NULL,
    "revocadoEn" TIMESTAMP(3),
    "agenteUsuario" TEXT,
    "ip" TEXT,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SesionRefresco_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TokenUsuario_tokenHash_key" ON "TokenUsuario"("tokenHash");

-- CreateIndex
CREATE INDEX "TokenUsuario_usuarioId_tipo_idx" ON "TokenUsuario"("usuarioId", "tipo");

-- CreateIndex
CREATE INDEX "TokenUsuario_expiraEn_idx" ON "TokenUsuario"("expiraEn");

-- CreateIndex
CREATE UNIQUE INDEX "SesionRefresco_tokenHash_key" ON "SesionRefresco"("tokenHash");

-- CreateIndex
CREATE INDEX "SesionRefresco_usuarioId_revocadoEn_idx" ON "SesionRefresco"("usuarioId", "revocadoEn");

-- AddForeignKey
ALTER TABLE "TokenUsuario" ADD CONSTRAINT "TokenUsuario_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SesionRefresco" ADD CONSTRAINT "SesionRefresco_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;
