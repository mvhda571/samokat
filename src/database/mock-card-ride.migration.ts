import type { MigrationInterface, QueryRunner } from 'typeorm';

export class MockCardRideMigration1796400000005
  implements MigrationInterface
{
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "rides" ADD COLUMN "mockCardLastFour" text`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "rides" DROP COLUMN "mockCardLastFour"`,
    );
  }
}
