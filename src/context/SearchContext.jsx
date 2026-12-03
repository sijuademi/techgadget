import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useFetchData } from "../hooks/useFetchData";

const SearchContext = createContext();

export function SearchProvider({ children }) {
  const [query, setQuery] = useState("");
  const [searchedProducts, setSearchedProducts] = useState([]);
  const navigate = useNavigate();
  const location = useLocation();

  const { data: products = [] } = useFetchData("products");

  const search = useCallback(() => {
    if (location.pathname !== "/") {
      navigate("/");
    }

    const searched = products.filter((product) =>
      product.name.toLowerCase().includes(query.toLowerCase()),
    );

    setSearchedProducts([...searched]);
    setQuery("");
  }, [location.pathname, navigate, products, query]);

  useEffect(() => {
    function handleSearch(event) {
      if (event.key === "Enter") {
        event.preventDefault();
        search();
      }
    }

    window.addEventListener("keydown", handleSearch);

    return function () {
      window.removeEventListener("keydown", handleSearch);
    };
  }, [search]);

  function clearSearch() {
    setSearchedProducts([]);
    setQuery("");
  }

  function handleSearchClick() {
    search();
  }

  return (
    <SearchContext.Provider
      value={{
        query,
        setQuery,
        searchedProducts,
        clearSearch,
        handleSearchClick,
      }}
    >
      {children}
    </SearchContext.Provider>
  );
}

export function useSearch() {
  const context = useContext(SearchContext);
  if (!context) {
    throw new Error("Search context was used outside of provider");
  }
  return context;
}
