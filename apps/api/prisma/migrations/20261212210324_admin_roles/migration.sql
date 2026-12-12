-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('USER', 'ADMIN');

-- CreateEnum
CREATE TYPE "AdminAction" AS ENUM ('ROLE_CHANGED', 'USER_SUSPENDED', 'USER_UNSUSPENDED', 'SESSIONS_REVOKED', 'TEAM_UPDATED', 'REGION_CREATED', 'REGION_UPDATED', 'REGION_DELETED');

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "role" "UserRole" NOT NULL DEFAULT 'USER',
ADD COLUMN     "suspendedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "admin_audit_entries" (
    "id" UUID NOT NULL,
    "actorId" UUID,
    "action" "AdminAction" NOT NULL,
    "targetId" UUID NOT NULL,
    "targetLabel" TEXT NOT NULL,
    "data" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_audit_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "admin_audit_entries_createdAt_idx" ON "admin_audit_entries"("createdAt");

-- CreateIndex
CREATE INDEX "admin_audit_entries_targetId_createdAt_idx" ON "admin_audit_entries"("targetId", "createdAt");

-- AddForeignKey
ALTER TABLE "admin_audit_entries" ADD CONSTRAINT "admin_audit_entries_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
