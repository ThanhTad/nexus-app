/*
  Warnings:

  - You are about to drop the column `memberOneId` on the `Conversation` table. All the data in the column will be lost.
  - You are about to drop the column `memberTwoId` on the `Conversation` table. All the data in the column will be lost.
  - You are about to drop the column `memberId` on the `DirectMessage` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[profileOneId,profileTwoId]` on the table `Conversation` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `profileOneId` to the `Conversation` table without a default value. This is not possible if the table is not empty.
  - Added the required column `profileTwoId` to the `Conversation` table without a default value. This is not possible if the table is not empty.
  - Added the required column `profileId` to the `DirectMessage` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "public"."Conversation" DROP CONSTRAINT "Conversation_memberOneId_fkey";

-- DropForeignKey
ALTER TABLE "public"."Conversation" DROP CONSTRAINT "Conversation_memberTwoId_fkey";

-- DropForeignKey
ALTER TABLE "public"."DirectMessage" DROP CONSTRAINT "DirectMessage_memberId_fkey";

-- DropIndex
DROP INDEX "public"."Conversation_memberOneId_memberTwoId_key";

-- DropIndex
DROP INDEX "public"."Conversation_memberTwoId_idx";

-- DropIndex
DROP INDEX "public"."DirectMessage_memberId_idx";

-- AlterTable
ALTER TABLE "public"."Conversation" DROP COLUMN "memberOneId",
DROP COLUMN "memberTwoId",
ADD COLUMN     "profileOneId" TEXT NOT NULL,
ADD COLUMN     "profileTwoId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "public"."DirectMessage" DROP COLUMN "memberId",
ADD COLUMN     "profileId" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "Conversation_profileTwoId_idx" ON "public"."Conversation"("profileTwoId");

-- CreateIndex
CREATE UNIQUE INDEX "Conversation_profileOneId_profileTwoId_key" ON "public"."Conversation"("profileOneId", "profileTwoId");

-- CreateIndex
CREATE INDEX "DirectMessage_profileId_idx" ON "public"."DirectMessage"("profileId");

-- AddForeignKey
ALTER TABLE "public"."Conversation" ADD CONSTRAINT "Conversation_profileOneId_fkey" FOREIGN KEY ("profileOneId") REFERENCES "public"."Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Conversation" ADD CONSTRAINT "Conversation_profileTwoId_fkey" FOREIGN KEY ("profileTwoId") REFERENCES "public"."Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."DirectMessage" ADD CONSTRAINT "DirectMessage_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "public"."Profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
