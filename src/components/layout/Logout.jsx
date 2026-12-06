import { useNavigate } from "react-router-dom";
import { authService } from "../../api/backend";
import { useSession } from "../../hooks/useSession";
import { useMutation } from "../../hooks/useMutation";
import Button from "../common/Button";

const Logout = ({ className = "" }) => {
  const navigate = useNavigate();
  const { signOut } = useSession();
  // signOut() also clears every user-scoped cache entry.
  const { mutate: logoutHandler, isPending } = useMutation(() => authService.logout(), {
    onSuccess: () => {
      signOut();
      navigate("/login");
    },
  });

  return (
    <Button variant="outline" onClick={() => logoutHandler()} className={className} title="Logout" disabled={isPending}>
      <i className="ri-logout-box-r-line"></i>
      Logout
    </Button>
  );
};

export default Logout;
