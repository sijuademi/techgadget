import { useNavigate } from "react-router-dom";
import { faUser } from "@fortawesome/free-regular-svg-icons";
import FontAwesome from "./FontAwesome";
import Button from "./Button";
import { useAuth } from "../context/AuthContext";

function Login() {
  const { isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  async function handleAuthClick() {
    if (isAuthenticated) {
      await logout();
      navigate("/");
    } else {
      navigate("/login");
    }
  }

  return (
    <Button
      type="button"
      className="md:text-md focus: hover flex space-x-1 rounded-lg bg-blue-500 p-3 capitalize tracking-wide text-blue-100 lg:text-2xl"
      onClick={handleAuthClick}
    >
      <FontAwesome icon={faUser} size="s" />
      <span>{isAuthenticated ? "logout" : "login"}</span>
    </Button>
  );
}

export default Login;
