import { prisma } from '../src/lib/prisma';
import { identifyDocumentBlocks } from '../src/lib/document-blocks';
import { buildEditorAnchorBlockIds } from '../src/lib/editor-selection';

async function main() {
  const post = await prisma.post.findUnique({
    where: { id: 'cmktzlo3b0001f0p6f85nhy4g' },
    select: { content: true, title: true },
  });
  if (!post) return;
  const model = identifyDocumentBlocks(post.content);
  const map = buildEditorAnchorBlockIds(model.blocks);
  let mismatches = 0;
  for (const block of model.blocks) {
    if (!block.anchorId) continue;
    let mapped: string | undefined;
    switch (block.type) {
      case 'equation':
        mapped = map.eq[block.anchorId];
        break;
      case 'definition':
        mapped = map.def[block.anchorId];
        break;
      case 'theorem':
        mapped = map.thm[block.anchorId];
        break;
      case 'proof':
        mapped = map.prf[block.anchorId];
        break;
      case 'section':
        mapped = map.section[block.anchorId];
        break;
      default:
        break;
    }
    if (mapped !== block.id) {
      mismatches += 1;
      console.log('Mismatch', block.type, block.anchorId, block.id, mapped);
    }
  }
  console.log(post.title);
  console.log('Anclas con id coherente:', mismatches === 0 ? 'OK' : `${mismatches} fallos`);
  const unanchored = model.blocks.filter((b) => !b.anchorId && b.type === 'paragraph').length;
  console.log('Párrafos sin ancla (selección vía AST/panel):', unanchored);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());