-- CreateTable
CREATE TABLE "CategoryWatch" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CategoryWatch_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CategoryWatch_category_idx" ON "CategoryWatch"("category");

-- CreateIndex
CREATE UNIQUE INDEX "CategoryWatch_userId_category_key" ON "CategoryWatch"("userId", "category");

-- AddForeignKey
ALTER TABLE "CategoryWatch" ADD CONSTRAINT "CategoryWatch_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
