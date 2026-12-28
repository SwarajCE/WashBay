-- CreateIndex
CREATE INDEX `WashingCenter_status_name_idx`
    ON `WashingCenter`(`status`, `name`);

-- CreateIndex
CREATE INDEX `Service_washingCenterId_status_name_idx`
    ON `Service`(`washingCenterId`, `status`, `name`);
