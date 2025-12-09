import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getAllClients } from '../../services/clientService';
import { deleteInvoice, getAllInvoices } from '../../services/invoiceService';
import { getAllOrders } from '../../services/orderService';

export default function InvoicesScreen() {
    const [invoices, setInvoices] = useState([]);
    const [clients, setClients] = useState([]);
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const fetchInvoices = async () => {
        try {
            const [invoicesData, clientsData, ordersData] = await Promise.all([
                getAllInvoices(),
                getAllClients(),
                getAllOrders()
            ]);
            
            // Crear un mapa de clientes por ID
            const clientsMap = {};
            if (clientsData && Array.isArray(clientsData)) {
                clientsData.forEach(client => {
                    clientsMap[client.id] = client;
                });
            }
            
            // Crear un mapa de órdenes por ID
            const ordersMap = {};
            if (ordersData && Array.isArray(ordersData)) {
                ordersData.forEach(order => {
                    ordersMap[order.id] = order;
                });
            }
            
            // Enriquecer los comprobantes con la información del cliente
            // Los comprobantes pueden tener cliente directamente o a través de la orden (pedidoId)
            const enrichedInvoices = (invoicesData || []).map(invoice => {
                // Intentar obtener el cliente de diferentes formas
                let cliente = null;
                
                // 1. Si el comprobante tiene cliente directamente
                if (invoice.cliente) {
                    cliente = invoice.cliente;
                }
                // 2. Si tiene clienteId directamente
                else if (invoice.clienteId && clientsMap[invoice.clienteId]) {
                    cliente = clientsMap[invoice.clienteId];
                }
                // 3. Si tiene pedidoId, buscar la orden y obtener el cliente de ahí
                else if (invoice.pedidoId || invoice.pedido?.id) {
                    const pedidoId = invoice.pedidoId || invoice.pedido?.id;
                    const order = ordersMap[pedidoId] || invoice.pedido;
                    if (order) {
                        const clienteId = order.clienteId || order.cliente?.id;
                        if (clienteId && clientsMap[clienteId]) {
                            cliente = clientsMap[clienteId];
                        } else if (order.cliente) {
                            cliente = order.cliente;
                        }
                    }
                }
                // 4. Si tiene pedido con cliente
                else if (invoice.pedido?.cliente) {
                    cliente = invoice.pedido.cliente;
                }
                else if (invoice.pedido?.clienteId && clientsMap[invoice.pedido.clienteId]) {
                    cliente = clientsMap[invoice.pedido.clienteId];
                }
                
                return {
                    ...invoice,
                    cliente: cliente ? {
                        id: cliente.id,
                        name: cliente.name || cliente.nombre,
                        email: cliente.email
                    } : null
                };
            });
            
            // Debug: ver primera factura enriquecida
            if (enrichedInvoices.length > 0) {
                console.log('Primera factura enriquecida:', JSON.stringify(enrichedInvoices[0], null, 2));
            }
            
            setInvoices(enrichedInvoices);
            setClients(clientsData || []);
            setOrders(ordersData || []);
        } catch (error) {
            console.error('Error fetching invoices:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchInvoices();
    }, []);

    const onRefresh = () => {
        setRefreshing(true);
        fetchInvoices();
    };

    const handleDelete = (id: number) => {
        Alert.alert(
            "Eliminar Comprobante",
            "¿Estás seguro de que deseas eliminar este comprobante?",
            [
                { text: "Cancelar", style: "cancel" },
                {
                    text: "Eliminar",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            await deleteInvoice(id);
                            fetchInvoices();
                        } catch (error) {
                            console.error(error);
                            Alert.alert("Error", "No se pudo eliminar el comprobante");
                        }
                    }
                }
            ]
        );
    };

    const renderItem = ({ item }: { item: any }) => (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <Text style={styles.invoiceId}>Comprobante #{item.id}</Text>
                <Text style={styles.date}>{new Date(item.fecha).toLocaleDateString()}</Text>
            </View>
            <View style={styles.cardInfo}>
                <View style={styles.infoRow}>
                    <Ionicons name="person-outline" size={16} color="#9CA3AF" />
                    <Text style={styles.infoText}>{item.cliente?.name || 'Usuario desconocido'}</Text>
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
                <Text style={styles.title}>Comprobantes</Text>
            </View>

            {loading ? (
                <ActivityIndicator size="large" color="#8B5CF6" style={{ marginTop: 50 }} />
            ) : (
                <FlatList
                    data={invoices}
                    renderItem={renderItem}
                    keyExtractor={(item) => item.id?.toString() || Math.random().toString()}
                    contentContainerStyle={styles.list}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <Text style={styles.emptyText}>No hay comprobantes registrados</Text>
                        </View>
                    }
                />
            )}

            <TouchableOpacity
                style={styles.fab}
                onPress={() => router.push('/invoices/add')}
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
    invoiceId: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#F9FAFB',
    },
    date: {
        fontSize: 14,
        color: '#9CA3AF',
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
        color: '#10B981',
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
