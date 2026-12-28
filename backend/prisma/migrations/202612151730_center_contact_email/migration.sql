-- AlterTable
ALTER TABLE `WashingCenter`
    ADD COLUMN `email` VARCHAR(191) NOT NULL DEFAULT 'contact@example.invalid';

-- Remove the migration-only default so application code always supplies a center email.
ALTER TABLE `WashingCenter`
    ALTER COLUMN `email` DROP DEFAULT;
