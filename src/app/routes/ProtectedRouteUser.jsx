import { Navigate, useLocation } from "react-router-dom";
import useAuth from "@/features/auth/hooks/useAuth.jsx";
import LoadingSpinner from "@/shared/components/LoadingSpinner.jsx";


const ProtectedRouteUser = ({ children }) => {
    const { user, loading } = useAuth();
    const location = useLocation();

    if (loading) return (
        <div className="flex min-h-screen items-center justify-center">
            <LoadingSpinner size="lg" label="Checking your account" />
        </div>
    );

    if (!user) {
        return <Navigate to="/" state={{ from: location }} replace />;
    }

    return children;
};

export default ProtectedRouteUser;