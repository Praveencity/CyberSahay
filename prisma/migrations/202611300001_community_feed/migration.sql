CREATE TABLE "FeedPost" (
  "id" SERIAL PRIMARY KEY,
  "complaintId" TEXT NOT NULL UNIQUE REFERENCES "Complaint"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "category" TEXT NOT NULL,
  "topic" TEXT NOT NULL,
  "sharedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "FeedPost_category_id_idx" ON "FeedPost"("category", "id");
