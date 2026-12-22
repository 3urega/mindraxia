'use client';

import Link from 'next/link';
import AssociatedPostsList from '@/components/AssociatedPostsList';
import RelatedPostsSelector from '@/components/RelatedPostsSelector';
import type {
  AdminPostParent,
  AssociatedPostSummary,
} from '@/lib/use-post-document';

interface EditorRelatedPanelProps {
  postId: string;
  parentPostId: string | null;
  parentPost: AdminPostParent | null;
  associatedPosts: AssociatedPostSummary[];
  saving: boolean;
  onDelete: () => void;
}

export default function EditorRelatedPanel({
  postId,
  parentPostId,
  parentPost,
  associatedPosts,
  saving,
  onDelete,
}: EditorRelatedPanelProps) {
  const isRootPost = !parentPostId;

  return (
    <div className="space-y-6 text-sm">
      <section>
        <p className="text-sm font-medium text-text-secondary">Relaciones del post</p>
        <p className="mt-1 text-xs text-text-muted">
          Posts hijos (asociados) y relaciones cruzadas vía PostRelation. No afectan al guardado del
          contenido.
        </p>
      </section>

      {parentPost && (
        <section>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-muted">
            Post padre
          </h3>
          <Link
            href={`/admin/posts/${parentPost.id}`}
            className="text-star-cyan hover:text-star-cyan/80"
          >
            {parentPost.title}
          </Link>
        </section>
      )}

      {isRootPost && (
        <section>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-muted">
            Posts asociados
          </h3>
          {associatedPosts.length > 0 ? (
            <AssociatedPostsList
              posts={associatedPosts}
              showAdminActions
              parentPostId={postId}
            />
          ) : (
            <p className="mb-3 text-xs text-text-muted">
              Este post aún no tiene posts asociados (resúmenes o desarrollos vinculados).
            </p>
          )}
          <Link
            href={`/admin/posts/new?parentPostId=${postId}`}
            className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm text-text-secondary transition-colors hover:border-star-cyan hover:text-star-cyan"
            style={{ borderColor: 'var(--border-glow)' }}
          >
            <span>+</span>
            <span>Crear post asociado</span>
          </Link>
        </section>
      )}

      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-text-muted">
          Relacionados (grafo)
        </h3>
        <div
          className="rounded-lg border p-3"
          style={{
            borderColor: 'var(--border-glow)',
            backgroundColor: 'rgba(26, 26, 46, 0.3)',
          }}
        >
          <RelatedPostsSelector postId={postId} />
        </div>
      </section>

      <section
        className="rounded-lg border border-red-500/40 p-4"
        style={{ backgroundColor: 'rgba(239, 68, 68, 0.06)' }}
      >
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-red-300">
          Zona peligrosa
        </h3>
        <p className="mb-3 text-xs text-text-muted">
          Eliminar el post y sus datos asociados en la aplicación. Esta acción no se puede deshacer.
        </p>
        <button
          type="button"
          disabled={saving}
          onClick={onDelete}
          className="rounded-lg border border-red-500/50 px-4 py-2 text-sm text-red-400 transition-colors hover:bg-red-500/10 disabled:opacity-50"
        >
          Eliminar post
        </button>
      </section>
    </div>
  );
}