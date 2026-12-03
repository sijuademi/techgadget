import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
} from "react";
import * as authService from "../services/authService";

const AuthContext = createContext();

const initialState = {
  user: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,
};

function reducer(state, action) {
  switch (action.type) {
    case "auth/loading":
      return { ...state, isLoading: true, error: null };
    case "auth/authenticated":
      return {
        ...state,
        user: action.payload,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      };
    case "auth/unauthenticated":
      return {
        ...state,
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: action.payload || null,
      };
    case "auth/error":
      return { ...state, isLoading: false, error: action.payload };
    case "auth/clearError":
      return { ...state, error: null };
    default:
      throw new Error(`Unknown Auth action: ${action.type}`);
  }
}

function AuthProvider({ children }) {
  const [{ user, isAuthenticated, isLoading, error }, dispatch] = useReducer(
    reducer,
    initialState,
  );

  useEffect(() => {
    const controller = new AbortController();

    async function checkSession() {
      try {
        const result = await authService.getMe({ signal: controller.signal });
        if (!controller.signal.aborted) {
          dispatch({ type: "auth/authenticated", payload: result.user || result });
        }
      } catch (err) {
        if (err.name === "AbortError" || controller.signal.aborted) return;
        dispatch({ type: "auth/unauthenticated", payload: null });
      }
    }

    checkSession();
    return () => controller.abort();
  }, []);

  const login = useCallback(async (email, password) => {
    dispatch({ type: "auth/loading" });
    try {
      const result = await authService.login({ email, password });
      const userProfile = result.user || result;
      dispatch({ type: "auth/authenticated", payload: userProfile });
      return userProfile;
    } catch (err) {
      dispatch({
        type: "auth/error",
        payload: err.message || "Sign-in failed.",
      });
      throw err;
    }
  }, []);

  const register = useCallback(async (details) => {
    dispatch({ type: "auth/loading" });
    try {
      const result = await authService.register(details);
      const userProfile = result.user || result;
      dispatch({ type: "auth/authenticated", payload: userProfile });
      return userProfile;
    } catch (err) {
      dispatch({
        type: "auth/error",
        payload: err.message || "Registration failed.",
      });
      throw err;
    }
  }, []);

  const loginWithGoogle = useCallback(async (credential) => {
    dispatch({ type: "auth/loading" });
    try {
      const result = await authService.loginWithGoogle(credential);
      const userProfile = result.user || result;
      dispatch({ type: "auth/authenticated", payload: userProfile });
      return userProfile;
    } catch (err) {
      dispatch({
        type: "auth/error",
        payload: err.message || "Google sign-in failed.",
      });
      throw err;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      dispatch({ type: "auth/unauthenticated", payload: null });
    }
  }, []);

  const clearError = useCallback(() => {
    dispatch({ type: "auth/clearError" });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoading,
        error,
        login,
        register,
        loginWithGoogle,
        logout,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined)
    throw new Error("Context was used outside of provider");
  return context;
}

// eslint-disable-next-line react-refresh/only-export-components
export { AuthProvider, useAuth };
