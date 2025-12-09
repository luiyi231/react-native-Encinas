import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { getAllClients } from '../../services/clientService';
import { getAllInvoices } from '../../services/invoiceService';
import { getAllOrders } from '../../services/orderService';
import { getAllProducts } from '../../services/productService';

export default function DashboardScreen() {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState({
    clients: 0,
    products: 0,
    orders: 0,
    invoices: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      const [clients, products, orders, invoices] = await Promise.all([
        getAllClients(),
        getAllProducts(),
        getAllOrders(),
        getAllInvoices(),
      ]);
      setStats({
        clients: clients?.length || 0,
        products: products?.length || 0,
        orders: orders?.length || 0,
        invoices: invoices?.length || 0,
      });
    } catch (error) {
      console.error("Error fetching dashboard data", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const StatCard = ({ title, value, icon, color, gradient }: any) => (
    <View style={[styles.card, { borderLeftWidth: 4, borderLeftColor: color }]}>
      <View style={styles.cardContent}>
        <View style={styles.cardLeft}>
          <View style={[styles.iconContainer, { backgroundColor: color + '20' }]}>
            <Ionicons name={icon} size={28} color={color} />
          </View>
          <View style={styles.cardTextContainer}>
            <Text style={styles.cardTitle}>{title}</Text>
            <Text style={[styles.cardValue, { color: color }]}>{value}</Text>
          </View>
        </View>
        <View style={[styles.cardBadge, { backgroundColor: color + '15' }]}>
          <Ionicons name={icon} size={16} color={color} />
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <View style={styles.userInfo}>
              <View style={styles.avatarContainer}>
                <Text style={styles.avatarText}>
                  {user?.firstname?.charAt(0).toUpperCase() || 'U'}
                </Text>
              </View>
              <View style={styles.userTextContainer}>
                <Text style={styles.greeting}>Saludos, {user?.firstname || 'Usuario'}</Text>
                <Text style={styles.subtitle}>Centro de gestión</Text>
              </View>
            </View>
            <TouchableOpacity onPress={logout} style={styles.logoutButton}>
              <Ionicons name="log-out-outline" size={22} color="#FCA5A5" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.statsHeader}>
          <Text style={styles.statsTitle}>Resumen General</Text>
          <Text style={styles.statsSubtitle}>Estadísticas del sistema</Text>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#8B5CF6" />
            <Text style={styles.loadingText}>Cargando estadísticas...</Text>
          </View>
        ) : (
          <View style={styles.statsContainer}>
            <StatCard title="Usuarios" value={stats.clients} icon="people" color="#8B5CF6" />
            <StatCard title="Artículos" value={stats.products} icon="cube" color="#EC4899" />
            <StatCard title="Órdenes" value={stats.orders} icon="cart" color="#F59E0B" />
            <StatCard title="Comprobantes" value={stats.invoices} icon="document-text" color="#10B981" />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111827',
  },
  content: {
    paddingBottom: 24,
  },
  header: {
    backgroundColor: '#1F2937',
    paddingTop: 20,
    paddingBottom: 24,
    paddingHorizontal: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#374151',
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatarContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#8B5CF6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    borderWidth: 2,
    borderColor: '#A78BFA',
  },
  avatarText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#F9FAFB',
  },
  userTextContainer: {
    flex: 1,
  },
  greeting: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#F9FAFB',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  logoutButton: {
    padding: 10,
    backgroundColor: '#7F1D1D',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#991B1B',
  },
  statsHeader: {
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 20,
  },
  statsTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#F9FAFB',
    marginBottom: 4,
  },
  statsSubtitle: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 14,
    color: '#9CA3AF',
  },
  statsContainer: {
    paddingHorizontal: 24,
    gap: 16,
  },
  card: {
    backgroundColor: '#1F2937',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
    borderWidth: 1,
    borderColor: '#374151',
    borderRightWidth: 1,
    borderTopWidth: 1,
    borderBottomWidth: 1,
  },
  cardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  cardTextContainer: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 13,
    color: '#9CA3AF',
    marginBottom: 6,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  cardValue: {
    fontSize: 32,
    fontWeight: 'bold',
  },
  cardBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
