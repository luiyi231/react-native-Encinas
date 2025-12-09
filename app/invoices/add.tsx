import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Modal,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getAllClients } from '../../services/clientService';
import { createInvoice } from '../../services/invoiceService';
import { getAllOrders } from '../../services/orderService';

export default function AddInvoiceScreen() {
    const [loading, setLoading] = useState(false);
    const [orders, setOrders] = useState<any[]>([]);
    const [clients, setClients] = useState<any[]>([]);
    const [selectedOrder, setSelectedOrder] = useState<any>(null);
    const [showOrderModal, setShowOrderModal] = useState(false);

    useEffect(() => {
        loadOrders();
    }, []);

    const loadOrders = async () => {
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
                const clienteId = order.clienteId || order.cliente?.id;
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
            console.error(error);
            Alert.alert('Error', 'No se pudieron cargar las órdenes');
        }
    };

    const handleSubmit = async () => {
        if (!selectedOrder) {
            Alert.alert('Error', 'Debes seleccionar una orden');
            return;
        }

        setLoading(true);
        try {
            const invoiceData = {
                fecha: new Date().toISOString(),
                total: selectedOrder.total,
                pedidoId: selectedOrder.id,
            };

            await createInvoice(invoiceData);
            Alert.alert('Éxito', 'Comprobante creado correctamente', [
                { text: 'OK', onPress: () => router.back() },
            ]);
        } catch (error) {
            console.error(error);
            Alert.alert('Error', 'No se pudo crear el comprobante');
        } finally {
            setLoading(false);
        }
    };

    const renderOrderItem = ({ item }: { item: any }) => (
        <TouchableOpacity
            style={styles.modalItem}
            onPress={() => {
                setSelectedOrder(item);
                setShowOrderModal(false);
            }}
        >
            <View>
                <Text style={styles.modalItemText}>Orden #{item.id}</Text>
                <Text style={styles.modalItemSubtext}>
                    {item.cliente?.name || 'Usuario desconocido'} - ${item.total?.toFixed(2)}
                </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#F9FAFB" />
                </TouchableOpacity>
                <Text style={styles.title}>Nuevo Comprobante</Text>
                <View style={{ width: 40 }} />
            </View>

            <View style={styles.content}>
                <View style={styles.section}>
                    <Text style={styles.label}>Seleccionar Orden *</Text>
                    <TouchableOpacity
                        style={styles.selector}
                        onPress={() => setShowOrderModal(true)}
                    >
                        <Text style={selectedOrder ? styles.selectorText : styles.placeholderText}>
                            {selectedOrder ? `Orden #${selectedOrder.id} - $${selectedOrder.total?.toFixed(2)}` : 'Seleccionar Orden'}
                        </Text>
                        <Ionicons name="chevron-down" size={20} color="#9CA3AF" />
                    </TouchableOpacity>
                </View>

                {selectedOrder && (
                    <View style={styles.summaryCard}>
                        <Text style={styles.summaryTitle}>Resumen de Comprobante</Text>
                        <View style={styles.summaryRow}>
                            <Text style={styles.summaryLabel}>Usuario:</Text>
                            <Text style={styles.summaryValue}>{selectedOrder.cliente?.name || 'Desconocido'}</Text>
                        </View>
                        <View style={styles.summaryRow}>
                            <Text style={styles.summaryLabel}>Fecha:</Text>
                            <Text style={styles.summaryValue}>{new Date().toLocaleDateString()}</Text>
                        </View>
                        <View style={[styles.summaryRow, styles.totalRow]}>
                            <Text style={styles.totalLabel}>Total a Comprobar:</Text>
                            <Text style={styles.totalAmount}>${selectedOrder.total?.toFixed(2)}</Text>
                        </View>
                    </View>
                )}

                <TouchableOpacity
                    style={[styles.submitButton, !selectedOrder && styles.disabledButton]}
                    onPress={handleSubmit}
                    disabled={loading || !selectedOrder}
                >
                    {loading ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <Text style={styles.submitButtonText}>Generar Comprobante</Text>
                    )}
                </TouchableOpacity>
            </View>

            {/* Orders Modal */}
            <Modal
                visible={showOrderModal}
                animationType="slide"
                presentationStyle="pageSheet"
            >
                <View style={styles.modalContainer}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Seleccionar Orden</Text>
                        <TouchableOpacity onPress={() => setShowOrderModal(false)}>
                            <Text style={styles.closeButton}>Cerrar</Text>
                        </TouchableOpacity>
                    </View>
                    <FlatList
                        data={orders}
                        renderItem={renderOrderItem}
                        keyExtractor={item => item.id.toString()}
                        contentContainerStyle={styles.modalList}
                        ListEmptyComponent={
                            <View style={styles.emptyState}>
                                <Text style={styles.emptyText}>No hay órdenes disponibles</Text>
                            </View>
                        }
                    />
                </View>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#111827',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
        backgroundColor: '#1F2937',
        borderBottomWidth: 1,
        borderBottomColor: '#374151',
    },
    backButton: {
        padding: 8,
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#F9FAFB',
    },
    content: {
        flex: 1,
        padding: 24,
    },
    section: {
        marginBottom: 24,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#D1D5DB',
        marginBottom: 8,
    },
    selector: {
        backgroundColor: '#1F2937',
        borderWidth: 1,
        borderColor: '#374151',
        borderRadius: 8,
        padding: 16,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    selectorText: {
        fontSize: 16,
        color: '#F9FAFB',
        fontWeight: '500',
    },
    placeholderText: {
        fontSize: 16,
        color: '#9CA3AF',
    },
    summaryCard: {
        backgroundColor: '#1F2937',
        borderRadius: 12,
        padding: 20,
        marginBottom: 24,
        borderWidth: 1,
        borderColor: '#374151',
    },
    summaryTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#F9FAFB',
        marginBottom: 16,
    },
    summaryRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    summaryLabel: {
        fontSize: 14,
        color: '#9CA3AF',
    },
    summaryValue: {
        fontSize: 14,
        fontWeight: '500',
        color: '#F9FAFB',
    },
    totalRow: {
        marginTop: 8,
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: '#374151',
        marginBottom: 0,
    },
    totalLabel: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#F9FAFB',
    },
    totalAmount: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#10B981',
    },
    submitButton: {
        backgroundColor: '#8B5CF6',
        padding: 16,
        borderRadius: 12,
        alignItems: 'center',
        shadowColor: '#8B5CF6',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },
    disabledButton: {
        backgroundColor: '#9CA3AF',
        shadowOpacity: 0,
        elevation: 0,
    },
    submitButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
    modalContainer: {
        flex: 1,
        backgroundColor: '#111827',
    },
    modalHeader: {
        padding: 16,
        backgroundColor: '#1F2937',
        borderBottomWidth: 1,
        borderBottomColor: '#374151',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#F9FAFB',
    },
    closeButton: {
        color: '#8B5CF6',
        fontSize: 16,
        fontWeight: '500',
    },
    modalList: {
        padding: 16,
    },
    modalItem: {
        backgroundColor: '#1F2937',
        padding: 16,
        borderRadius: 8,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: '#374151',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    modalItemText: {
        fontSize: 16,
        fontWeight: '500',
        color: '#F9FAFB',
    },
    modalItemSubtext: {
        fontSize: 14,
        color: '#9CA3AF',
        marginTop: 2,
    },
    emptyState: {
        padding: 40,
        alignItems: 'center',
    },
    emptyText: {
        color: '#9CA3AF',
        fontSize: 16,
    },
});
