import { AuthProvider } from "./AuthContext";
import { FilterProvider } from "./FilterContext";
import { GrowthProvider } from "./GrowthContext";
import { SearchProvider } from "./SearchContext";

function AppProviders({ children }) {
  return (
    <GrowthProvider>
      <AuthProvider>
        <FilterProvider>
          <SearchProvider>{children}</SearchProvider>
        </FilterProvider>
      </AuthProvider>
    </GrowthProvider>
  );
}

export default AppProviders;
