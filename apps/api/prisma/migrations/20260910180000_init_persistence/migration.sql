-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "producers" (
    "id" UUID NOT NULL,
    "document" VARCHAR(14) NOT NULL,
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "producers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
-- Area columns use NUMERIC without precision/scale (Data Persistence Gate).
CREATE TABLE "farms" (
    "id" UUID NOT NULL,
    "producer_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "total_area" NUMERIC NOT NULL,
    "agricultural_area" NUMERIC NOT NULL,
    "vegetation_area" NUMERIC NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "farms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "harvests" (
    "id" UUID NOT NULL,
    "farm_id" UUID NOT NULL,
    "label" TEXT NOT NULL,
    "label_key" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "harvests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "crops" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "normalized_name" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "crops_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "harvest_crops" (
    "harvest_id" UUID NOT NULL,
    "crop_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "harvest_crops_pk" PRIMARY KEY ("harvest_id","crop_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "producers_document_unique" ON "producers"("document");

-- CreateIndex
CREATE INDEX "farms_producer_id_idx" ON "farms"("producer_id");

-- CreateIndex
CREATE UNIQUE INDEX "harvests_farm_label_key_unique" ON "harvests"("farm_id", "label_key");

-- CreateIndex
CREATE UNIQUE INDEX "crops_normalized_name_unique" ON "crops"("normalized_name");

-- CreateIndex
CREATE INDEX "harvest_crops_crop_id_idx" ON "harvest_crops"("crop_id");

-- AddForeignKey
ALTER TABLE "farms" ADD CONSTRAINT "farms_producer_id_fkey" FOREIGN KEY ("producer_id") REFERENCES "producers"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "harvests" ADD CONSTRAINT "harvests_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "harvest_crops" ADD CONSTRAINT "harvest_crops_harvest_id_fkey" FOREIGN KEY ("harvest_id") REFERENCES "harvests"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "harvest_crops" ADD CONSTRAINT "harvest_crops_crop_id_fkey" FOREIGN KEY ("crop_id") REFERENCES "crops"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- Custom CHECK constraints (Prisma Schema Language cannot express these).
-- Source of truth: docs/planning/data-persistence-gate.md

ALTER TABLE "producers"
  ADD CONSTRAINT "producers_document_digits_check"
    CHECK (document ~ '^[0-9]+$' AND char_length(document) IN (11, 14)),
  ADD CONSTRAINT "producers_name_not_blank_check"
    CHECK (btrim(name) <> '');

ALTER TABLE "farms"
  ADD CONSTRAINT "farms_name_not_blank_check"
    CHECK (btrim(name) <> ''),
  ADD CONSTRAINT "farms_city_not_blank_check"
    CHECK (btrim(city) <> ''),
  ADD CONSTRAINT "farms_state_not_blank_check"
    CHECK (btrim(state) <> ''),
  ADD CONSTRAINT "farms_areas_finite_check"
    CHECK (
      total_area::text NOT IN ('NaN', 'Infinity', '-Infinity')
      AND agricultural_area::text NOT IN ('NaN', 'Infinity', '-Infinity')
      AND vegetation_area::text NOT IN ('NaN', 'Infinity', '-Infinity')
    ),
  ADD CONSTRAINT "farms_areas_non_negative_check"
    CHECK (total_area >= 0 AND agricultural_area >= 0 AND vegetation_area >= 0),
  ADD CONSTRAINT "farms_area_allocation_check"
    CHECK (agricultural_area + vegetation_area <= total_area);

ALTER TABLE "harvests"
  ADD CONSTRAINT "harvests_label_not_blank_check"
    CHECK (btrim(label) <> ''),
  ADD CONSTRAINT "harvests_label_key_not_blank_check"
    CHECK (btrim(label_key) <> '');

ALTER TABLE "crops"
  ADD CONSTRAINT "crops_name_not_blank_check"
    CHECK (btrim(name) <> ''),
  ADD CONSTRAINT "crops_normalized_name_not_blank_check"
    CHECK (btrim(normalized_name) <> '');
