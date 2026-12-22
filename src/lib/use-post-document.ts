'use client';

import { useCallback, useEffect, useState } from 'react';
import { generateSlug } from './utils';

export interface AssociatedPostSummary {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  published: boolean;
  createdAt: string;
  publishedAt?: string | null;
}

export interface AdminPostParent {
  id: string;
  title: string;
  slug: string;
}

export interface AdminPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  published: boolean;
  tags: Array<{ id: string; name: string }>;
  categories?: Array<{ id: string; name: string; slug: string }>;
  subcategories?: Array<{ id: string; name: string; slug: string }>;
  parentPostId?: string | null;
  parentPost?: AdminPostParent | null;
  associatedPosts?: AssociatedPostSummary[];
}

export interface UsePostDocumentResult {
  post: AdminPost | null;
  loading: boolean;
  error: string;
  content: string;
  setContent: (content: string) => void;
  title: string;
  slug: string;
  excerpt: string;
  tags: string;
  categoryIds: string[];
  subcategoryIds: string[];
  setTitle: (value: string) => void;
  setSlug: (value: string) => void;
  setExcerpt: (value: string) => void;
  setTags: (value: string) => void;
  setCategoryIds: (value: string[]) => void;
  setSubcategoryIds: (value: string[]) => void;
  handleTitleChange: (newTitle: string) => void;
  published: boolean;
  setPublished: (value: boolean) => void;
  saving: boolean;
  saveMessage: string;
  persistedContent: string;
  isDirty: boolean;
  isDirtyWithContent: (liveMarkdown: string) => boolean;
  parentPostId: string | null;
  parentPost: AdminPostParent | null;
  associatedPosts: AssociatedPostSummary[];
  reload: () => Promise<void>;
  save: (options?: { redirectToList?: boolean; contentOverride?: string }) => Promise<boolean>;
  deletePost: () => Promise<boolean>;
}

function idsEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const sortedA = [...a].sort();
  const sortedB = [...b].sort();
  return sortedA.every((id, i) => id === sortedB[i]);
}

