-- CreateEnum
CREATE TYPE "Rol" AS ENUM ('ADMIN', 'EDITOR', 'ESTUDIANTE', 'ASPIRANTE');

-- CreateEnum
CREATE TYPE "EstadoUsuario" AS ENUM ('INVITADO', 'ACTIVO', 'SUSPENDIDO');

-- CreateEnum
CREATE TYPE "ProveedorAuth" AS ENUM ('LOCAL', 'ENTRA_ID');

-- CreateEnum
CREATE TYPE "EstadoContenido" AS ENUM ('BORRADOR', 'PUBLICADO', 'ARCHIVADO');

-- CreateEnum
CREATE TYPE "Visibilidad" AS ENUM ('PUBLICA', 'INTERNA');

-- CreateEnum
CREATE TYPE "Modalidad" AS ENUM ('PRESENCIAL', 'VIRTUAL', 'HIBRIDA');

-- CreateEnum
CREATE TYPE "TipoMedio" AS ENUM ('IMAGEN', 'VIDEO');

-- CreateEnum
CREATE TYPE "EstadoInscripcion" AS ENUM ('NUEVA', 'EN_REVISION', 'CONTACTADA', 'ADMITIDA', 'DESCARTADA');

-- CreateEnum
CREATE TYPE "TipoTrayectoria" AS ENUM ('RUTA_CERTIFICABLE', 'TRAYECTORIA_OPTATIVA', 'PROFUNDIZACION');

