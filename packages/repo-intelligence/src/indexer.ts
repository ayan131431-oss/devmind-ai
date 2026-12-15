import { prisma } from '@devmind/database';

export interface CodeSearchResult {
  id: string;
  content: string;
  metadata: unknown;
  distance: number;
}

/**
 * Stores a code chunk and its 1536-dim embedding in PostgreSQL pgvector.
 */
export async function indexCodeChunk(
  organizationId: string,
  projectId: string,
  filePath: string,
  content: string,
  embedding: number[],
): Promise<void> {
  const vectorLiteral = `[${embedding.join(',')}]`;
  const metadata = JSON.stringify({ filePath });

  await prisma.$executeRaw`
    INSERT INTO memories (id, organization_id, project_id, type, content, embedding, metadata, created_at)
    VALUES (gen_random_uuid(), ${organizationId}::uuid, ${projectId}::uuid, 'code_chunk', ${content}, ${vectorLiteral}::vector, ${metadata}::jsonb, NOW())
  `;
}

/**
 * Searches codebase chunks by cosine similarity using pgvector.
 */
export async function searchCodebase(
  organizationId: string,
  projectId: string,
  queryEmbedding: number[],
  limit = 5,
): Promise<CodeSearchResult[]> {
  const vectorLiteral = `[${queryEmbedding.join(',')}]`;

  return prisma.$queryRaw<CodeSearchResult[]>`
    SELECT id::text, content, metadata, (embedding <=> ${vectorLiteral}::vector) AS distance
    FROM memories
    WHERE organization_id = ${organizationId}::uuid
      AND project_id = ${projectId}::uuid
      AND type = 'code_chunk'
    ORDER BY embedding <=> ${vectorLiteral}::vector
    LIMIT ${limit}
  `;
}
