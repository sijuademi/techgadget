import { apiRequest } from "./apiClient";

let fallbackCache = null;

async function loadFallbackProducts(signal) {
  if (fallbackCache) return fallbackCache;
  const res = await fetch("/fallback-products.json", { signal });
  if (!res.ok) {
    throw new Error("Unable to load product catalog.");
  }
  const data = await res.json();
  fallbackCache = Array.isArray(data?.products) ? data.products : [];
  return fallbackCache;
}

export async function getProducts(params = {}, options = {}) {
  const searchParams = new URLSearchParams();

  if (params.category) {
    searchParams.set("category", params.category);
  }
  if (params.search) {
    searchParams.set("search", params.search);
  }

  const queryString = searchParams.toString();
  const endpoint = queryString ? `/products?${queryString}` : "/products";

  try {
    const payload = await apiRequest(endpoint, options);
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload?.data)) return payload.data;
    if (Array.isArray(payload?.products)) return payload.products;
    return [];
  } catch (err) {
    if (err.name === "AbortError") throw err;
    let items = await loadFallbackProducts(options.signal);
    if (params.category) {
      items = items.filter(
        (p) => p.category.toLowerCase() === params.category.toLowerCase(),
      );
    }
    if (params.search) {
      const q = params.search.toLowerCase();
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q),
      );
    }
    return items;
  }
}

export async function getProductById(id, options = {}) {
  try {
    const payload = await apiRequest(
      `/products/${encodeURIComponent(id)}`,
      options,
    );
    return payload?.data || payload?.product || payload;
  } catch (err) {
    if (err.name === "AbortError") throw err;
    const items = await loadFallbackProducts(options.signal);
    const match = items.find((p) => String(p.id) === String(id));
    if (!match) throw err;
    return match;
  }
}

export async function getCategories(options = {}) {
  try {
    const payload = await apiRequest("/categories", options);
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload?.data)) return payload.data;
    if (Array.isArray(payload?.categories)) return payload.categories;
    return [];
  } catch (err) {
    if (err.name === "AbortError") throw err;
    const items = await loadFallbackProducts(options.signal);
    return [...new Set(items.map((p) => p.category))];
  }
}
