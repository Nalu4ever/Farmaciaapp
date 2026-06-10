import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, RefreshControl, StatusBar, TouchableOpacity } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../../Constantes/Config';

export default function GestionVentasScreen() {
  const [periodo, setPeriodo] = useState('hoy'); 
  const [datos, setDatos] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const cargarDatos = useCallback(async (isRefreshing = false) => {
    if (!isRefreshing) setLoading(true);
    try {
      const token = await AsyncStorage.getItem('userToken');
      const res = await fetch(`${API_URL}/api/admin/stats-pro?periodo=${periodo}`, {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        }
      });
      const json = await res.json();
      
      if (json && typeof json === 'object') {
        setDatos(json);
      }
    } catch (error) {
      console.error("Error al cargar analítica:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [periodo]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const onRefresh = () => {
    setRefreshing(true);
    cargarDatos(true);
  };

  const renderVenta = useCallback(({ item }) => (
    <View style={styles.cardVenta}>
      <View style={[styles.statusLine, { backgroundColor: item?.estado === 'Entregado' ? '#2ecc71' : '#f39c12' }]} />
      <View style={styles.cardContent}>
        <View style={{ flex: 1 }}>
          <Text style={styles.clienteText}>{item?.cliente || 'Usuario'}</Text>
          <Text style={styles.fechaText}>{item?.fecha || 'Sin fecha'}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.montoText}>C$ {parseFloat(item?.total || 0).toFixed(2)}</Text>
          <Text style={[styles.estadoLabel, { color: item?.estado === 'Entregado' ? '#2ecc71' : '#f39c12' }]}>
            {(item?.estado || 'Pendiente').toUpperCase()}
          </Text>
        </View>
      </View>
    </View>
  ), []);

  const listHeader = useMemo(() => (
    <View>
      <View style={styles.header}>
        <Text style={styles.title}>Analítica 💰</Text>
        <Text style={styles.subtitle}>Gestión de Farmacia</Text>
      </View>

      <View style={styles.selectorContainer}>
        {['hoy', 'semana', 'mes', 'año'].map((p) => (
          <TouchableOpacity 
            key={p} 
            style={[styles.chip, periodo === p && styles.chipActive]} 
            onPress={() => setPeriodo(p)}
          >
            <Text style={[styles.chipText, periodo === p && styles.chipTextActive]}>
              {p.toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statCard, { borderLeftColor: '#2ecc71' }]}>
          <Text style={styles.statLabel}>COBRADO ({periodo.toUpperCase()})</Text>
          <Text style={[styles.statValue, { color: '#2ecc71' }]}>
            C$ {parseFloat(datos?.cobrado || 0).toFixed(2)}
          </Text>
        </View>
        <View style={[styles.statCard, { borderLeftColor: '#f39c12' }]}>
          <Text style={styles.statLabel}>POR COBRAR</Text>
          <Text style={[styles.statValue, { color: '#f39c12' }]}>
            C$ {parseFloat((datos?.total_esperado || 0) - (datos?.cobrado || 0)).toFixed(2)}
          </Text>
        </View>
      </View>

      <View style={styles.topBox}>
        <Text style={styles.menuLabel}>MÁS VENDIDOS ({periodo.toUpperCase()})</Text>
        {datos?.top_productos?.length > 0 ? (
          datos.top_productos.map((prod, index) => (
            <View key={`prod-${index}`} style={styles.topItem}>
              <Text style={styles.topRank}>#{index + 1}</Text>
              <Text style={styles.topName}>{prod.nombre}</Text>
              <Text style={styles.topQty}>{prod.total_vendido} und.</Text>
            </View>
          ))
        ) : (
          <Text style={[styles.empty, { marginTop: 10, fontSize: 12 }]}>No hay productos registrados</Text>
        )}
      </View>

      <Text style={[styles.menuLabel, { marginLeft: 25, marginTop: 25, marginBottom: 10 }]}>
        TRANSACCIONES RECIENTES
      </Text>
    </View>
  ), [periodo, datos]);

  if (loading && !refreshing) return (
    <View style={styles.center}><ActivityIndicator size="large" color="#2ecc71" /></View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f8f9fa" />
      <FlatList
        data={datos?.pedidos_recientes || []}
        keyExtractor={(item, index) => item?.id?.toString() || index.toString()}
        renderItem={renderVenta}
        ListHeaderComponent={listHeader}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#2ecc71']} />}
        contentContainerStyle={{ paddingBottom: 30 }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={<Text style={styles.empty}>No hay transacciones en este periodo.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { paddingHorizontal: 25, paddingTop: 60, marginBottom: 15 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#2c3e50' },
  subtitle: { fontSize: 16, color: '#27ae60', fontWeight: 'bold' },
  selectorContainer: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 25, marginBottom: 20 },
  chip: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, backgroundColor: '#ebedef' },
  chipActive: { backgroundColor: '#2c3e50' },
  chipText: { fontSize: 10, fontWeight: 'bold', color: '#7f8c8d' },
  chipTextActive: { color: '#fff' },
  statsGrid: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 25, marginBottom: 20 },
  statCard: { backgroundColor: '#fff', width: '48%', padding: 15, borderRadius: 16, borderLeftWidth: 5, elevation: 4 },
  statLabel: { fontSize: 9, color: '#95a5a6', fontWeight: 'bold' },
  statValue: { fontSize: 16, fontWeight: 'bold', marginTop: 5 },
  topBox: { backgroundColor: '#fff', marginHorizontal: 25, marginTop: 20, padding: 20, borderRadius: 20, elevation: 3 },
  topItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  topRank: { fontSize: 12, fontWeight: 'bold', color: '#2ecc71', width: 30 },
  topName: { flex: 1, fontSize: 14, color: '#2c3e50', fontWeight: '500' },
  topQty: { fontSize: 13, fontWeight: 'bold', color: '#95a5a6' },
  menuLabel: { fontSize: 11, fontWeight: 'bold', color: '#bdc3c7', letterSpacing: 1 },
  cardVenta: { backgroundColor: '#fff', marginHorizontal: 25, borderRadius: 18, flexDirection: 'row', marginBottom: 12, elevation: 2, overflow: 'hidden' },
  statusLine: { width: 6 },
  cardContent: { flex: 1, padding: 18, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  clienteText: { fontSize: 16, fontWeight: 'bold', color: '#2c3e50' },
  fechaText: { fontSize: 11, color: '#95a5a6', marginTop: 4 },
  montoText: { fontSize: 17, fontWeight: 'bold', color: '#2c3e50' },
  estadoLabel: { fontSize: 10, fontWeight: 'bold', marginTop: 4 },
  empty: { textAlign: 'center', marginTop: 50, color: '#bdc3c7' }
});