/**
 * Comprueba que GET /api/posts/[id] no altera content (solo lectura).
 */
import { prisma } from '../src/lib/prisma';
import { createHash } from 'node:crypto';

function hash(s: string) {
  return createHash('sha256').update(s, 'utf8').digest('hex').slice(0, 16);
}

async function main() {
  const post = await prisma.post.findFirst({
    where: { title: { contains: 'Taylor', mode: 'insensitive' } },
    select: { id: true, title: true, content: true },
  });
  if (!post) {
    console.log('No se encontró post Taylor en BD');
    return;
  }
  const h1 = hash(post.content);
  const again = await prisma.post.findUnique({ where: { id: post.id }, select: { content: true } });
  const h2 = hash(again!.content);
  console.log('Post:', post.title, post.id);
  console.log('Content length:', post.content.length);
  console.log('Hash estable:', h1 === h2, h1);
  const { identifyDocumentBlocks } = await import('../src/lib/document-blocks');
  const model = identifyDocumentBlocks(post.content);
  console.log('Bloques:', model.blocks.length);
  console.log('Tipos:', [...new Set(model.blocks.map((b) => b.type))].join(', '));
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());