-- CreateTable
CREATE TABLE "Usuario" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT,
    "rol" "Rol" NOT NULL DEFAULT 'ASPIRANTE',
    "estado" "EstadoUsuario" NOT NULL DEFAULT 'INVITADO',
    "nombre" TEXT NOT NULL,
    "apellido" TEXT,
    "telefono" TEXT,
    "proveedorAuth" "ProveedorAuth" NOT NULL DEFAULT 'LOCAL',
    "idExterno" TEXT,
    "emailVerificadoEn" TIMESTAMP(3),
    "ultimoIngresoEn" TIMESTAMP(3),
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,
    "fotoId" TEXT,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Medio" (
    "id" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "publicId" TEXT,
    "tipo" "TipoMedio" NOT NULL,
    "alt" TEXT NOT NULL,
    "credito" TEXT,
    "ancho" INTEGER,
    "alto" INTEGER,
    "duracionSegundos" INTEGER,
    "bytes" INTEGER,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "creadoPorId" TEXT,

    CONSTRAINT "Medio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pagina" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "resumen" TEXT,
    "bloques" JSONB NOT NULL DEFAULT '[]',
    "estado" "EstadoContenido" NOT NULL DEFAULT 'BORRADOR',
    "seoTitulo" TEXT,
    "seoDescripcion" TEXT,
    "publicadoEn" TIMESTAMP(3),
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,
    "actualizadoPorId" TEXT,

    CONSTRAINT "Pagina_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Novedad" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "resumen" TEXT NOT NULL,
    "cuerpo" JSONB NOT NULL DEFAULT '{}',
    "estado" "EstadoContenido" NOT NULL DEFAULT 'BORRADOR',
    "visibilidad" "Visibilidad" NOT NULL DEFAULT 'PUBLICA',
    "publicadoEn" TIMESTAMP(3),
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,
    "portadaId" TEXT,
    "autorId" TEXT,

    CONSTRAINT "Novedad_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Evento" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "resumen" TEXT,
    "descripcion" JSONB NOT NULL DEFAULT '{}',
    "inicioEn" TIMESTAMP(3) NOT NULL,
    "finEn" TIMESTAMP(3),
    "lugar" TEXT,
    "modalidad" "Modalidad" NOT NULL DEFAULT 'PRESENCIAL',
    "cupo" INTEGER,
    "enlaceExterno" TEXT,
    "estado" "EstadoContenido" NOT NULL DEFAULT 'BORRADOR',
    "visibilidad" "Visibilidad" NOT NULL DEFAULT 'PUBLICA',
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,
    "portadaId" TEXT,

    CONSTRAINT "Evento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RegistroEvento" (
    "id" TEXT NOT NULL,
    "eventoId" TEXT NOT NULL,
    "usuarioId" TEXT,
    "nombreInvitado" TEXT,
    "emailInvitado" TEXT,
    "telefonoInvitado" TEXT,
    "asistio" BOOLEAN NOT NULL DEFAULT false,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RegistroEvento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Galeria" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "descripcion" TEXT,
    "orden" INTEGER NOT NULL DEFAULT 0,
    "estado" "EstadoContenido" NOT NULL DEFAULT 'BORRADOR',
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Galeria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ItemGaleria" (
    "id" TEXT NOT NULL,
    "galeriaId" TEXT NOT NULL,
    "medioId" TEXT NOT NULL,
    "titulo" TEXT,
    "descripcion" TEXT,
    "orden" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ItemGaleria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Graduado" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "cargo" TEXT NOT NULL,
    "empresa" TEXT NOT NULL,
    "pais" TEXT,
    "enlacePerfil" TEXT,
    "testimonio" TEXT,
    "destacado" BOOLEAN NOT NULL DEFAULT false,
    "orden" INTEGER NOT NULL DEFAULT 0,
    "estado" "EstadoContenido" NOT NULL DEFAULT 'BORRADOR',
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,
    "fotoId" TEXT,

    CONSTRAINT "Graduado_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Trayectoria" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "tipo" "TipoTrayectoria" NOT NULL DEFAULT 'RUTA_CERTIFICABLE',
    "descripcion" TEXT NOT NULL,
    "certificacion" TEXT,
    "orden" INTEGER NOT NULL DEFAULT 0,
    "estado" "EstadoContenido" NOT NULL DEFAULT 'BORRADOR',
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,
    "iconoId" TEXT,

    CONSTRAINT "Trayectoria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FormularioInscripcion" (
    "id" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "titulo" TEXT NOT NULL,
    "descripcion" TEXT,
    "esquema" JSONB NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT false,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FormularioInscripcion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Inscripcion" (
    "id" TEXT NOT NULL,
    "formularioId" TEXT NOT NULL,
    "aspiranteId" TEXT,
    "convocatoria" TEXT NOT NULL,
    "respuestas" JSONB NOT NULL DEFAULT '{}',
    "estado" "EstadoInscripcion" NOT NULL DEFAULT 'NUEVA',
    "canal" TEXT,
    "autorizaDatos" BOOLEAN NOT NULL DEFAULT false,
    "notasInternas" TEXT,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Inscripcion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RegistroAuditoria" (
    "id" TEXT NOT NULL,
    "actorId" TEXT,
    "accion" TEXT NOT NULL,
    "entidad" TEXT NOT NULL,
    "entidadId" TEXT,
    "cambios" JSONB,
    "ip" TEXT,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RegistroAuditoria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Configuracion" (
    "id" TEXT NOT NULL,
    "clave" TEXT NOT NULL,
    "valor" JSONB NOT NULL,
    "descripcion" TEXT,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Configuracion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_email_key" ON "Usuario"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_idExterno_key" ON "Usuario"("idExterno");

-- CreateIndex
CREATE INDEX "Usuario_rol_estado_idx" ON "Usuario"("rol", "estado");

-- CreateIndex
CREATE UNIQUE INDEX "Medio_publicId_key" ON "Medio"("publicId");

-- CreateIndex
CREATE INDEX "Medio_tipo_creadoEn_idx" ON "Medio"("tipo", "creadoEn");

-- CreateIndex
CREATE UNIQUE INDEX "Pagina_slug_key" ON "Pagina"("slug");

-- CreateIndex
CREATE INDEX "Pagina_estado_idx" ON "Pagina"("estado");

-- CreateIndex
CREATE UNIQUE INDEX "Novedad_slug_key" ON "Novedad"("slug");

-- CreateIndex
CREATE INDEX "Novedad_estado_visibilidad_publicadoEn_idx" ON "Novedad"("estado", "visibilidad", "publicadoEn");

-- CreateIndex
CREATE UNIQUE INDEX "Evento_slug_key" ON "Evento"("slug");

-- CreateIndex
CREATE INDEX "Evento_estado_inicioEn_idx" ON "Evento"("estado", "inicioEn");

-- CreateIndex
CREATE INDEX "RegistroEvento_eventoId_creadoEn_idx" ON "RegistroEvento"("eventoId", "creadoEn");

-- CreateIndex
CREATE UNIQUE INDEX "RegistroEvento_eventoId_usuarioId_key" ON "RegistroEvento"("eventoId", "usuarioId");

-- CreateIndex
CREATE UNIQUE INDEX "RegistroEvento_eventoId_emailInvitado_key" ON "RegistroEvento"("eventoId", "emailInvitado");

-- CreateIndex
CREATE UNIQUE INDEX "Galeria_slug_key" ON "Galeria"("slug");

-- CreateIndex
CREATE INDEX "Galeria_estado_orden_idx" ON "Galeria"("estado", "orden");

-- CreateIndex
CREATE INDEX "ItemGaleria_galeriaId_orden_idx" ON "ItemGaleria"("galeriaId", "orden");

-- CreateIndex
CREATE UNIQUE INDEX "ItemGaleria_galeriaId_medioId_key" ON "ItemGaleria"("galeriaId", "medioId");

-- CreateIndex
CREATE INDEX "Graduado_estado_destacado_orden_idx" ON "Graduado"("estado", "destacado", "orden");

-- CreateIndex
CREATE UNIQUE INDEX "Trayectoria_slug_key" ON "Trayectoria"("slug");

-- CreateIndex
CREATE INDEX "Trayectoria_estado_tipo_orden_idx" ON "Trayectoria"("estado", "tipo", "orden");

-- CreateIndex
CREATE UNIQUE INDEX "FormularioInscripcion_version_key" ON "FormularioInscripcion"("version");

-- CreateIndex
CREATE INDEX "Inscripcion_estado_creadoEn_idx" ON "Inscripcion"("estado", "creadoEn");

-- CreateIndex
CREATE INDEX "Inscripcion_convocatoria_idx" ON "Inscripcion"("convocatoria");

-- CreateIndex
CREATE INDEX "RegistroAuditoria_entidad_entidadId_idx" ON "RegistroAuditoria"("entidad", "entidadId");

-- CreateIndex
CREATE INDEX "RegistroAuditoria_creadoEn_idx" ON "RegistroAuditoria"("creadoEn");

-- CreateIndex
CREATE UNIQUE INDEX "Configuracion_clave_key" ON "Configuracion"("clave");

-- AddForeignKey
ALTER TABLE "Usuario" ADD CONSTRAINT "Usuario_fotoId_fkey" FOREIGN KEY ("fotoId") REFERENCES "Medio"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Medio" ADD CONSTRAINT "Medio_creadoPorId_fkey" FOREIGN KEY ("creadoPorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pagina" ADD CONSTRAINT "Pagina_actualizadoPorId_fkey" FOREIGN KEY ("actualizadoPorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Novedad" ADD CONSTRAINT "Novedad_portadaId_fkey" FOREIGN KEY ("portadaId") REFERENCES "Medio"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Novedad" ADD CONSTRAINT "Novedad_autorId_fkey" FOREIGN KEY ("autorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Evento" ADD CONSTRAINT "Evento_portadaId_fkey" FOREIGN KEY ("portadaId") REFERENCES "Medio"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RegistroEvento" ADD CONSTRAINT "RegistroEvento_eventoId_fkey" FOREIGN KEY ("eventoId") REFERENCES "Evento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RegistroEvento" ADD CONSTRAINT "RegistroEvento_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemGaleria" ADD CONSTRAINT "ItemGaleria_galeriaId_fkey" FOREIGN KEY ("galeriaId") REFERENCES "Galeria"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemGaleria" ADD CONSTRAINT "ItemGaleria_medioId_fkey" FOREIGN KEY ("medioId") REFERENCES "Medio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Graduado" ADD CONSTRAINT "Graduado_fotoId_fkey" FOREIGN KEY ("fotoId") REFERENCES "Medio"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Trayectoria" ADD CONSTRAINT "Trayectoria_iconoId_fkey" FOREIGN KEY ("iconoId") REFERENCES "Medio"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Inscripcion" ADD CONSTRAINT "Inscripcion_formularioId_fkey" FOREIGN KEY ("formularioId") REFERENCES "FormularioInscripcion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Inscripcion" ADD CONSTRAINT "Inscripcion_aspiranteId_fkey" FOREIGN KEY ("aspiranteId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RegistroAuditoria" ADD CONSTRAINT "RegistroAuditoria_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
