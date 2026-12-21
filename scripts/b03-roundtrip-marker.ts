import { PrismaClient } from '@prisma/client';

const id = 'cmktzlo3b0001f0p6f85nhy4g';
const action = process.argv[2] ?? 'add';

async function main() {
  const prisma = new PrismaClient();
  const post = await prisma.post.findUnique({ where: { id }, select: { content: true } });
  if (!post) throw new Error('Post not found');

  const marker = '\n<!-- b03-roundtrip-test -->\n';
  let content = post.content;

  if (action === 'add') {
    if (!content.includes('b03-roundtrip-test')) {
      content = content + marker;
      await prisma.post.update({ where: { id }, data: { content } });
    }
    console.log('ADD_OK', content.length);
  } else if (action === 'remove') {
    if (content.includes('b03-roundtrip-test')) {
      content = content.replace(marker, '');
      await prisma.post.update({ where: { id }, data: { content } });
    }
    console.log('REMOVE_OK', content.length);
  } else {
    console.log('HAS_MARKER', content.includes('b03-roundtrip-test'), content.length);
  }

  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});