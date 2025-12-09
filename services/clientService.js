import api from "../api/axios";

const CLIENTS_URL = "/clientes";

export const getAllClients = async () => {
    try {
        const response = await api.get(CLIENTS_URL);
        if (response.data && response.data.data !== undefined) {
            return response.data.data;
        }
        return response.data || [];
    } catch (error) {
        console.error("Error en getAllClients:", error);
        throw error;
    }
};

export const getClientById = async (id) => {
    const response = await api.get(`${CLIENTS_URL}/${id}`);
    return response.data.data;
};

export const createClient = async (clientData) => {
    const response = await api.post(CLIENTS_URL, clientData);
    return response.data.data;
};

export const updateClient = async (id, clientData) => {
    const response = await api.put(`${CLIENTS_URL}/${id}`, clientData);
    return response.data.data;
};

export const deleteClient = async (id) => {
    const response = await api.delete(`${CLIENTS_URL}/${id}`);
    return response.data;
};
