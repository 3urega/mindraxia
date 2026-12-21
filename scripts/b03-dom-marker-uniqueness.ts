/**
 * Evidencia B03-08: cada data-mindraxia-block-id debería aparecer como máximo una vez
 * en el HTML generado (simulación vía modelo; duplicados reales son un bug de render).
 */
import { identifyDocumentBlocks } from '../src/lib/document-blocks';

const POST_ID = process.env.B03_POST_ID ?? 'cmktzlo3b0001f0p6f85nhy4g';

async function main() {
  const { PrismaClient } = await import('@prisma/client');
  const prisma = new PrismaClient();
  const post = await prisma.post.findUnique({ where: { id: POST_ID }, select: { content: true, title: true } });
  await prisma.$disconnect();
  if (!post) throw new Error(`Post ${POST_ID} not found`);

  const model = identifyDocumentBlocks(post.content);
  const seen = new Map<string, number>();
  for (const block of model.blocks) {
    if (block.type === 'reference') continue;
    seen.set(block.id, (seen.get(block.id) ?? 0) + 1);
  }
  const dupModel = [...seen.entries()].filter(([, c]) => c > 1);
  console.log('Post:', post.title, POST_ID);
  console.log('Bloques modelo:', model.blocks.length);
  console.log('Ids duplicados en modelo (debería 0):', dupModel.length, dupModel.slice(0, 5));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});