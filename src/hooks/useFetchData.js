import { useEffect, useState } from "react";
import { getCategories, getProducts } from "../services/productService";

// Pass the 'key' you want (e.g., 'products' or 'categories')
export const useFetchData = (key) => {
  const [data, setData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    const loadData = async () => {
      setIsLoading(true);
      setError(null);

      try {
        let result;
        if (key === "products") {
          result = await getProducts({}, { signal: controller.signal });
        } else if (key === "categories") {
          result = await getCategories({ signal: controller.signal });
        } else {
          throw new Error(`Data for key "${key}" not found.`);
        }

        if (!controller.signal.aborted) {
          setData(result);
        }
      } catch (err) {
        if (err.name === "AbortError" || controller.signal.aborted) {
          return;
        }
        setError(err.message || "Failed to load data.");
        setData([]);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    loadData();

    return () => {
      controller.abort();
    };
  }, [key]);

  return { data, isLoading, error };
};
