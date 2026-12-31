import { Navigate } from "react-router-dom";
import useAuth from "@/features/auth/hooks/useAuth.jsx";
import LoadingSpinner from "@/shared/components/LoadingSpinner.jsx";


const ProtectedRouteAdmin = ({ children }) => {
    const { user, loading } = useAuth();

    if (loading) return (
        <div className="flex min-h-screen items-center justify-center">
            <LoadingSpinner size="lg" label="Checking your account" />
        </div>
    );

    if (!user || (user?.role !== "ADMIN" && user?.role !== "SUPER_ADMIN")) {
        return <Navigate to="/" replace />;
    }

    return children;
};


export default ProtectedRouteAdmin;