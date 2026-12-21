import { prisma } from '../src/lib/prisma';
import { preprocessMarkdown } from '../src/lib/markdown-preprocess';

async function main() {
  const post = await prisma.post.findUnique({
    where: { id: 'cmktzlo3b0001f0p6f85nhy4g' },
    select: { title: true, content: true },
  });
  if (!post) return;
  const once = preprocessMarkdown(post.content);
  const twice = preprocessMarkdown(post.content);
  const stable = once === twice;
  console.log(post.title);
  console.log('Preprocess determinista:', stable);
  console.log('Longitud procesada:', once.length);
  console.log('Incluye math-anchor:', once.includes('math-anchor'));
  console.log('Incluye definition-anchor:', once.includes('definition-anchor'));
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());