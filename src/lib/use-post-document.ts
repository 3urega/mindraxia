'use client';

import { useCallback, useEffect, useState } from 'react';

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
}

export interface UsePostDocumentResult {
  post: AdminPost | null;
  loading: boolean;
  error: string;
  content: string;
  setContent: (content: string) => void;
  title: string;
  slug: string;
  published: boolean;
  setPublished: (value: boolean) => void;
  saving: boolean;
  saveMessage: string;
  persistedContent: string;
  persistedPublished: boolean;
  isDirty: boolean;
  reload: () => Promise<void>;
  save: (options?: { redirectToList?: boolean; contentOverride?: string }) => Promise<boolean>;
}

export function usePostDocument(postId: string): UsePostDocumentResult {
  const [post, setPost] = useState<AdminPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [content, setContent] = useState('');
  const [persistedContent, setPersistedContent] = useState('');
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [published, setPublished] = useState(false);
  const [persistedPublished, setPersistedPublished] = useState(false);
  const [tags, setTags] = useState('');
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [subcategoryIds, setSubcategoryIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  const loadPost = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const response = await fetch(`/api/posts/${postId}`);
      if (!response.ok) {
        throw new Error('Error al cargar el post');
      }
      const data: AdminPost & {
        tags: Array<{ id: string; name: string }>;
        categories?: Array<{ id: string }>;
        subcategories?: Array<{ id: string }>;
      } = await response.json();
      setPost(data);
      setTitle(data.title);
      setSlug(data.slug);
      setContent(data.content);
      setPersistedContent(data.content);
      setPublished(data.published);
      setPersistedPublished(data.published);
      setTags(data.tags.map((tag) => tag.name).join(', '));
      setCategoryIds(data.categories?.map((cat) => cat.id) || []);
      setSubcategoryIds(data.subcategories?.map((sub) => sub.id) || []);
    } catch (err) {
      console.error(err);
      setError('Error al cargar el post');
    } finally {
      setLoading(false);
    }
  }, [postId]);

  useEffect(() => {
    if (postId) {
      void loadPost();
    }
  }, [postId, loadPost]);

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
            excerpt: post?.excerpt || undefined,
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

        setContent(contentToSave);
        setPersistedContent(contentToSave);
        setPersistedPublished(published);
        setPost((prev) =>
          prev
            ? {
                ...prev,
                content: data.content ?? contentToSave,
                published: data.published ?? published,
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
    [categoryIds, content, post?.excerpt, postId, published, slug, subcategoryIds, tags, title]
  );

  return {
    post,
    loading,
    error,
    content,
    setContent,
    title,
    slug,
    published,
    setPublished,
    saving,
    saveMessage,
    persistedContent,
    persistedPublished,
    isDirty: content !== persistedContent || published !== persistedPublished,
    reload: loadPost,
    save,
  };
}