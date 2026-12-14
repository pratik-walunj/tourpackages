-- CreateEnum
CREATE TYPE "BookingKind" AS ENUM ('PACKAGE', 'HOTEL', 'VEHICLE');

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "details" JSONB,
ADD COLUMN     "hotelId" TEXT,
ADD COLUMN     "isDemo" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "kind" "BookingKind" NOT NULL DEFAULT 'PACKAGE',
ADD COLUMN     "title" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "vehicleId" TEXT,
ALTER COLUMN "packageId" DROP NOT NULL,
ALTER COLUMN "hotelCategory" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Hotel" ADD COLUMN     "amenities" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "bookable" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "checkIn" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "checkOut" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "destinationId" TEXT,
ADD COLUMN     "image" TEXT,
ADD COLUMN     "policies" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "slug" TEXT,
ADD COLUMN     "summary" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "Vehicle" ADD COLUMN     "bags" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "bookable" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "driverDayInr" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "features" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "image" TEXT,
ADD COLUMN     "isDemo" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "localDayInr" INTEGER,
ADD COLUMN     "minKmPerDay" INTEGER NOT NULL DEFAULT 250,
ADD COLUMN     "perKmInr" INTEGER,
ADD COLUMN     "slug" TEXT,
ADD COLUMN     "summary" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "transferInr" INTEGER;

-- CreateTable
CREATE TABLE "HotelRoom" (
    "id" TEXT NOT NULL,
    "hotelId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "guests" INTEGER NOT NULL DEFAULT 2,
    "maxExtra" INTEGER NOT NULL DEFAULT 0,
    "meals" TEXT NOT NULL DEFAULT 'Breakfast',
    "nightInr" INTEGER NOT NULL,
    "extraBedInr" INTEGER NOT NULL DEFAULT 0,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "HotelRoom_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "HotelRoom_hotelId_idx" ON "HotelRoom"("hotelId");

-- CreateIndex
CREATE UNIQUE INDEX "Hotel_slug_key" ON "Hotel"("slug");

-- CreateIndex
CREATE INDEX "Hotel_bookable_status_idx" ON "Hotel"("bookable", "status");

-- CreateIndex
CREATE INDEX "Hotel_destinationId_idx" ON "Hotel"("destinationId");

-- CreateIndex
CREATE UNIQUE INDEX "Vehicle_slug_key" ON "Vehicle"("slug");

-- CreateIndex
CREATE INDEX "Vehicle_bookable_status_idx" ON "Vehicle"("bookable", "status");

-- AddForeignKey
ALTER TABLE "Hotel" ADD CONSTRAINT "Hotel_destinationId_fkey" FOREIGN KEY ("destinationId") REFERENCES "Destination"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HotelRoom" ADD CONSTRAINT "HotelRoom_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_hotelId_fkey" FOREIGN KEY ("hotelId") REFERENCES "Hotel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- A booking always points to the one thing it is for.
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_kind_check" CHECK (
  ("kind" = 'PACKAGE' AND "packageId" IS NOT NULL AND "hotelId" IS NULL AND "vehicleId" IS NULL) OR
  ("kind" = 'HOTEL' AND "hotelId" IS NOT NULL AND "packageId" IS NULL AND "vehicleId" IS NULL) OR
  ("kind" = 'VEHICLE' AND "vehicleId" IS NOT NULL AND "packageId" IS NULL AND "hotelId" IS NULL)
);