export function usePostDocument(postId: string): UsePostDocumentResult {
  const [post, setPost] = useState<AdminPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [content, setContent] = useState('');
  const [persistedContent, setPersistedContent] = useState('');
  const [title, setTitle] = useState('');
  const [persistedTitle, setPersistedTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [persistedSlug, setPersistedSlug] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [persistedExcerpt, setPersistedExcerpt] = useState('');
  const [published, setPublished] = useState(false);
  const [persistedPublished, setPersistedPublished] = useState(false);
  const [tags, setTags] = useState('');
  const [persistedTags, setPersistedTags] = useState('');
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [persistedCategoryIds, setPersistedCategoryIds] = useState<string[]>([]);
  const [subcategoryIds, setSubcategoryIds] = useState<string[]>([]);
  const [persistedSubcategoryIds, setPersistedSubcategoryIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  const applyLoadedPost = useCallback((data: AdminPost) => {
    const tagsStr = data.tags.map((tag) => tag.name).join(', ');
    const catIds = data.categories?.map((cat) => cat.id) || [];
    const subIds = data.subcategories?.map((sub) => sub.id) || [];
    const excerptStr = data.excerpt || '';

    setPost(data);
    setTitle(data.title);
    setPersistedTitle(data.title);
    setSlug(data.slug);
    setPersistedSlug(data.slug);
    setExcerpt(excerptStr);
    setPersistedExcerpt(excerptStr);
    setContent(data.content);
    setPersistedContent(data.content);
    setPublished(data.published);
    setPersistedPublished(data.published);
    setTags(tagsStr);
    setPersistedTags(tagsStr);
    setCategoryIds(catIds);
    setPersistedCategoryIds(catIds);
    setSubcategoryIds(subIds);
    setPersistedSubcategoryIds(subIds);
  }, []);

  const loadPost = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const response = await fetch(`/api/posts/${postId}`);
      if (!response.ok) {
        throw new Error('Error al cargar el post');
      }
      const data: AdminPost = await response.json();
      applyLoadedPost(data);
    } catch (err) {
      console.error(err);
      setError('Error al cargar el post');
    } finally {
      setLoading(false);
    }
  }, [postId, applyLoadedPost]);

  useEffect(() => {
    if (postId) {
      void loadPost();
    }
  }, [postId, loadPost]);

  const handleTitleChange = useCallback(
    (newTitle: string) => {
      setTitle(newTitle);
      if (!post || slug === generateSlug(persistedTitle)) {
        setSlug(generateSlug(newTitle));
      }
    },
    [post, slug, persistedTitle]
  );

  const isMetadataDirty =
    title !== persistedTitle ||
    slug !== persistedSlug ||
    excerpt !== persistedExcerpt ||
    tags !== persistedTags ||
    published !== persistedPublished ||
    !idsEqual(categoryIds, persistedCategoryIds) ||
    !idsEqual(subcategoryIds, persistedSubcategoryIds);

  const isDirtyWithContent = useCallback(
    (liveMarkdown: string) => isMetadataDirty || liveMarkdown !== persistedContent,
    [isMetadataDirty, persistedContent]
  );

  const save = useCallback(
    async (options?: { redirectToList?: boolean; contentOverride?: string }) => {
      setError('');
      setSaveMessage('');
      setSaving(true);
      try {
        const contentToSave = options?.contentOverride ?? content;
        if (!title || title.length < 3) {
          setError('El título debe tener al menos 3 caracteres');
          return false;
        }
        if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
          setError('El slug no es válido');
          return false;
        }
        if (!contentToSave || contentToSave.length < 10) {
          setError('El contenido debe tener al menos 10 caracteres');
          return false;
        }

        const tagsArray = tags
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean);

        const response = await fetch(`/api/posts/${postId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title,
            slug,
            excerpt: excerpt.trim() || undefined,
            content: contentToSave,
            tags: tagsArray,
            categoryIds,
            subcategoryIds,
            published,
          }),
        });

        const data = await response.json();
        if (!response.ok) {
          setError(data.message || 'Error al guardar');
          return false;
        }

        const savedTags =
          Array.isArray(data.tags) && data.tags.length > 0
            ? data.tags.map((t: { name: string }) => t.name).join(', ')
            : tags;

        setContent(contentToSave);
        setPersistedContent(contentToSave);
        setTitle(data.title ?? title);
        setPersistedTitle(data.title ?? title);
        setSlug(data.slug ?? slug);
        setPersistedSlug(data.slug ?? slug);
        const savedExcerpt =
          data.excerpt !== undefined && data.excerpt !== null ? String(data.excerpt) : excerpt;
        setExcerpt(savedExcerpt);
        setPersistedExcerpt(savedExcerpt);
        setPersistedPublished(data.published ?? published);
        setTags(savedTags);
        setPersistedTags(savedTags);
        const savedCatIds =
          data.categories?.map((c: { id: string }) => c.id) ?? categoryIds;
        const savedSubIds =
          data.subcategories?.map((s: { id: string }) => s.id) ?? subcategoryIds;
        setCategoryIds(savedCatIds);
        setPersistedCategoryIds(savedCatIds);
        setSubcategoryIds(savedSubIds);
        setPersistedSubcategoryIds(savedSubIds);

        setPost((prev) =>
          prev
            ? {
                ...prev,
                title: data.title ?? title,
                slug: data.slug ?? slug,
                excerpt: data.excerpt ?? (excerpt.trim() || null),
                content: data.content ?? contentToSave,
                published: data.published ?? published,
                tags: data.tags ?? prev.tags,
                categories: data.categories ?? prev.categories,
                subcategories: data.subcategories ?? prev.subcategories,
              }
            : prev
        );
        setSaveMessage('Guardado');
        setTimeout(() => setSaveMessage(''), 3000);

        if (options?.redirectToList) {
          window.location.href = '/admin/posts';
        }
        return true;
      } catch (err) {
        console.error(err);
        setError('Error de conexión al guardar');
        return false;
      } finally {
        setSaving(false);
      }
    },
    [categoryIds, content, excerpt, postId, published, slug, subcategoryIds, tags, title]
  );

  const deletePost = useCallback(async () => {
    if (
      !window.confirm(
        `¿Estás seguro de que quieres eliminar el post "${title}"? Esta acción no se puede deshacer.`
      )
    ) {
      return false;
    }
    setError('');
    try {
      const response = await fetch(`/api/posts/${postId}`, { method: 'DELETE' });
      if (!response.ok) {
        setError('Error al eliminar el post');
        return false;
      }
      window.location.href = '/admin/posts';
      return true;
    } catch (err) {
      console.error(err);
      setError('Error al eliminar el post');
      return false;
    }
  }, [postId, title]);

  return {
    post,
    loading,
    error,
    content,
    setContent,
    title,
    slug,
    excerpt,
    tags,
    categoryIds,
    subcategoryIds,
    setTitle,
    setSlug,
    setExcerpt,
    setTags,
    setCategoryIds,
    setSubcategoryIds,
    handleTitleChange,
    published,
    setPublished,
    saving,
    saveMessage,
    persistedContent,
    isDirty: isMetadataDirty || content !== persistedContent,
    isDirtyWithContent,
    parentPostId: post?.parentPostId ?? null,
    parentPost: post?.parentPost ?? null,
    associatedPosts: post?.associatedPosts ?? [],
    reload: loadPost,
    save,
    deletePost,
  };
}