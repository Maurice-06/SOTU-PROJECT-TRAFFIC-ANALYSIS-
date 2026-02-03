import { useMemo, useCallback, useRef, useEffect, useState } from "react";

// Debouncing hook personnalisé (version simplifiée sans dépendance externe)
export function useDebounce<T extends (...args: any[]) => any>(
  callback: T,
  delay: number = 300
): T {
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  return useCallback(
    ((...args: any[]) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      timeoutRef.current = setTimeout(() => {
        callback(...args);
      }, delay);
    }) as T,
    [callback, delay]
  );
}

// Hook pour le lazy loading avec Intersection Observer
export function useLazyLoad<T>(
  items: T[],
  options: {
    threshold?: number;
    rootMargin?: string;
    pageSize?: number;
  } = {}
) {
  const { threshold = 0.1, rootMargin = "100px", pageSize = 20 } = options;
  const [visibleItems, setVisibleItems] = useState<T[]>(items.slice(0, pageSize));
  const [isLoading, setIsLoading] = useState(false);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (observerRef.current) {
      observerRef.current.disconnect();
    }

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && visibleItems.length < items.length) {
          setIsLoading(true);
          setTimeout(() => {
            setVisibleItems((prev) => [
              ...prev,
              ...items.slice(prev.length, prev.length + pageSize),
            ]);
            setIsLoading(false);
          }, 100);
        }
      },
      { threshold, rootMargin }
    );

    if (loadMoreRef.current) {
      observerRef.current.observe(loadMoreRef.current);
    }

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [items, visibleItems.length, threshold, rootMargin, pageSize]);

  return {
    visibleItems,
    isLoading,
    loadMoreRef,
    hasMore: visibleItems.length < items.length,
  };
}

// Cache intelligent avec TTL
class SmartCache {
  private cache: Map<string, { data: any; timestamp: number; ttl: number }> = new Map();

  set(key: string, data: any, ttl: number = 5 * 60 * 1000) {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl,
    });
  }

  get(key: string): any | null {
    const entry = this.cache.get(key);
    if (!entry) return null;

    if (Date.now() - entry.timestamp > entry.ttl) {
      this.cache.delete(key);
      return null;
    }

    return entry.data;
  }

  clear() {
    this.cache.clear();
  }

  // Nettoyer les entrées expirées
  cleanup() {
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > entry.ttl) {
        this.cache.delete(key);
      }
    }
  }
}

export const smartCache = new SmartCache();

// Nettoyer le cache toutes les minutes
if (typeof window !== "undefined") {
  setInterval(() => {
    smartCache.cleanup();
  }, 60 * 1000);
}

// Hook pour le prefetching
export function usePrefetch<T>(
  fetchFn: () => Promise<T>,
  key: string,
  options: { enabled?: boolean; staleTime?: number } = {}
) {
  const { enabled = true, staleTime = 5 * 60 * 1000 } = options;

  useEffect(() => {
    if (!enabled) return;

    // Vérifier le cache d'abord
    const cached = smartCache.get(key);
    if (cached) return;

    // Prefetch en arrière-plan
    fetchFn().then((data) => {
      smartCache.set(key, data, staleTime);
    });
  }, [enabled, key, staleTime, fetchFn]);
}

// Hook pour la virtualisation (utilise @tanstack/react-virtual)
export function useVirtualizedList<T>(
  items: T[],
  options: {
    estimateSize?: (index: number) => number;
    overscan?: number;
  } = {}
) {
  const { estimateSize = () => 50, overscan = 5 } = options;

  // Cette fonction sera utilisée avec @tanstack/react-virtual
  // Pour l'instant, retournons une version simplifiée
  return useMemo(() => {
    return {
      items,
      totalSize: items.length * estimateSize(0),
      overscan,
    };
  }, [items, estimateSize, overscan]);
}

// Compression simple pour localStorage
export function compressData(data: any): string {
  try {
    const json = JSON.stringify(data);
    // Compression basique (peut être améliorée avec une vraie compression)
    return btoa(json);
  } catch {
    return "";
  }
}

export function decompressData(compressed: string): any {
  try {
    const json = atob(compressed);
    return JSON.parse(json);
  } catch {
    return null;
  }
}

// Hook pour les mises à jour incrémentielles
export function useIncrementalUpdate<T>(
  initialData: T[],
  updateFn: (newItems: T[]) => T[]
) {
  const [data, setData] = useState<T[]>(initialData);

  const update = useCallback(
    (newItems: T[]) => {
      setData((prev) => {
        const updated = updateFn(newItems);
        // Fusionner intelligemment avec les données existantes
        return [...prev, ...updated].slice(-1000); // Garder les 1000 derniers
      });
    },
    [updateFn]
  );

  return { data, update };
}
