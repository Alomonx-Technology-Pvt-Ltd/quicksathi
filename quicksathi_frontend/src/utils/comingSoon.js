import { useEffect, useRef, useState } from "react";
import api, { getCached } from "../config/api";

let inflightCategoriesPromise = null;

function extractCategoryList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

/**
 * Fetch public categories using the shared GET cache and deduped in-flight request.
 */
export async function fetchPublicCategories() {
  const cached = getCached("/categories");
  if (cached) return extractCategoryList(cached);

  if (!inflightCategoriesPromise) {
    inflightCategoriesPromise = api
      .get("/categories")
      .then((res) => extractCategoryList(res.data))
      .catch(() => [])
      .finally(() => {
        inflightCategoriesPromise = null;
      });
  }
  return inflightCategoriesPromise;
}

/**
 * Match a backend category record by exact vertical, ID/name, or fallback keywords.
 */
export function findCategoryRecord(categories = [], { vertical, id, name, matchKeywords = [] } = {}) {
  if (!Array.isArray(categories) || categories.length === 0) return null;

  if (vertical) {
    const targetVertical = String(vertical).toUpperCase();
    const byVertical = categories.find(
      (c) => String(c?.vertical || "").toUpperCase() === targetVertical
    );
    if (byVertical) return byVertical;
  }

  if (id) {
    const targetId = String(id);
    const byId = categories.find(
      (c) => String(c?._id || c?.id || "") === targetId
    );
    if (byId) return byId;
  }

  if (name) {
    const targetName = String(name).trim().toLowerCase();
    const byName = categories.find(
      (c) => String(c?.name || "").trim().toLowerCase() === targetName
    );
    if (byName) return byName;
  }

  if (matchKeywords.length > 0) {
    return (
      categories.find((c) => {
        const catName = String(c?.name || "").toLowerCase();
        const catVert = String(c?.vertical || "").toLowerCase();
        return matchKeywords.some(
          (kw) => catName.includes(kw) || catVert.includes(kw)
        );
      }) || null
    );
  }

  return null;
}

/**
 * Resolve whether a category is currently Coming Soon (admin toggle overrides default).
 */
export function isCategoryComingSoon(categories, matcher, defaultComingSoon = false) {
  const matched = findCategoryRecord(categories, matcher);
  if (matched) return Boolean(matched.comingSoon);
  return Boolean(defaultComingSoon);
}

/**
 * Resolve category list from an optional prop or shared /categories endpoint.
 */
export function usePublicCategories(propCategories) {
  const hasPropList = Array.isArray(propCategories) && propCategories.length > 0;
  const [fetched, setFetched] = useState(() =>
    extractCategoryList(getCached("/categories"))
  );

  useEffect(() => {
    if (hasPropList) return;
    let cancelled = false;
    fetchPublicCategories().then((list) => {
      if (!cancelled) setFetched(list);
    });
    return () => {
      cancelled = true;
    };
  }, [hasPropList]);

  return hasPropList ? propCategories : fetched;
}

/**
 * Check Coming Soon state for a vertical (used on direct category pages).
 */
export function useVerticalComingSoon(vertical, propCategory = null) {
  const [fetchedCategory, setFetchedCategory] = useState(() => {
    const cached = extractCategoryList(getCached("/categories"));
    return findCategoryRecord(cached, { vertical });
  });
  const [loading, setLoading] = useState(() => !propCategory);

  useEffect(() => {
    if (propCategory) return;
    let cancelled = false;
    fetchPublicCategories().then((list) => {
      if (cancelled) return;
      setFetchedCategory(findCategoryRecord(list, { vertical }));
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [vertical, propCategory]);

  const category = propCategory || fetchedCategory;
  return {
    category,
    comingSoon: Boolean(category?.comingSoon),
    loading: propCategory ? false : loading,
  };
}

/**
 * Guard global open-*-modal events so Coming Soon verticals cannot open modals.
 */
export function useGuardedModalOpen(vertical, eventNames, onOpen) {
  const onOpenRef = useRef(onOpen);
  useEffect(() => {
    onOpenRef.current = onOpen;
  }, [onOpen]);

  useEffect(() => {
    const names = Array.isArray(eventNames) ? eventNames : [eventNames];
    const handler = async (event) => {
      const categories = await fetchPublicCategories();
      if (isCategoryComingSoon(categories, { vertical }, false)) return;
      onOpenRef.current?.(event);
    };
    names.forEach((name) => window.addEventListener(name, handler));
    return () => {
      names.forEach((name) => window.removeEventListener(name, handler));
    };
  }, [vertical, eventNames]);
}
