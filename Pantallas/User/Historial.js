import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, Text, FlatList, StyleSheet, ActivityIndicator, 
  RefreshControl, StatusBar, TouchableOpacity 
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../../Constantes/Config';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function HistoryScreen({ navigation }) {
  const [compras, setCompras] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // --- OBTENER HISTORIAL DESDE EL SERVIDOR ---
  const obtenerHistorial = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      const valorUser = await AsyncStorage.getItem('userData');
      
      if (!token || !valorUser) {
        setCargando(false);
        return;
      }

      const usuario = JSON.parse(valorUser);

      // Petición al endpoint que agregamos en el index.js
      const res = await fetch(`${API_URL}/api/mis-compras/${usuario.id}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!res.ok) throw new Error("Error en la respuesta del servidor");

      const data = await res.json();
      setCompras(data);
    } catch (error) {
      console.error("Error cargando historial:", error);
    } finally {
      setCargando(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    obtenerHistorial();
  }, [obtenerHistorial]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    obtenerHistorial();
  }, [obtenerHistorial]);

  // --- ESTILOS DINÁMICOS POR ESTADO ---
  const getStatusStyles = (estado) => {
    switch (estado?.toLowerCase()) {
      case 'pendiente':
        return { bg: '#fff4e5', text: '#ff9800', label: '● Pendiente' };
      case 'en camino':
        return { bg: '#e3f2fd', text: '#2196f3', label: '● En camino' };
      case 'entregado':
        return { bg: '#e8f8f5', text: '#2ecc71', label: '● Entregado' };
      case 'cancelado':
        return { bg: '#ffebee', text: '#e74c3c', label: '● Cancelado' };
      default:
        return { bg: '#f4f6f7', text: '#95a5a6', label: `● ${estado || 'Procesando'}` };
    }
  };

  const renderCompra = ({ item }) => {
    const fechaFormateada = new Date(item.fecha).toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const statusStyle = getStatusStyles(item.estado);

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View>
            <Text style={styles.label}>NÚMERO DE PEDIDO</Text>
            <Text style={styles.pedidoId}>#{item.pedido_id}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}>
            <Text style={[styles.statusText, { color: statusStyle.text }]}>
              {statusStyle.label}
            </Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.cardBody}>
          <Text style={styles.productosTitle}>Productos:</Text>
          <View style={styles.productosContainer}>
            <Text style={styles.icon}>💊</Text>
            <Text style={styles.productosText} numberOfLines={2}>
              {item.productos_nombres || "Detalle no disponible"}
            </Text>
          </View>
        </View>

        <View style={styles.cardFooter}>
          <View style={styles.fechaBox}>
            <Text style={styles.calendarIcon}>📅</Text>
            <Text style={styles.fechaText}>{fechaFormateada}</Text>
          </View>
          <Text style={styles.totalText}>C$ {parseFloat(item.total).toFixed(2)}</Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={{ fontSize: 20 }}>⬅️</Text>
        </TouchableOpacity>
        <View>
          <Text style={styles.mainTitle}>Mis Pedidos</Text>
          <Text style={styles.subtitle}>Historial de la Farmacia</Text>
        </View>
      </View>
      
      {cargando && !refreshing ? (
        <View style={styles.loadingWrapper}>
          <ActivityIndicator size="large" color="#2ecc71" />
          <Text style={styles.loadingText}>Buscando tus compras...</Text>
        </View>
      ) : (
        <FlatList
          data={compras}
          keyExtractor={(item) => item.pedido_id.toString()}
          renderItem={renderCompra}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>🛍️</Text>
              <Text style={styles.emptyText}>Aún no has realizado compras.</Text>
              <TouchableOpacity 
                style={styles.shopBtn} 
                onPress={() => navigation.navigate('Home')}
              >
                <Text style={styles.shopBtnText}>Ir a la tienda</Text>
              </TouchableOpacity>
            </View>
          }
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#2ecc71']}
            />
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' },
  header: { 
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20, 
    paddingVertical: 15, 
    backgroundColor: '#fff', 
    borderBottomWidth: 1,
    borderBottomColor: '#eee'
  },
  backBtn: { marginRight: 15, padding: 5 },
  mainTitle: { fontSize: 22, fontWeight: 'bold', color: '#2c3e50' },
  subtitle: { fontSize: 13, color: '#95a5a6' },
  card: { 
    backgroundColor: '#fff', 
    borderRadius: 20, 
    padding: 18, 
    marginTop: 15, 
    elevation: 3, 
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 2 }, 
    shadowOpacity: 0.05, 
    shadowRadius: 10 
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontSize: 10, color: '#bdc3c7', letterSpacing: 1, fontWeight: 'bold' },
  pedidoId: { fontSize: 18, fontWeight: 'bold', color: '#2c3e50' },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
  statusText: { fontSize: 11, fontWeight: 'bold', textTransform: 'uppercase' },
  divider: { height: 1, backgroundColor: '#f8f9fa', marginVertical: 15 },
  cardBody: { marginBottom: 15 },
  productosTitle: { fontSize: 13, fontWeight: 'bold', color: '#7f8c8d', marginBottom: 8 },
  productosContainer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: '#fcfcfc', 
    padding: 12, 
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#f0f0f0'
  },
  icon: { marginRight: 10, fontSize: 16 },
  productosText: { flex: 1, fontSize: 14, color: '#34495e' },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  fechaBox: { flexDirection: 'row', alignItems: 'center' },
  calendarIcon: { marginRight: 6, fontSize: 14 },
  fechaText: { color: '#95a5a6', fontSize: 13 },
  totalText: { fontSize: 20, fontWeight: 'bold', color: '#2ecc71' },
  loadingWrapper: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 10, color: '#95a5a6' },
  emptyContainer: { alignItems: 'center', marginTop: 80 },
  emptyIcon: { fontSize: 50, marginBottom: 15 },
  emptyText: { color: '#bdc3c7', fontSize: 16, marginBottom: 20 },
  shopBtn: { backgroundColor: '#2ecc71', paddingHorizontal: 25, paddingVertical: 12, borderRadius: 25 },
  shopBtnText: { color: '#fff', fontWeight: 'bold' }
});