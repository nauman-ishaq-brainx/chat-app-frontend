import { Navigate } from "react-router-dom";
import { type ReactNode } from "react";

export default function UnprotectedRoute({ children }: { children: ReactNode }) {
    const token = localStorage.getItem("jwtToken");

    if (token) {
        return <Navigate to="/dashboard" replace />;
    }

    return children;
}
