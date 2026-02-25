import React, { createContext, useContext, useState, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter, useSegments } from "expo-router";

type Role = "farmer" | "officer" | null;

interface AuthContextType {
    token: string | null;
    role: Role;
    isLoading: boolean;
    login: (token: string, role: Role) => Promise<void>;
    logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [token, setToken] = useState<string | null>(null);
    const [role, setRole] = useState<Role>(null);
    const [isLoading, setIsLoading] = useState(true);

    const segments = useSegments();
    const router = useRouter();

    useEffect(() => {
        loadStorageData();
    }, []);

    useEffect(() => {
        if (isLoading) return;

        const inAuthGroup = segments[0] === "(auth)";

        if (!token && !inAuthGroup) {
            // Redirect to login if not authenticated
            router.replace("/(auth)/login");
        } else if (token && inAuthGroup) {
            // Redirect to dashboard if authenticated
            if (role === "farmer") {
                router.replace("/(farmer)");
            } else if (role === "officer") {
                router.replace("/(officer)");
            }
        }
    }, [token, role, isLoading, segments]);

    async function loadStorageData() {
        try {
            const [storedToken, storedRole] = await Promise.all([
                AsyncStorage.getItem("token"),
                AsyncStorage.getItem("role"),
            ]);

            if (storedToken) setToken(storedToken);
            if (storedRole) setRole(storedRole as Role);
        } catch (e) {
            console.error("Failed to load auth data", e);
        } finally {
            setIsLoading(false);
        }
    }

    async function login(newToken: string, newRole: Role) {
        setToken(newToken);
        setRole(newRole);
        await Promise.all([
            AsyncStorage.setItem("token", newToken),
            AsyncStorage.setItem("role", newRole || ""),
        ]);
    }

    async function logout() {
        setToken(null);
        setRole(null);
        await Promise.all([
            AsyncStorage.removeItem("token"),
            AsyncStorage.removeItem("role"),
        ]);
        router.replace("/(auth)/login");
    }

    return (
        <AuthContext.Provider value={{ token, role, isLoading, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
};
