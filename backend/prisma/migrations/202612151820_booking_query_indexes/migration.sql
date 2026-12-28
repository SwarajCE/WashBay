-- CreateIndex
CREATE INDEX `Booking_customerId_status_bookingDate_idx`
    ON `Booking`(`customerId`, `status`, `bookingDate`);
