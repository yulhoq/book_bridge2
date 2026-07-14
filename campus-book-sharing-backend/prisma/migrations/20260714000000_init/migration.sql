-- CreateEnum
CREATE TYPE "BookCondition" AS ENUM ('new', 'good', 'fair', 'poor');

-- CreateEnum
CREATE TYPE "BookStatus" AS ENUM ('available', 'borrowed', 'unavailable');

-- CreateEnum
CREATE TYPE "BorrowRequestStatus" AS ENUM ('pending', 'approved', 'rejected', 'cancelled');

-- CreateEnum
CREATE TYPE "BorrowTransactionStatus" AS ENUM ('active', 'returned', 'overdue', 'lost');

-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('open', 'under_review', 'resolved', 'dismissed');

-- CreateTable
CREATE TABLE "users" (
    "id" BIGSERIAL NOT NULL,
    "university_email" VARCHAR(255) NOT NULL,
    "student_id" VARCHAR(50) NOT NULL,
    "full_name" VARCHAR(200) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "profile_photo_url" TEXT,
    "phone_number" VARCHAR(20),
    "department" VARCHAR(100),
    "reputation_score" DECIMAL(3,2) NOT NULL DEFAULT 0.00,
    "total_reviews" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_admin" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categories" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(100) NOT NULL,
    "description" TEXT,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "books" (
    "id" BIGSERIAL NOT NULL,
    "owner_id" BIGINT NOT NULL,
    "category_id" INTEGER NOT NULL,
    "title" VARCHAR(300) NOT NULL,
    "author" VARCHAR(200) NOT NULL,
    "isbn" VARCHAR(20),
    "edition" VARCHAR(50),
    "condition" "BookCondition" NOT NULL,
    "status" "BookStatus" NOT NULL DEFAULT 'available',
    "cover_image_url" TEXT,
    "description" TEXT,
    "borrow_duration_days" INTEGER NOT NULL DEFAULT 14,
    "total_borrows" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "books_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "borrow_requests" (
    "id" BIGSERIAL NOT NULL,
    "book_id" BIGINT NOT NULL,
    "requester_id" BIGINT NOT NULL,
    "owner_id" BIGINT NOT NULL,
    "status" "BorrowRequestStatus" NOT NULL DEFAULT 'pending',
    "message" TEXT,
    "requested_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "responded_at" TIMESTAMPTZ,

    CONSTRAINT "borrow_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "borrow_transactions" (
    "id" BIGSERIAL NOT NULL,
    "request_id" BIGINT,
    "book_id" BIGINT NOT NULL,
    "borrower_id" BIGINT NOT NULL,
    "owner_id" BIGINT NOT NULL,
    "borrowed_date" DATE NOT NULL,
    "due_date" DATE NOT NULL,
    "returned_date" DATE,
    "status" "BorrowTransactionStatus" NOT NULL DEFAULT 'active',
    "return_confirmed_by_owner" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "borrow_transactions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "borrow_transactions_due_date_check" CHECK ("due_date" >= "borrowed_date")
);

-- CreateTable
CREATE TABLE "waitlist_entries" (
    "id" BIGSERIAL NOT NULL,
    "book_id" BIGINT NOT NULL,
    "user_id" BIGINT NOT NULL,
    "position" INTEGER NOT NULL,
    "joined_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "waitlist_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reviews" (
    "id" BIGSERIAL NOT NULL,
    "transaction_id" BIGINT NOT NULL,
    "reviewer_id" BIGINT NOT NULL,
    "reviewee_id" BIGINT NOT NULL,
    "rating" SMALLINT NOT NULL,
    "comment" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reviews_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "reviews_rating_check" CHECK ("rating" BETWEEN 1 AND 5)
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" BIGSERIAL NOT NULL,
    "recipient_id" BIGINT NOT NULL,
    "type" VARCHAR(50) NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "message" TEXT NOT NULL,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "related_object_type" VARCHAR(50),
    "related_object_id" BIGINT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wishlist_items" (
    "user_id" BIGINT NOT NULL,
    "book_id" BIGINT NOT NULL,
    "added_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "wishlist_items_pkey" PRIMARY KEY ("user_id","book_id")
);

-- CreateTable
CREATE TABLE "reports" (
    "id" BIGSERIAL NOT NULL,
    "reporter_id" BIGINT NOT NULL,
    "reported_user_id" BIGINT,
    "reported_book_id" BIGINT,
    "reason" TEXT NOT NULL,
    "status" "ReportStatus" NOT NULL DEFAULT 'open',
    "resolved_by" BIGINT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved_at" TIMESTAMPTZ,

    CONSTRAINT "reports_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "reports_target_check" CHECK ("reported_user_id" IS NOT NULL OR "reported_book_id" IS NOT NULL)
);

-- CreateIndex (unique constraints)
CREATE UNIQUE INDEX "users_university_email_key" ON "users"("university_email");
CREATE UNIQUE INDEX "users_student_id_key" ON "users"("student_id");
CREATE UNIQUE INDEX "categories_name_key" ON "categories"("name");
CREATE UNIQUE INDEX "categories_slug_key" ON "categories"("slug");
CREATE UNIQUE INDEX "borrow_transactions_request_id_key" ON "borrow_transactions"("request_id");
CREATE UNIQUE INDEX "waitlist_entries_book_id_user_id_key" ON "waitlist_entries"("book_id", "user_id");
CREATE UNIQUE INDEX "reviews_transaction_id_reviewer_id_key" ON "reviews"("transaction_id", "reviewer_id");

-- CreateIndex (Section 5.3 indexing strategy)
CREATE UNIQUE INDEX "idx_users_email" ON "users"("university_email");
CREATE INDEX "idx_books_owner" ON "books"("owner_id");
CREATE INDEX "idx_books_category" ON "books"("category_id");
CREATE INDEX "idx_books_status" ON "books"("status");
CREATE INDEX "idx_books_fulltext" ON "books" USING GIN (to_tsvector('english', "title" || ' ' || "author"));
CREATE INDEX "idx_borrow_requests_composite" ON "borrow_requests"("book_id", "requester_id");
CREATE UNIQUE INDEX "uq_borrow_requests_pending" ON "borrow_requests"("book_id", "requester_id") WHERE "status" = 'pending';
CREATE INDEX "idx_borrow_transactions_borrower" ON "borrow_transactions"("borrower_id");
CREATE INDEX "idx_waitlist_composite" ON "waitlist_entries"("book_id", "position");
CREATE INDEX "idx_notifications_composite" ON "notifications"("recipient_id", "is_read");

-- AddForeignKey
ALTER TABLE "books" ADD CONSTRAINT "books_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "books" ADD CONSTRAINT "books_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "borrow_requests" ADD CONSTRAINT "borrow_requests_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "borrow_requests" ADD CONSTRAINT "borrow_requests_requester_id_fkey" FOREIGN KEY ("requester_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "borrow_requests" ADD CONSTRAINT "borrow_requests_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "borrow_transactions" ADD CONSTRAINT "borrow_transactions_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "borrow_requests"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "borrow_transactions" ADD CONSTRAINT "borrow_transactions_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "borrow_transactions" ADD CONSTRAINT "borrow_transactions_borrower_id_fkey" FOREIGN KEY ("borrower_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "borrow_transactions" ADD CONSTRAINT "borrow_transactions_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "waitlist_entries" ADD CONSTRAINT "waitlist_entries_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "waitlist_entries" ADD CONSTRAINT "waitlist_entries_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "reviews" ADD CONSTRAINT "reviews_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "borrow_transactions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_reviewer_id_fkey" FOREIGN KEY ("reviewer_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_reviewee_id_fkey" FOREIGN KEY ("reviewee_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "notifications" ADD CONSTRAINT "notifications_recipient_id_fkey" FOREIGN KEY ("recipient_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "wishlist_items" ADD CONSTRAINT "wishlist_items_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "wishlist_items" ADD CONSTRAINT "wishlist_items_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "reports" ADD CONSTRAINT "reports_reporter_id_fkey" FOREIGN KEY ("reporter_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "reports" ADD CONSTRAINT "reports_reported_user_id_fkey" FOREIGN KEY ("reported_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "reports" ADD CONSTRAINT "reports_reported_book_id_fkey" FOREIGN KEY ("reported_book_id") REFERENCES "books"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "reports" ADD CONSTRAINT "reports_resolved_by_fkey" FOREIGN KEY ("resolved_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
