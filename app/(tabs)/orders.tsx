import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getAllClients } from '../../services/clientService';
import { deleteOrder, getAllOrders } from '../../services/orderService';

export default function OrdersScreen() {
    const [orders, setOrders] = useState([]);
    const [clients, setClients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const fetchOrders = async () => {
        try {
            const [ordersData, clientsData] = await Promise.all([
                getAllOrders(),
                getAllClients()
            ]);
            
            // Crear un mapa de clientes por ID
            const clientsMap = {};
            if (clientsData && Array.isArray(clientsData)) {
                clientsData.forEach(client => {
                    clientsMap[client.id] = client;
                });
            }
            
            // Enriquecer las órdenes con la información del cliente
            const enrichedOrders = (ordersData || []).map(order => {
                const clienteId = order.clienteId || order.cliente?.id || order.clienteId;
                const cliente = clientsMap[clienteId] || order.cliente;
                
                return {
                    ...order,
                    cliente: cliente ? {
                        id: cliente.id,
                        name: cliente.name || cliente.nombre,
                        email: cliente.email
                    } : null
                };
            });
            
            setOrders(enrichedOrders);
            setClients(clientsData || []);
        } catch (error) {
            console.error('Error fetching orders:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchOrders();
    }, []);

    const onRefresh = () => {
        setRefreshing(true);
        fetchOrders();
    };

    const handleDelete = (id: number) => {
        Alert.alert(
            "Eliminar Orden",
            "¿Estás seguro de que deseas eliminar esta orden?",
            [
                { text: "Cancelar", style: "cancel" },
                {
                    text: "Eliminar",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            await deleteOrder(id);
                            fetchOrders();
                        } catch (error) {
                            console.error(error);
                            Alert.alert("Error", "No se pudo eliminar la orden");
                        }
                    }
                }
            ]
        );
    };

    const renderItem = ({ item }: { item: any }) => (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <Text style={styles.orderId}>Orden #{item.id}</Text>
                <View style={[styles.statusBadge, { backgroundColor: item.estado === 'COMPLETADO' ? '#D1FAE5' : '#FEF3C7' }]}>
                    <Text style={[styles.statusText, { color: item.estado === 'COMPLETADO' ? '#059669' : '#D97706' }]}>
                        {item.estado || 'PENDIENTE'}
                    </Text>
                </View>
            </View>
            <View style={styles.cardInfo}>
                <View style={styles.infoRow}>
                    <Ionicons name="person-outline" size={16} color="#9CA3AF" />
                    <Text style={styles.infoText}>
                        {item.cliente?.name || 'Usuario desconocido'}
                    </Text>
                </View>
                <View style={styles.infoRow}>
                    <Ionicons name="calendar-outline" size={16} color="#9CA3AF" />
                    <Text style={styles.infoText}>{new Date(item.fecha).toLocaleDateString()}</Text>
                </View>
            </View>
            <View style={styles.cardFooter}>
                <View>
                    <Text style={styles.totalLabel}>Total:</Text>
                    <Text style={styles.totalValue}>${item.total?.toFixed(2)}</Text>
                </View>
                <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => handleDelete(item.id)}
                >
                    <Ionicons name="trash" size={18} color="#fff" />
                </TouchableOpacity>
            </View>
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>Órdenes</Text>
            </View>

            {loading ? (
                <ActivityIndicator size="large" color="#8B5CF6" style={{ marginTop: 50 }} />
            ) : (
                <FlatList
                    data={orders}
                    renderItem={renderItem}
                    keyExtractor={(item) => item.id?.toString() || Math.random().toString()}
                    contentContainerStyle={styles.list}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <Text style={styles.emptyText}>No hay órdenes registradas</Text>
                        </View>
                    }
                />
            )}

            <TouchableOpacity
                style={styles.fab}
                onPress={() => router.push('/orders/add')}
            >
                <Ionicons name="add" size={24} color="#fff" />
            </TouchableOpacity>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#111827',
    },
    header: {
        padding: 24,
        backgroundColor: '#1F2937',
        borderBottomWidth: 1,
        borderBottomColor: '#374151',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#F9FAFB',
    },
    list: {
        padding: 16,
    },
    card: {
        backgroundColor: '#1F2937',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 4,
        borderWidth: 1,
        borderColor: '#374151',
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    orderId: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#F9FAFB',
    },
    statusBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
    },
    statusText: {
        fontSize: 12,
        fontWeight: 'bold',
    },
    cardInfo: {
        marginBottom: 12,
        gap: 8,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    infoText: {
        fontSize: 14,
        color: '#D1D5DB',
    },
    cardFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderTopWidth: 1,
        borderTopColor: '#374151',
        paddingTop: 12,
    },
    totalLabel: {
        fontSize: 14,
        color: '#9CA3AF',
    },
    totalValue: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#F59E0B',
    },
    emptyState: {
        padding: 40,
        alignItems: 'center',
    },
    emptyText: {
        color: '#9CA3AF',
        fontSize: 16,
    },
    fab: {
        position: 'absolute',
        bottom: 24,
        right: 24,
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: '#8B5CF6',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#8B5CF6',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },
    deleteButton: {
        backgroundColor: '#DC2626',
        padding: 8,
        borderRadius: 6,
    },
});
