-- CreateTable
CREATE TABLE "concepts" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "trackId" UUID NOT NULL,
    "title" JSONB NOT NULL,
    "summary" JSONB NOT NULL,
    "detail" JSONB NOT NULL,
    "usage" JSONB NOT NULL,
    "examples" JSONB NOT NULL,
    "diagram" JSONB,
    "sources" JSONB NOT NULL,
    "archivedAt" TIMESTAMP(3),

    CONSTRAINT "concepts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "concept_relations" (
    "conceptId" UUID NOT NULL,
    "relatedId" UUID NOT NULL,
    "sortOrder" INTEGER NOT NULL,

    CONSTRAINT "concept_relations_pkey" PRIMARY KEY ("conceptId","relatedId")
);

-- CreateTable
CREATE TABLE "lesson_concepts" (
    "lessonId" UUID NOT NULL,
    "conceptId" UUID NOT NULL,
    "sortOrder" INTEGER NOT NULL,

    CONSTRAINT "lesson_concepts_pkey" PRIMARY KEY ("lessonId","conceptId")
);

-- CreateTable
CREATE TABLE "user_concepts" (
    "userId" UUID NOT NULL,
    "conceptId" UUID NOT NULL,
    "learnedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_concepts_pkey" PRIMARY KEY ("userId","conceptId")
);

-- CreateIndex
CREATE UNIQUE INDEX "concepts_slug_key" ON "concepts"("slug");

-- CreateIndex
CREATE INDEX "concepts_trackId_idx" ON "concepts"("trackId");

-- CreateIndex
CREATE INDEX "lesson_concepts_conceptId_idx" ON "lesson_concepts"("conceptId");

-- CreateIndex
CREATE INDEX "user_concepts_conceptId_idx" ON "user_concepts"("conceptId");

-- AddForeignKey
ALTER TABLE "concepts" ADD CONSTRAINT "concepts_trackId_fkey" FOREIGN KEY ("trackId") REFERENCES "tracks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "concept_relations" ADD CONSTRAINT "concept_relations_conceptId_fkey" FOREIGN KEY ("conceptId") REFERENCES "concepts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "concept_relations" ADD CONSTRAINT "concept_relations_relatedId_fkey" FOREIGN KEY ("relatedId") REFERENCES "concepts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lesson_concepts" ADD CONSTRAINT "lesson_concepts_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "lessons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lesson_concepts" ADD CONSTRAINT "lesson_concepts_conceptId_fkey" FOREIGN KEY ("conceptId") REFERENCES "concepts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_concepts" ADD CONSTRAINT "user_concepts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_concepts" ADD CONSTRAINT "user_concepts_conceptId_fkey" FOREIGN KEY ("conceptId") REFERENCES "concepts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
