import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from "expo-router";
import { createContext, useContext, useEffect, useState } from "react";
import { DeviceEventEmitter } from 'react-native';
import api from "../api/axios";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const checkAuth = async () => {
            try {
                const storedToken = await AsyncStorage.getItem("token");
                const storedUser = await AsyncStorage.getItem("user");

                if (storedToken) {
                    api.defaults.headers.common["Authorization"] = `Bearer ${storedToken}`;
                    setToken(storedToken);

                    if (storedUser) {
                        setUser(JSON.parse(storedUser));
                    }
                }
            } catch (err) {
                console.warn("Session restore failed:", err);
                await logout();
            } finally {
                setLoading(false);
                const currentToken = await AsyncStorage.getItem("token");
                if (!currentToken) {
                    router.replace("/(auth)/login");
                }
            }
        };

        checkAuth();

        const subscription = DeviceEventEmitter.addListener('auth:logout', () => {
            logout();
        });

        return () => {
            subscription.remove();
        };
    }, []);

    const login = async (newToken, userData = null) => {
        try {
            await AsyncStorage.setItem("token", newToken);
            api.defaults.headers.common["Authorization"] = `Bearer ${newToken}`;
            setToken(newToken);

            if (userData) {
                setUser(userData);
                await AsyncStorage.setItem("user", JSON.stringify(userData));
            }

            router.replace("/(tabs)");
        } catch (err) {
            console.error("Login error:", err);
        }
    };

    const logout = async () => {
        try {
            await AsyncStorage.removeItem("token");
            await AsyncStorage.removeItem("user");
            delete api.defaults.headers.common["Authorization"];
            setUser(null);
            setToken(null);
            router.replace("/(auth)/login");
        } catch (e) {
            console.error(e);
        }
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                token,
                loading,
                isAuthenticated: !!token,
                login,
                logout,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
