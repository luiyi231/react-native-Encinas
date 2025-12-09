import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Modal,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getAllClients } from '../../services/clientService';
import { createOrder } from '../../services/orderService';
import { getAllProducts } from '../../services/productService';

export default function AddOrderScreen() {
    const [loading, setLoading] = useState(false);
    const [clients, setClients] = useState<any[]>([]);
    const [products, setProducts] = useState<any[]>([]);

    const [selectedClient, setSelectedClient] = useState<any>(null);
    const [orderProducts, setOrderProducts] = useState<any[]>([]);
    const [total, setTotal] = useState(0);

    const [showClientModal, setShowClientModal] = useState(false);
    const [showProductModal, setShowProductModal] = useState(false);

    useEffect(() => {
        loadData();
    }, []);

    useEffect(() => {
        calculateTotal();
    }, [orderProducts]);

    const loadData = async () => {
        try {
            const [clientsData, productsData] = await Promise.all([
                getAllClients(),
                getAllProducts()
            ]);
            setClients(clientsData || []);
            setProducts(productsData || []);
        } catch (error) {
            console.error(error);
            Alert.alert('Error', 'No se pudieron cargar los datos necesarios');
        }
    };

    const calculateTotal = () => {
        const newTotal = orderProducts.reduce((sum, item) => {
            return sum + (item.price * item.quantity);
        }, 0);
        setTotal(newTotal);
    };

    const addProductToOrder = (product: any) => {
        setOrderProducts(prev => {
            const existing = prev.find(p => p.id === product.id);
            if (existing) {
                return prev.map(p =>
                    p.id === product.id
                        ? { ...p, quantity: p.quantity + 1 }
                        : p
                );
            }
            return [...prev, { ...product, quantity: 1 }];
        });
        setShowProductModal(false);
    };

    const removeProductFromOrder = (productId: number) => {
        setOrderProducts(prev => prev.filter(p => p.id !== productId));
    };

    const updateQuantity = (productId: number, change: number) => {
        setOrderProducts(prev => prev.map(p => {
            if (p.id === productId) {
                const newQuantity = Math.max(1, p.quantity + change);
                return { ...p, quantity: newQuantity };
            }
            return p;
        }));
    };

    const handleSubmit = async () => {
        if (!selectedClient) {
            Alert.alert('Error', 'Debes seleccionar un usuario');
            return;
        }
        if (orderProducts.length === 0) {
            Alert.alert('Error', 'Debes agregar al menos un artículo');
            return;
        }

        setLoading(true);
        try {
            const orderData = {
                fecha: new Date().toISOString(),
                total: total,
                clienteId: selectedClient.id,
                productos: orderProducts.map(p => ({
                    productoId: p.id,
                    cantidad: p.quantity
                }))
            };

            await createOrder(orderData);
            Alert.alert('Éxito', 'Orden creada correctamente', [
                { text: 'OK', onPress: () => router.back() },
            ]);
        } catch (error) {
            console.error(error);
            Alert.alert('Error', 'No se pudo crear la orden');
        } finally {
            setLoading(false);
        }
    };

    const renderClientItem = ({ item }: { item: any }) => (
        <TouchableOpacity
            style={styles.modalItem}
            onPress={() => {
                setSelectedClient(item);
                setShowClientModal(false);
            }}
        >
            <Text style={styles.modalItemText}>{item.name}</Text>
            <Text style={styles.modalItemSubtext}>{item.email}</Text>
        </TouchableOpacity>
    );

    const renderProductItem = ({ item }: { item: any }) => (
        <TouchableOpacity
            style={styles.modalItem}
            onPress={() => addProductToOrder(item)}
        >
            <View style={styles.productItemRow}>
                <View>
                    <Text style={styles.modalItemText}>{item.name}</Text>
                    <Text style={styles.modalItemSubtext}>${item.price?.toFixed(2)}</Text>
                </View>
                <Ionicons name="add-circle-outline" size={24} color="#8B5CF6" />
            </View>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#F9FAFB" />
                </TouchableOpacity>
                <Text style={styles.title}>Nueva Orden</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView style={styles.content}>
                {/* Client Selection */}
                <View style={styles.section}>
                    <Text style={styles.label}>Usuario *</Text>
                    <TouchableOpacity
                        style={styles.selector}
                        onPress={() => setShowClientModal(true)}
                    >
                        <Text style={selectedClient ? styles.selectorText : styles.placeholderText}>
                            {selectedClient ? selectedClient.name : 'Seleccionar Usuario'}
                        </Text>
                        <Ionicons name="chevron-down" size={20} color="#9CA3AF" />
                    </TouchableOpacity>
                </View>

                {/* Products Selection */}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.label}>Artículos *</Text>
                        <TouchableOpacity onPress={() => setShowProductModal(true)}>
                            <Text style={styles.addButtonText}>+ Agregar</Text>
                        </TouchableOpacity>
                    </View>

                    {orderProducts.map(item => (
                        <View key={item.id} style={styles.productCard}>
                            <View style={styles.productInfo}>
                                <Text style={styles.productName}>{item.name}</Text>
                                <Text style={styles.productPrice}>${item.price?.toFixed(2)}</Text>
                            </View>

                            <View style={styles.quantityControls}>
                                <TouchableOpacity onPress={() => updateQuantity(item.id, -1)}>
                                    <Ionicons name="remove-circle-outline" size={24} color="#EF4444" />
                                </TouchableOpacity>
                                <Text style={styles.quantityText}>{item.quantity}</Text>
                                <TouchableOpacity onPress={() => updateQuantity(item.id, 1)}>
                                    <Ionicons name="add-circle-outline" size={24} color="#10B981" />
                                </TouchableOpacity>
                            </View>

                            <TouchableOpacity
                                onPress={() => removeProductFromOrder(item.id)}
                                style={styles.removeButton}
                            >
                                <Ionicons name="trash-outline" size={20} color="#9CA3AF" />
                            </TouchableOpacity>
                        </View>
                    ))}
                </View>

                {/* Total */}
                <View style={styles.totalSection}>
                    <Text style={styles.totalLabel}>Total:</Text>
                    <Text style={styles.totalAmount}>${total.toFixed(2)}</Text>
                </View>
            </ScrollView>

            <View style={styles.footer}>
                <TouchableOpacity
                    style={styles.submitButton}
                    onPress={handleSubmit}
                    disabled={loading}
                >
                    {loading ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <Text style={styles.submitButtonText}>Crear Orden</Text>
                    )}
                </TouchableOpacity>
            </View>

            {/* Clients Modal */}
            <Modal
                visible={showClientModal}
                animationType="slide"
                presentationStyle="pageSheet"
            >
                <View style={styles.modalContainer}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Seleccionar Usuario</Text>
                        <TouchableOpacity onPress={() => setShowClientModal(false)}>
                            <Text style={styles.closeButton}>Cerrar</Text>
                        </TouchableOpacity>
                    </View>
                    <FlatList
                        data={clients}
                        renderItem={renderClientItem}
                        keyExtractor={item => item.id.toString()}
                        contentContainerStyle={styles.modalList}
                    />
                </View>
            </Modal>

            {/* Products Modal */}
            <Modal
                visible={showProductModal}
                animationType="slide"
                presentationStyle="pageSheet"
            >
                <View style={styles.modalContainer}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Agregar Artículo</Text>
                        <TouchableOpacity onPress={() => setShowProductModal(false)}>
                            <Text style={styles.closeButton}>Cerrar</Text>
                        </TouchableOpacity>
                    </View>
                    <FlatList
                        data={products}
                        renderItem={renderProductItem}
                        keyExtractor={item => item.id.toString()}
                        contentContainerStyle={styles.modalList}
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
        padding: 20,
    },
    section: {
        marginBottom: 24,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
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
        padding: 12,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    selectorText: {
        fontSize: 16,
        color: '#F9FAFB',
    },
    placeholderText: {
        fontSize: 16,
        color: '#9CA3AF',
    },
    addButtonText: {
        color: '#8B5CF6',
        fontWeight: '600',
        fontSize: 14,
    },
    productCard: {
        backgroundColor: '#1F2937',
        borderRadius: 8,
        padding: 12,
        marginBottom: 8,
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#374151',
    },
    productInfo: {
        flex: 1,
    },
    productName: {
        fontSize: 14,
        fontWeight: '500',
        color: '#F9FAFB',
    },
    productPrice: {
        fontSize: 12,
        color: '#9CA3AF',
    },
    quantityControls: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginHorizontal: 12,
    },
    quantityText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#F9FAFB',
        minWidth: 20,
        textAlign: 'center',
    },
    removeButton: {
        padding: 4,
    },
    totalSection: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: '#374151',
        marginBottom: 40,
    },
    totalLabel: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#F9FAFB',
    },
    totalAmount: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#F59E0B',
    },
    footer: {
        padding: 16,
        backgroundColor: '#1F2937',
        borderTopWidth: 1,
        borderTopColor: '#374151',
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
    productItemRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
});
