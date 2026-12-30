BEGIN;
-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('OWNER', 'STAFF');

-- CreateEnum
CREATE TYPE "Permission" AS ENUM ('COST', 'MARGIN', 'REOPEN', 'PAY');

-- CreateTable
CREATE TABLE "User" (
    "id" SERIAL NOT NULL,
    "login" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "hash" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "permissions" "Permission"[],
    "blocked" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Branch" (
    "name" TEXT NOT NULL,

    CONSTRAINT "Branch_pkey" PRIMARY KEY ("name")
);

-- CreateTable
CREATE TABLE "Access" (
    "userId" INTEGER NOT NULL,
    "branch" TEXT NOT NULL,

    CONSTRAINT "Access_pkey" PRIMARY KEY ("userId","branch")
);

-- CreateTable
CREATE TABLE "Session" (
    "digest" TEXT NOT NULL,
    "userId" INTEGER NOT NULL,
    "expires" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("digest")
);

-- CreateTable
CREATE TABLE "Client" (
    "id" SERIAL NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "created" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "source" TEXT,
    "externalKey" TEXT,
    "batch" TEXT,

    CONSTRAINT "Client_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Contact" (
    "clientId" INTEGER NOT NULL,
    "email" TEXT NOT NULL,
    "referral" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "comment" TEXT NOT NULL,
    "unp" TEXT NOT NULL,
    "contact" TEXT NOT NULL,
    "legalAddress" TEXT NOT NULL,
    "requisites" TEXT NOT NULL,

    CONSTRAINT "Contact_pkey" PRIMARY KEY ("clientId")
);

-- CreateTable
CREATE TABLE "Phone" (
    "clientId" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,
    "value" TEXT NOT NULL,

    CONSTRAINT "Phone_pkey" PRIMARY KEY ("clientId","position")
);

-- CreateTable
CREATE TABLE "Warning" (
    "clientId" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL,
    "note" TEXT NOT NULL,
    "by" TEXT NOT NULL,
    "at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Warning_pkey" PRIMARY KEY ("clientId")
);

-- CreateTable
CREATE TABLE "Device" (
    "id" SERIAL NOT NULL,
    "clientId" INTEGER NOT NULL,

    CONSTRAINT "Device_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExternalMaster" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "specialty" TEXT NOT NULL,
    "archived" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "ExternalMaster_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Repair" (
    "id" TEXT NOT NULL,
    "number" SERIAL NOT NULL,
    "historicalNumber" TEXT,
    "source" TEXT,
    "externalKey" TEXT,
    "batch" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "clientId" INTEGER NOT NULL,
    "deviceId" INTEGER NOT NULL,
    "branch" TEXT NOT NULL,
    "created" TIMESTAMPTZ(3) NOT NULL,
    "updated" TIMESTAMPTZ(3) NOT NULL,
    "closedAt" TIMESTAMPTZ(3),
    "deadline" TIMESTAMPTZ(3) NOT NULL,
    "status" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "acceptedBy" TEXT NOT NULL,
    "manager" TEXT NOT NULL,
    "technician" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "previousId" INTEGER,
    "originalId" INTEGER,
    "master" TEXT,
    "masterCost" BIGINT,
    "pinnedCommentId" INTEGER,
    "intakeContact" JSONB NOT NULL,
    "prints" TEXT[],
    "device" TEXT NOT NULL,
    "brand" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "serial" TEXT NOT NULL,
    "issue" TEXT NOT NULL,
    "diagnosis" TEXT NOT NULL,
    "appearance" TEXT NOT NULL,
    "accessories" TEXT NOT NULL,
    "estimate" BIGINT,
    "notes" TEXT NOT NULL,
    "message" TEXT NOT NULL,

    CONSTRAINT "Repair_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderItem" (
    "repairId" TEXT NOT NULL,
    "id" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "employee" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "months" INTEGER NOT NULL,
    "price" BIGINT NOT NULL,
    "discount" BIGINT NOT NULL,
    "unitCost" BIGINT NOT NULL,

    CONSTRAINT "OrderItem_pkey" PRIMARY KEY ("repairId","id")
);

-- CreateTable
CREATE TABLE "Operation" (
    "key" UUID NOT NULL,
    "userId" INTEGER NOT NULL,
    "fingerprint" TEXT NOT NULL,
    "result" INTEGER NOT NULL,

    CONSTRAINT "Operation_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "Payment" (
    "operationId" UUID NOT NULL,
    "repairId" TEXT NOT NULL,
    "userId" INTEGER NOT NULL,
    "advance" BOOLEAN NOT NULL,
    "amount" BIGINT NOT NULL,
    "method" TEXT NOT NULL,
    "at" TIMESTAMPTZ(3) NOT NULL,
    "by" TEXT NOT NULL,
    "source" TEXT,
    "externalKey" TEXT,
    "batch" TEXT,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("operationId")
);

-- CreateTable
CREATE TABLE "Issuance" (
    "id" SERIAL NOT NULL,
    "repairId" TEXT NOT NULL,
    "at" TIMESTAMPTZ(3) NOT NULL,
    "by" TEXT NOT NULL,

    CONSTRAINT "Issuance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Warranty" (
    "issuanceId" INTEGER NOT NULL,
    "id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "months" INTEGER NOT NULL,
    "until" DATE,

    CONSTRAINT "Warranty_pkey" PRIMARY KEY ("issuanceId","id")
);

-- CreateTable
CREATE TABLE "Event" (
    "id" SERIAL NOT NULL,
    "repairId" TEXT NOT NULL,
    "userId" INTEGER NOT NULL,
    "at" TIMESTAMPTZ(3) NOT NULL,
    "kind" TEXT NOT NULL,
    "data" JSONB NOT NULL,

    CONSTRAINT "Event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Attachment" (
    "id" TEXT NOT NULL,
    "repairId" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "size" BIGINT NOT NULL,
    "mime" TEXT NOT NULL,

    CONSTRAINT "Attachment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Audit" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "action" TEXT NOT NULL,
    "target" TEXT NOT NULL,
    "details" JSONB NOT NULL,

    CONSTRAINT "Audit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_login_key" ON "User"("login");

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "Session"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Client_source_externalKey_key" ON "Client"("source", "externalKey");

-- CreateIndex
CREATE INDEX "Phone_value_idx" ON "Phone"("value");

-- CreateIndex
CREATE UNIQUE INDEX "Device_id_clientId_key" ON "Device"("id", "clientId");

-- CreateIndex
CREATE UNIQUE INDEX "Repair_number_key" ON "Repair"("number");

-- CreateIndex
CREATE INDEX "Repair_branch_created_idx" ON "Repair"("branch", "created");

-- CreateIndex
CREATE INDEX "Repair_clientId_created_idx" ON "Repair"("clientId", "created");

-- CreateIndex
CREATE UNIQUE INDEX "Repair_source_externalKey_key" ON "Repair"("source", "externalKey");

-- CreateIndex
CREATE INDEX "Payment_repairId_at_idx" ON "Payment"("repairId", "at");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_source_externalKey_key" ON "Payment"("source", "externalKey");

-- CreateIndex
CREATE INDEX "Event_repairId_id_idx" ON "Event"("repairId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Attachment_storageKey_key" ON "Attachment"("storageKey");

-- CreateIndex
CREATE INDEX "Audit_target_at_idx" ON "Audit"("target", "at");

-- AddForeignKey
ALTER TABLE "Access" ADD CONSTRAINT "Access_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Access" ADD CONSTRAINT "Access_branch_fkey" FOREIGN KEY ("branch") REFERENCES "Branch"("name") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Contact" ADD CONSTRAINT "Contact_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Phone" ADD CONSTRAINT "Phone_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Warning" ADD CONSTRAINT "Warning_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Device" ADD CONSTRAINT "Device_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Repair" ADD CONSTRAINT "Repair_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Repair" ADD CONSTRAINT "Repair_deviceId_clientId_fkey" FOREIGN KEY ("deviceId", "clientId") REFERENCES "Device"("id", "clientId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Repair" ADD CONSTRAINT "Repair_branch_fkey" FOREIGN KEY ("branch") REFERENCES "Branch"("name") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Repair" ADD CONSTRAINT "Repair_master_fkey" FOREIGN KEY ("master") REFERENCES "ExternalMaster"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_repairId_fkey" FOREIGN KEY ("repairId") REFERENCES "Repair"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Operation" ADD CONSTRAINT "Operation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_operationId_fkey" FOREIGN KEY ("operationId") REFERENCES "Operation"("key") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_repairId_fkey" FOREIGN KEY ("repairId") REFERENCES "Repair"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Issuance" ADD CONSTRAINT "Issuance_repairId_fkey" FOREIGN KEY ("repairId") REFERENCES "Repair"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Warranty" ADD CONSTRAINT "Warranty_issuanceId_fkey" FOREIGN KEY ("issuanceId") REFERENCES "Issuance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Event" ADD CONSTRAINT "Event_repairId_fkey" FOREIGN KEY ("repairId") REFERENCES "Repair"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Event" ADD CONSTRAINT "Event_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Attachment" ADD CONSTRAINT "Attachment_repairId_fkey" FOREIGN KEY ("repairId") REFERENCES "Repair"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Audit" ADD CONSTRAINT "Audit_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

INSERT INTO "Branch" ("name") VALUES ('Михалова'), ('Пушкинская');
ALTER TABLE "OrderItem" ADD CHECK ("quantity" BETWEEN 1 AND 9999 AND "months" BETWEEN 0 AND 120 AND "price" >= 0 AND "unitCost" >= 0 AND "discount" BETWEEN 0 AND "quantity" * "price");
ALTER TABLE "Repair" ADD CHECK ("masterCost" IS NULL OR ("master" IS NOT NULL AND "masterCost" >= 0));
ALTER TABLE "Payment" ADD CHECK ("amount" > 0);
CREATE UNIQUE INDEX "one_advance" ON "Payment" ("repairId") WHERE "advance";
CREATE UNIQUE INDEX "one_owner" ON "User" ("role") WHERE "role" = 'OWNER';
CREATE RULE payment_keep AS ON DELETE TO "Payment" DO INSTEAD NOTHING;
CREATE RULE payment_fixed AS ON UPDATE TO "Payment" DO INSTEAD NOTHING;
CREATE RULE audit_keep AS ON DELETE TO "Audit" DO INSTEAD NOTHING;
CREATE RULE audit_fixed AS ON UPDATE TO "Audit" DO INSTEAD NOTHING;
COMMIT;
