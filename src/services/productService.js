import { apiRequest } from "./apiClient";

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

  const payload = await apiRequest(endpoint, options);
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.products)) return payload.products;
  return [];
}

export async function getProductById(id, options = {}) {
  const payload = await apiRequest(`/products/${encodeURIComponent(id)}`, options);
  return payload?.data || payload?.product || payload;
}

export async function getCategories(options = {}) {
  const payload = await apiRequest("/categories", options);
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.categories)) return payload.categories;
  return [];
}
