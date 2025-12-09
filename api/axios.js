import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { DeviceEventEmitter } from 'react-native';

const api = axios.create({
    baseURL: "https://emsx-luigi.onrender.com/api",
    headers: {
        "Content-Type": "application/json",
    },
});

api.interceptors.request.use(async (config) => {
    const token = await AsyncStorage.getItem("token");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

api.interceptors.response.use(
    response => response,
    async error => {
        console.error("API Error:", error.config?.url, error.message);

        if (error.response?.status === 403) {
            // Emit event to trigger logout in AuthContext
            DeviceEventEmitter.emit('auth:logout');
        }

        return Promise.reject(error);
    }
);

export default api;
