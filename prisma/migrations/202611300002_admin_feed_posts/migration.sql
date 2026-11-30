ALTER TABLE "FeedPost"
  ALTER COLUMN "complaintId" DROP NOT NULL,
  ADD COLUMN "adminAuthorId" TEXT REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "FeedPost_one_source" CHECK (num_nonnulls("adminAuthorId", "complaintId") = 1);
