import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, ActivityIndicator, RefreshControl, TextInput } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../../Constantes/Config';

export default function GestionPedidos() {
  const [pedidosRaw, setPedidosRaw] = useState([]);
  const [pedidosFiltrados, setPedidosFiltrados] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busqueda, setBusqueda] = useState('');

  const cargarPedidos = useCallback(async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('userToken');
      const res = await fetch(`${API_URL}/api/admin/pedidos`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setPedidosRaw(data);
      setPedidosFiltrados(data);
    } catch (err) {
      console.error(err);
      Alert.alert("Error", "No se pudieron cargar los pedidos");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    cargarPedidos();
  }, [cargarPedidos]);

  const filtrarPedidos = (texto) => {
    setBusqueda(texto);
    const filtrados = pedidosRaw.filter(p => 
      p.cliente.toLowerCase().includes(texto.toLowerCase()) || 
      p.id.toString().includes(texto)
    );
    setPedidosFiltrados(filtrados);
  };

  const actualizarEstado = async (id, nuevoEstado) => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      const res = await fetch(`${API_URL}/api/admin/pedidos/estado`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ pedidoId: id, estado: nuevoEstado })
      });

      if (res.ok) {
        Alert.alert("Éxito", `Pedido #${id} marcado como ${nuevoEstado}`);
        cargarPedidos(); 
      }
    } catch (e) {
      Alert.alert("Error", "No se pudo actualizar el estado");
    }
  };

  
  const handleEstadoPress = (id, estadoActual) => {
    const opcionesPosibles = [
      { 
        text: "Entregado ✅", 
        valor: 'Entregado',
        mostrar: estadoActual !== 'Entregado'
      },
      { 
        text: "Cancelado ❌", 
        valor: 'Cancelado',
        mostrar: estadoActual !== 'Cancelado'
      },
      { 
        text: "Pendiente ⏳", 
        valor: 'Pendiente',
        mostrar: estadoActual !== 'Pendiente'
      }
    ];

    
    const botones = opcionesPosibles
      .filter(op => op.mostrar)
      .map(op => ({
        text: op.text,
        onPress: () => actualizarEstado(id, op.valor)
      }));

    
    botones.push({ text: "Cerrar", style: "cancel" });

    Alert.alert(
      "Gestionar Pedido",
      `¿Qué acción deseas realizar con el pedido #${id}?\n(Estado actual: ${estadoActual})`,
      botones
    );
  };

  const renderPedido = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.headerCard}>
        <Text style={styles.pedidoId}>Pedido #{item.id}</Text>
        <Text style={styles.fecha}>{new Date(item.fecha).toLocaleDateString()}</Text>
      </View>

      <View style={styles.infoRow}>
        <Text style={styles.label}>Cliente:</Text>
        <Text style={styles.value}>{item.cliente}</Text>
      </View>

      <View style={styles.infoRow}>
        <Text style={styles.label}>Total:</Text>
        <Text style={styles.total}>C$ {item.total}</Text>
      </View>

      <View style={styles.footerCard}>
        <View style={[styles.badge, 
          item.estado === 'Entregado' ? styles.badgeSuccess : 
          item.estado === 'Cancelado' ? styles.badgeDanger : styles.badgeWarning
        ]}>
          <Text style={styles.badgeText}>{item.estado ? item.estado.toUpperCase() : 'PENDIENTE'}</Text>
        </View>

        <TouchableOpacity 
          style={styles.btnAccion}
          // IMPORTANTE: Pasamos item.estado para saber qué opciones ocultar
          onPress={() => handleEstadoPress(item.id, item.estado)}
        >
          <Text style={styles.btnText}>Cambiar Estado</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  if (loading && !refreshing) return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color="#2ecc71" />
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Gestión de Pedidos 📦</Text>

      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar cliente o pedido..."
          value={busqueda}
          onChangeText={filtrarPedidos}
        />
      </View>

      <FlatList
        data={pedidosFiltrados}
        keyExtractor={item => item.id.toString()}
        renderItem={renderPedido}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); cargarPedidos(); }} />
        }
        ListEmptyComponent={<Text style={styles.empty}>No hay pedidos registrados</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#f4f6f9' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 15, color: '#2c3e50' },
  searchContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 15,
    marginBottom: 20,
    elevation: 2,
    height: 45,
    justifyContent: 'center'
  },
  searchInput: { fontSize: 16 },
  card: { backgroundColor: '#fff', borderRadius: 15, padding: 15, marginBottom: 15, elevation: 3 },
  headerCard: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10, borderBottomWidth: 1, borderBottomColor: '#eee', paddingBottom: 5 },
  pedidoId: { fontWeight: 'bold', fontSize: 16, color: '#34495e' },
  fecha: { color: '#7f8c8d', fontSize: 12 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 2 },
  label: { color: '#95a5a6', fontSize: 14 },
  value: { fontWeight: '500', color: '#2c3e50' },
  total: { fontWeight: 'bold', color: '#27ae60', fontSize: 16 },
  footerCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  badgeSuccess: { backgroundColor: '#d4efdf' },
  badgeWarning: { backgroundColor: '#fcf3cf' },
  badgeDanger: { backgroundColor: '#f9ebea' },
  badgeText: { fontSize: 10, fontWeight: 'bold', color: '#2c3e50' },
  btnAccion: { backgroundColor: '#3498db', padding: 8, borderRadius: 8 },
  btnText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  empty: { textAlign: 'center', marginTop: 50, color: '#7f8c8d' }
});