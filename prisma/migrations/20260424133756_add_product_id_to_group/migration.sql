-- AlterTable
ALTER TABLE "Group" ADD COLUMN     "productId" TEXT;

-- CreateIndex
CREATE INDEX "Group_productId_idx" ON "Group"("productId");

-- AddForeignKey
ALTER TABLE "Group" ADD CONSTRAINT "Group_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;
