import { prisma } from '../src/lib/prisma';

async function main() {
  const posts = await prisma.post.findMany({
    select: { id: true, title: true, slug: true, published: true },
    orderBy: { updatedAt: 'desc' },
    take: 30,
  });
  for (const post of posts) {
    console.log(`${post.id}\t${post.published ? 'pub' : 'draft'}\t${post.slug}\t${post.title}`);
  }
  const taylor = posts.find((p) => /taylor/i.test(p.title));
  if (taylor) {
    console.log('\nTaylor:', JSON.stringify(taylor));
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());