// src/context/AuthContext.tsx
import React, { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { authorizedAxios } from "../axios/authorizedAxios";

type User = {
  id: number;
  name: string;
  email: string;
  role?: string;
};

type AuthContextType = {
  user: User | null;
  login: (jwtToken: string, userData?: User) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);

  // On mount, check token and fetch user
  useEffect(() => {
    const token = localStorage.getItem("jwtToken");
    if (token) {
      authorizedAxios
        .get<User>("/users/me")
        .then((res) => setUser(res.data))
        .catch(() => {
          localStorage.removeItem("jwtToken");
          setUser(null);
        });
    }
  }, []);

  const login = (jwtToken: string, userData?: User) => {
    localStorage.setItem("jwtToken", jwtToken);
    if (userData) {
      setUser(userData);
    } else {
      // if userData not passed, fetch it from backend
      authorizedAxios
        .get<User>("/users/me")
        .then((res) => setUser(res.data))
        .catch(() => setUser(null));
    }
  };

  const logout = () => {
    localStorage.removeItem("jwtToken");
    setUser(null);
    // Navigation will be handled by the component using the logout function
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
