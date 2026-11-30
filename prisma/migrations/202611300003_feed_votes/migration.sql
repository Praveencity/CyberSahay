CREATE TABLE "FeedVote" (
  "postId" INTEGER NOT NULL REFERENCES "FeedPost"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "value" SMALLINT NOT NULL CHECK ("value" IN (-1, 1)),
  PRIMARY KEY ("postId", "userId")
);
CREATE INDEX "FeedVote_userId_idx" ON "FeedVote"("userId");
