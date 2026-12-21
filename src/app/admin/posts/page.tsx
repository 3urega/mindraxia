'use client';

import { useState, useEffect, useMemo, Fragment } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface AssociatedPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

interface Post {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  published: boolean;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
  parentPostId: string | null;
  parentPost: { id: string; title: string; slug: string } | null;
  associatedPosts: AssociatedPost[];
  author: { id: string; name: string };
  tags: Array<{ id: string; name: string }>;
  categories: Array<{ id: string; name: string; slug: string }>;
  subcategories: Array<{ 
    id: string; 
    name: string; 
    slug: string; 
    category: { id: string; name: string; slug: string } 
  }>;
}

interface PostsResponse {
  posts: Post[];
  count: number;
  error?: string;
  message?: string;
}

interface OrganizedData {
  [categoryId: string]: {
    category: { id: string; name: string; slug: string };
    subcategories: {
      [subcategoryId: string]: {
        subcategory: { id: string; name: string; slug: string; category: { id: string; name: string; slug: string } };
        posts: Post[];
      };
    };
    postsWithoutSubcategory: Post[];
  };
}

interface Route {
  id: string;
  name: string;
  slug: string;
  postCount: number;
}

export default function AdminPostsPage() {
  const router = useRouter();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [selectedSubcategoryId, setSelectedSubcategoryId] = useState<string | null>(null);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [routePosts, setRoutePosts] = useState<Set<string>>(new Set());
  const [routePostOrders, setRoutePostOrders] = useState<Map<string, number>>(new Map());
  const [loadingRoutes, setLoadingRoutes] = useState(true);
  const [expandedPosts, setExpandedPosts] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchPosts();
    fetchRoutes();
  }, []);

  useEffect(() => {
    if (selectedRouteId) {
      fetchRoutePosts(selectedRouteId);
    } else {
      setRoutePosts(new Set());
      setRoutePostOrders(new Map());
    }
  }, [selectedRouteId]);

  const fetchPosts = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/posts/admin');
      const data: PostsResponse = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Error al cargar posts');
      }

      setPosts(data.posts);
    } catch (error) {
      console.error('Error fetching posts:', error);
      setError('Error al cargar los posts');
    } finally {
      setLoading(false);
    }
  };

  const fetchRoutes = async () => {
    try {
      setLoadingRoutes(true);
      const response = await fetch('/api/routes');
      if (!response.ok) {
        throw new Error('Error al cargar rutas');
      }
      const data = await response.json();
      setRoutes(data.routes || []);
    } catch (error) {
      console.error('Error fetching routes:', error);
    } finally {
      setLoadingRoutes(false);
    }
  };

  const fetchRoutePosts = async (routeId: string) => {
    try {
      const response = await fetch(`/api/routes/${routeId}/items`);
      if (!response.ok) {
        throw new Error('Error al cargar posts de la ruta');
      }
      const data = await response.json();
      const postIds = new Set<string>();
      const postOrders = new Map<string, number>();
      
      (data.items || []).forEach((item: any) => {
        postIds.add(item.postId);
        postOrders.set(item.postId, item.order);
      });
      
      setRoutePosts(postIds);
      setRoutePostOrders(postOrders);
    } catch (error) {
      console.error('Error fetching route posts:', error);
      setRoutePosts(new Set());
      setRoutePostOrders(new Map());
    }
  };

  const handleTogglePublished = async (postId: string, currentStatus: boolean) => {
    try {
      const response = await fetch(`/api/posts/${postId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          published: !currentStatus,
        }),
      });

      if (!response.ok) {
        throw new Error('Error al actualizar el post');
      }

      // Actualizar estado local
      setPosts((prevPosts) =>
        prevPosts.map((post) =>
          post.id === postId
            ? { ...post, published: !currentStatus, publishedAt: !currentStatus ? new Date().toISOString() : post.publishedAt }
            : post
        )
      );
    } catch (error) {
      console.error('Error toggling published:', error);
      alert('Error al actualizar el estado del post');
    }
  };

  const handleDelete = async (postId: string, title: string) => {
    if (!confirm(`¿Estás seguro de que quieres eliminar el post "${title}"? Esta acción no se puede deshacer.`)) {
      return;
    }

    try {
      const response = await fetch(`/api/posts/${postId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Error al eliminar el post');
      }

      // Remover del estado local
      setPosts((prevPosts) => prevPosts.filter((post) => post.id !== postId));
    } catch (error) {
      console.error('Error deleting post:', error);
      alert('Error al eliminar el post');
    }
  };

  // Organizar posts por categoría y subcategoría
  const organizedData = useMemo(() => {
    const data: OrganizedData = {};
    const postsWithoutCategory: Post[] = [];

    posts.forEach((post) => {
      // Si el post no tiene categorías, agregarlo a posts sin categoría
      if (post.categories.length === 0) {
        postsWithoutCategory.push(post);
        return;
      }

      // Procesar cada categoría del post
      post.categories.forEach((category) => {
        if (!data[category.id]) {
          data[category.id] = {
            category,
            subcategories: {},
            postsWithoutSubcategory: [],
          };
        }

        // Si el post tiene subcategorías, organizarlas
        if (post.subcategories.length > 0) {
          post.subcategories.forEach((subcategory) => {
            // Solo procesar subcategorías que pertenecen a esta categoría
            if (subcategory.category.id === category.id) {
              if (!data[category.id].subcategories[subcategory.id]) {
                data[category.id].subcategories[subcategory.id] = {
                  subcategory,
                  posts: [],
                };
              }
              data[category.id].subcategories[subcategory.id].posts.push(post);
            }
          });

          // Si el post tiene subcategorías pero ninguna pertenece a esta categoría,
          // agregarlo a posts sin subcategoría de esta categoría
          const hasSubcategoryInCategory = post.subcategories.some(
            (sub) => sub.category.id === category.id
          );
          if (!hasSubcategoryInCategory) {
            data[category.id].postsWithoutSubcategory.push(post);
          }
        } else {
          // Post sin subcategorías en esta categoría
          data[category.id].postsWithoutSubcategory.push(post);
        }
      });
    });

    return { data, postsWithoutCategory };
  }, [posts]);

  // Obtener categorías únicas
  const categories = useMemo(() => {
    const categoryMap = new Map<string, { id: string; name: string; slug: string }>();
    posts.forEach((post) => {
      post.categories.forEach((cat) => {
        if (!categoryMap.has(cat.id)) {
          categoryMap.set(cat.id, cat);
        }
      });
    });
    return Array.from(categoryMap.values());
  }, [posts]);

  // Obtener subcategorías de la categoría seleccionada
  const subcategories = useMemo(() => {
    if (!selectedCategoryId || !organizedData.data[selectedCategoryId]) {
      return [];
    }
    return Object.values(organizedData.data[selectedCategoryId].subcategories).map(
      (item) => item.subcategory
    );
  }, [selectedCategoryId, organizedData]);

  // Organizar posts con sus asociados anidados
  const organizePostsWithAssociations = useMemo(() => {
    // Separar posts padres (sin parentPostId) de posts asociados (con parentPostId)
    const parentPosts: Post[] = [];
    const associatedPostsMap = new Map<string, Post[]>();
    
    posts.forEach((post) => {
      if (post.parentPostId) {
        // Es un post asociado
        if (!associatedPostsMap.has(post.parentPostId)) {
          associatedPostsMap.set(post.parentPostId, []);
        }
        associatedPostsMap.get(post.parentPostId)!.push(post);
      } else {
        // Es un post padre
        parentPosts.push(post);
      }
    });
    
    // Crear lista final con posts asociados anidados
    const organized: Post[] = [];
    parentPosts.forEach((parentPost) => {
      organized.push(parentPost);
      // Agregar posts asociados después del padre
      const associated = associatedPostsMap.get(parentPost.id) || [];
      organized.push(...associated);
    });
    
    return organized;
  }, [posts]);

  // Obtener posts a mostrar según la selección (solo posts padre, sin asociados)
  const postsToShow = useMemo(() => {
    let filteredPosts: Post[] = [];
    
    if (selectedSubcategoryId === 'no-subcategory' && selectedCategoryId && organizedData.data[selectedCategoryId]) {
      // Mostrar solo posts sin subcategoría de esta categoría
      filteredPosts = organizedData.data[selectedCategoryId].postsWithoutSubcategory;
    } else if (selectedSubcategoryId && selectedCategoryId && organizedData.data[selectedCategoryId]) {
      filteredPosts = organizedData.data[selectedCategoryId].subcategories[selectedSubcategoryId]?.posts || [];
    } else if (selectedCategoryId && organizedData.data[selectedCategoryId]) {
      // Mostrar todos los posts de la categoría (con y sin subcategoría)
      const categoryData = organizedData.data[selectedCategoryId];
      const postsWithSubcategory = Object.values(categoryData.subcategories).flatMap(
        (item) => item.posts
      );
      filteredPosts = [...postsWithSubcategory, ...categoryData.postsWithoutSubcategory];
    } else {
      // Si no hay selección, usar todos los posts organizados
      filteredPosts = organizePostsWithAssociations;
    }
    
    // Filtrar solo posts padre (sin parentPostId)
    let result = filteredPosts.filter((post) => !post.parentPostId);
    
    // Si hay una ruta seleccionada, filtrar por posts de esa ruta
    if (selectedRouteId && routePosts.size > 0) {
      result = result.filter((post) => routePosts.has(post.id));
      // Ordenar por el orden en la ruta
      result.sort((a, b) => {
        const orderA = routePostOrders.get(a.id) || 0;
        const orderB = routePostOrders.get(b.id) || 0;
        return orderA - orderB;
      });
    }
    
    return result;
  }, [selectedCategoryId, selectedSubcategoryId, selectedRouteId, routePosts, organizedData, organizePostsWithAssociations]);

  const handleCategoryClick = (categoryId: string) => {
    if (selectedCategoryId === categoryId) {
      setSelectedCategoryId(null);
      setSelectedSubcategoryId(null);
    } else {
      setSelectedCategoryId(categoryId);
      setSelectedSubcategoryId(null);
    }
  };

  const handleSubcategoryClick = (subcategoryId: string) => {
    if (selectedSubcategoryId === subcategoryId) {
      setSelectedSubcategoryId(null);
    } else {
      setSelectedSubcategoryId(subcategoryId);
    }
  };

  const toggleExpandPost = (postId: string) => {
    setExpandedPosts((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(postId)) {
        newSet.delete(postId);
      } else {
        newSet.add(postId);
      }
      return newSet;
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <p className="text-text-secondary">Cargando posts...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border p-4" style={{ borderColor: 'rgba(239, 68, 68, 0.5)', backgroundColor: 'rgba(239, 68, 68, 0.1)' }}>
        <p className="text-red-400">{error}</p>
      </div>
    );
  }

  return (
    <div className="flex gap-6">
      {/* Sidebar de Rutas */}
      <aside className="w-64 flex-shrink-0">
        <div className="sticky top-4 rounded-lg border p-4" style={{ borderColor: 'var(--border-glow)', backgroundColor: 'rgba(26, 26, 46, 0.3)' }}>
          <h2 className="text-lg font-semibold text-text-primary mb-4">Rutas</h2>
          {loadingRoutes ? (
            <div className="text-text-muted text-sm">Cargando rutas...</div>
          ) : routes.length === 0 ? (
            <div className="text-text-muted text-sm">No hay rutas disponibles</div>
          ) : (
            <div className="space-y-2">
              <button
                onClick={() => {
                  setSelectedRouteId(null);
                  setRoutePosts(new Set());
                }}
                className={`w-full text-left px-3 py-2 rounded border transition-colors text-sm ${
                  selectedRouteId === null
                    ? 'bg-star-cyan/20 text-star-cyan border-star-cyan'
                    : 'bg-space-primary text-text-secondary border-border-glow hover:bg-space-secondary'
                }`}
                style={selectedRouteId === null ? {} : { borderColor: 'var(--border-glow)' }}
              >
                Todas las rutas
              </button>
              {routes.map((route) => (
                <button
                  key={route.id}
                  onClick={() => setSelectedRouteId(route.id)}
                  className={`w-full text-left px-3 py-2 rounded border transition-colors text-sm ${
                    selectedRouteId === route.id
                      ? 'bg-star-cyan/20 text-star-cyan border-star-cyan'
                      : 'bg-space-primary text-text-secondary border-border-glow hover:bg-space-secondary'
                  }`}
                  style={selectedRouteId === route.id ? {} : { borderColor: 'var(--border-glow)' }}
                >
                  <div className="font-medium">{route.name}</div>
                  <div className="text-xs text-text-muted mt-1">{route.postCount} posts</div>
                </button>
              ))}
            </div>
          )}
        </div>
      </aside>

      {/* Contenido principal */}
      <div className="flex-1 min-w-0 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-text-primary">Posts</h1>
            <p className="mt-2 text-text-secondary">Gestiona todos tus artículos</p>
            {selectedRouteId && (
              <p className="mt-1 text-sm text-nebula-purple">
                Filtrando por ruta: {routes.find((r) => r.id === selectedRouteId)?.name}
              </p>
            )}
          </div>
          <Link
            href="/admin/posts/new"
            className="px-6 py-3 rounded-lg bg-star-cyan text-space-dark font-medium transition-all hover:bg-star-cyan/90 glow-cyan"
          >
            Nuevo Post
          </Link>
        </div>

      {/* Barra de Categorías */}
      {categories.length > 0 && (
        <div className="flex flex-wrap gap-2 p-4 rounded-lg border" style={{ borderColor: 'var(--border-glow)', backgroundColor: 'rgba(26, 26, 46, 0.3)' }}>
          <button
            onClick={() => {
              setSelectedCategoryId(null);
              setSelectedSubcategoryId(null);
            }}
            className={`px-4 py-2 rounded-lg border transition-colors text-sm font-medium ${
              selectedCategoryId === null
                ? 'bg-star-cyan text-space-dark border-star-cyan'
                : 'bg-space-primary text-text-secondary border-border-glow hover:bg-space-secondary'
            }`}
            style={selectedCategoryId === null ? {} : { borderColor: 'var(--border-glow)' }}
          >
            Todos ({posts.length})
          </button>
          {categories.map((category) => {
            const categoryPosts = organizedData.data[category.id] 
              ? Object.values(organizedData.data[category.id].subcategories).flatMap(item => item.posts).length +
                organizedData.data[category.id].postsWithoutSubcategory.length
              : 0;
            return (
              <button
                key={category.id}
                onClick={() => handleCategoryClick(category.id)}
                className={`px-4 py-2 rounded-lg border transition-colors text-sm font-medium ${
                  selectedCategoryId === category.id
                    ? 'bg-star-cyan text-space-dark border-star-cyan'
                    : 'bg-space-primary text-text-secondary border-border-glow hover:bg-space-secondary'
                }`}
                style={selectedCategoryId === category.id ? {} : { borderColor: 'var(--border-glow)' }}
              >
                {category.name} ({categoryPosts})
              </button>
            );
          })}
          {organizedData.postsWithoutCategory.length > 0 && (
            <button
              onClick={() => {
                setSelectedCategoryId('no-category');
                setSelectedSubcategoryId(null);
              }}
              className={`px-4 py-2 rounded-lg border transition-colors text-sm font-medium ${
                selectedCategoryId === 'no-category'
                  ? 'bg-star-cyan text-space-dark border-star-cyan'
                  : 'bg-space-primary text-text-secondary border-border-glow hover:bg-space-secondary'
              }`}
              style={selectedCategoryId === 'no-category' ? {} : { borderColor: 'var(--border-glow)' }}
            >
              Sin categoría ({organizedData.postsWithoutCategory.length})
            </button>
          )}
        </div>
      )}

      {/* Barra de Subcategorías */}
      {selectedCategoryId && selectedCategoryId !== 'no-category' && subcategories.length > 0 && (
        <div className="flex flex-wrap gap-2 p-4 rounded-lg border ml-6" style={{ borderColor: 'var(--border-glow)', backgroundColor: 'rgba(26, 26, 46, 0.2)' }}>
          <button
            onClick={() => setSelectedSubcategoryId(null)}
            className={`px-3 py-1.5 rounded border transition-colors text-xs font-medium ${
              selectedSubcategoryId === null
                ? 'bg-star-cyan/20 text-star-cyan border-star-cyan'
                : 'bg-space-primary text-text-secondary border-border-glow hover:bg-space-secondary'
            }`}
            style={selectedSubcategoryId === null ? {} : { borderColor: 'var(--border-glow)' }}
          >
            Todas
          </button>
          {subcategories.map((subcategory) => {
            const subcategoryPosts = organizedData.data[selectedCategoryId]?.subcategories[subcategory.id]?.posts.length || 0;
            return (
              <button
                key={subcategory.id}
                onClick={() => handleSubcategoryClick(subcategory.id)}
                className={`px-3 py-1.5 rounded border transition-colors text-xs font-medium ${
                  selectedSubcategoryId === subcategory.id
                    ? 'bg-star-cyan/20 text-star-cyan border-star-cyan'
                    : 'bg-space-primary text-text-secondary border-border-glow hover:bg-space-secondary'
                }`}
                style={selectedSubcategoryId === subcategory.id ? {} : { borderColor: 'var(--border-glow)' }}
              >
                {subcategory.name} ({subcategoryPosts})
              </button>
            );
          })}
          {organizedData.data[selectedCategoryId]?.postsWithoutSubcategory.length > 0 && (
            <button
              onClick={() => setSelectedSubcategoryId('no-subcategory')}
              className={`px-3 py-1.5 rounded border transition-colors text-xs font-medium ${
                selectedSubcategoryId === 'no-subcategory'
                  ? 'bg-star-cyan/20 text-star-cyan border-star-cyan'
                  : 'bg-space-primary text-text-secondary border-border-glow hover:bg-space-secondary'
              }`}
              style={selectedSubcategoryId === 'no-subcategory' ? {} : { borderColor: 'var(--border-glow)' }}
            >
              Sin subcategoría ({organizedData.data[selectedCategoryId]?.postsWithoutSubcategory.length || 0})
            </button>
          )}
        </div>
      )}

      {/* Tabla de Posts */}
      {(selectedCategoryId === 'no-category' ? organizedData.postsWithoutCategory : postsToShow).length > 0 ? (
        <div className="rounded-lg border overflow-hidden" style={{ borderColor: 'var(--border-glow)' }}>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-space-primary/50">
                <tr>
                  {selectedRouteId && (
                    <th className="px-6 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">
                      Orden
                    </th>
                  )}
                  <th className="px-6 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">
                    Título
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">
                    Estado
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">
                    Tags
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-text-secondary uppercase tracking-wider">
                    Actualizado
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-text-secondary uppercase tracking-wider">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border-glow)' }}>
                {(selectedCategoryId === 'no-category' ? organizedData.postsWithoutCategory.filter((p) => !p.parentPostId) : postsToShow).map((post) => {
                  const hasAssociatedPosts = post.associatedPosts && post.associatedPosts.length > 0;
                  const isExpanded = expandedPosts.has(post.id);
                  
                  return (
                    <Fragment key={post.id}>
                      {/* Post padre */}
                      <tr className="hover:bg-space-primary/30 transition-colors">
                        {selectedRouteId && (
                          <td className="px-6 py-4">
                            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-star-cyan/20 text-star-cyan font-semibold text-sm">
                              {routePostOrders.get(post.id) || '-'}
                            </div>
                          </td>
                        )}
                        <td className="px-6 py-4">
                          <div className="flex items-start gap-2">
                            {hasAssociatedPosts && (
                              <button
                                onClick={() => toggleExpandPost(post.id)}
                                className="mt-1 text-text-muted hover:text-star-cyan transition-colors flex-shrink-0"
                                title={isExpanded ? 'Colapsar posts asociados' : 'Expandir posts asociados'}
                              >
                                <span className={`inline-block transform transition-transform ${isExpanded ? 'rotate-90' : ''}`}>
                                  ▶
                                </span>
                              </button>
                            )}
                            <div className="flex-1">
                              <Link
                                href={`/admin/posts/${post.id}`}
                                className="font-medium hover:text-star-cyan transition-colors text-text-primary"
                              >
                                {post.title}
                              </Link>
                              {post.excerpt && (
                                <p className="text-sm text-text-muted mt-1 line-clamp-1">{post.excerpt}</p>
                              )}
                              {hasAssociatedPosts && (
                                <p className="text-xs text-nebula-purple mt-1">
                                  {post.associatedPosts.length} {post.associatedPosts.length === 1 ? 'post asociado' : 'posts asociados'}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            post.published
                              ? 'bg-star-cyan/20 text-star-cyan'
                              : 'bg-star-gold/20 text-star-gold'
                          }`}
                        >
                          {post.published ? 'Publicado' : 'Borrador'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1">
                          {post.tags.length > 0 ? (
                            post.tags.slice(0, 3).map((tag) => (
                              <span
                                key={tag.id}
                                className="inline-flex items-center px-2 py-1 rounded text-xs border"
                                style={{
                                  borderColor: 'var(--border-glow)',
                                  color: 'var(--star-cyan)',
                                }}
                              >
                                {tag.name}
                              </span>
                            ))
                          ) : (
                            <span className="text-text-muted text-xs">Sin tags</span>
                          )}
                          {post.tags.length > 3 && (
                            <span className="text-text-muted text-xs">+{post.tags.length - 3}</span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-text-muted">
                        {new Date(post.updatedAt).toLocaleDateString('es-ES', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/admin/posts/${post.id}`}
                            className="px-3 py-1.5 text-sm rounded border transition-colors hover:bg-space-secondary text-text-secondary hover:text-star-cyan"
                            style={{ borderColor: 'var(--border-glow)' }}
                          >
                            Editar
                          </Link>
                          <button
                            onClick={() => handleTogglePublished(post.id, post.published)}
                            className={`px-3 py-1.5 text-sm rounded border transition-colors ${
                              post.published
                                ? 'border-star-gold/50 text-star-gold hover:bg-star-gold/10'
                                : 'border-star-cyan/50 text-star-cyan hover:bg-star-cyan/10'
                            }`}
                          >
                            {post.published ? 'Despublicar' : 'Publicar'}
                          </button>
                          <button
                            onClick={() => handleDelete(post.id, post.title)}
                            className="px-3 py-1.5 text-sm rounded border transition-colors hover:bg-red-500/10 text-red-400 border-red-500/50 hover:border-red-500"
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                    {/* Posts asociados (solo si está expandido) */}
                    {isExpanded && hasAssociatedPosts && post.associatedPosts.map((associatedPost) => {
                      // Buscar el post completo en la lista de posts para obtener todos los datos
                      const fullAssociatedPost = posts.find((p) => p.id === associatedPost.id);
                      if (!fullAssociatedPost) return null;
                      
                      return (
                        <tr key={`associated-${fullAssociatedPost.id}`} className="hover:bg-space-primary/30 transition-colors bg-space-primary/10">
                          {selectedRouteId && (
                            <td className="px-6 py-4">
                              {/* Los posts asociados no tienen orden en la ruta */}
                            </td>
                          )}
                          <td className="px-6 py-4">
                            <div className="pl-6 border-l-2" style={{ borderColor: 'var(--nebula-purple)' }}>
                              <span className="text-xs text-nebula-purple font-medium mb-1 block">↳ Post asociado</span>
                              <Link
                                href={`/admin/posts/${fullAssociatedPost.id}`}
                                className="font-medium hover:text-star-cyan transition-colors text-text-secondary"
                              >
                                {fullAssociatedPost.title}
                              </Link>
                              {fullAssociatedPost.excerpt && (
                                <p className="text-sm text-text-muted mt-1 line-clamp-1">{fullAssociatedPost.excerpt}</p>
                              )}
                              {fullAssociatedPost.parentPost && (
                                <p className="text-xs text-text-muted mt-1">
                                  De: <Link href={`/admin/posts/${fullAssociatedPost.parentPost.id}`} className="text-nebula-purple hover:text-nebula-purple/80">{fullAssociatedPost.parentPost.title}</Link>
                                </p>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                fullAssociatedPost.published
                                  ? 'bg-star-cyan/20 text-star-cyan'
                                  : 'bg-star-gold/20 text-star-gold'
                              }`}
                            >
                              {fullAssociatedPost.published ? 'Publicado' : 'Borrador'}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-wrap gap-1">
                              {fullAssociatedPost.tags.length > 0 ? (
                                fullAssociatedPost.tags.slice(0, 3).map((tag) => (
                                  <span
                                    key={tag.id}
                                    className="inline-flex items-center px-2 py-1 rounded text-xs border"
                                    style={{
                                      borderColor: 'var(--border-glow)',
                                      color: 'var(--star-cyan)',
                                    }}
                                  >
                                    {tag.name}
                                  </span>
                                ))
                              ) : (
                                <span className="text-text-muted text-xs">Sin tags</span>
                              )}
                              {fullAssociatedPost.tags.length > 3 && (
                                <span className="text-text-muted text-xs">+{fullAssociatedPost.tags.length - 3}</span>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sm text-text-muted">
                            {new Date(fullAssociatedPost.updatedAt).toLocaleDateString('es-ES', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                            })}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Link
                                href={`/admin/posts/${fullAssociatedPost.id}`}
                                className="px-3 py-1.5 text-sm rounded border transition-colors hover:bg-space-secondary text-text-secondary hover:text-star-cyan"
                                style={{ borderColor: 'var(--border-glow)' }}
                              >
                                Editar
                              </Link>
                              <button
                                onClick={() => handleTogglePublished(fullAssociatedPost.id, fullAssociatedPost.published)}
                                className={`px-3 py-1.5 text-sm rounded border transition-colors ${
                                  fullAssociatedPost.published
                                    ? 'border-star-gold/50 text-star-gold hover:bg-star-gold/10'
                                    : 'border-star-cyan/50 text-star-cyan hover:bg-star-cyan/10'
                                }`}
                              >
                                {fullAssociatedPost.published ? 'Despublicar' : 'Publicar'}
                              </button>
                              <button
                                onClick={() => handleDelete(fullAssociatedPost.id, fullAssociatedPost.title)}
                                className="px-3 py-1.5 text-sm rounded border transition-colors hover:bg-red-500/10 text-red-400 border-red-500/50 hover:border-red-500"
                              >
                                Eliminar
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="rounded-lg border p-12 text-center" style={{ borderColor: 'var(--border-glow)' }}>
          <p className="text-xl text-text-secondary mb-2">
            {selectedCategoryId || selectedSubcategoryId 
              ? 'No hay posts en esta selección' 
              : 'No hay posts aún'}
          </p>
          <p className="text-text-muted mb-6">
            {selectedCategoryId || selectedSubcategoryId
              ? 'Intenta seleccionar otra categoría o subcategoría'
              : 'Crea tu primer post para comenzar'}
          </p>
          {!(selectedCategoryId || selectedSubcategoryId) && (
            <Link
              href="/admin/posts/new"
              className="inline-flex items-center px-6 py-3 rounded-lg bg-star-cyan text-space-dark font-medium transition-all hover:bg-star-cyan/90 glow-cyan"
            >
              Crear Primer Post
            </Link>
          )}
        </div>
      )}
      </div>
    </div>
  );
}

