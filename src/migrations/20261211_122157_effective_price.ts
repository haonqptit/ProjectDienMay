import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products" ADD COLUMN "effective_price" numeric;
  ALTER TABLE "_products_v" ADD COLUMN "version_effective_price" numeric;
  CREATE INDEX "products_effective_price_idx" ON "products" USING btree ("effective_price");
  CREATE INDEX "_products_v_version_version_effective_price_idx" ON "_products_v" USING btree ("version_effective_price");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "products_effective_price_idx";
  DROP INDEX "_products_v_version_version_effective_price_idx";
  ALTER TABLE "products" DROP COLUMN "effective_price";
  ALTER TABLE "_products_v" DROP COLUMN "version_effective_price";`)
}
