import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, RefreshControl, StatusBar, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../../Constantes/Config';

export default function AdminScreen({ navigation }) {
  const [resumen, setResumen] = useState({ pendientes: 0, stock_bajo: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [userRole, setUserRole] = useState(null);

  const obtenerResumen = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      const userData = await AsyncStorage.getItem('userData');
      
      if (userData) {
        const user = JSON.parse(userData);
        setUserRole(user.rol);
      }

      const res = await fetch(`${API_URL}/api/admin/resumen`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setResumen(data);
    } catch (error) {
      console.error("Error al obtener resumen:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    obtenerResumen();
  }, [obtenerResumen]);


  const handleLogout = async () => {
    try {
      await AsyncStorage.clear(); 
      
      navigation.reset({
        index: 0,
        routes: [{ name: 'Login' }],
      });
    } catch (error) {
      Alert.alert("Error", "No se pudo cerrar la sesión correctamente");
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    obtenerResumen();
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2ecc71" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f8f9fa" />
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#2ecc71']} />}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Panel de Control 🛠️</Text>
          <Text style={styles.subtitle}>
            {userRole === 'admin' ? 'Acceso Total: Dueño' : 'Acceso Operativo: Vendedor'}
          </Text>
        </View>

        <View style={styles.statsGrid}>
          <TouchableOpacity 
            style={[styles.statCard, { borderLeftColor: '#f39c12' }]}
            onPress={() => navigation.navigate('GestionPedidos')}
          >
            <Text style={styles.statLabel}>PEDIDOS POR DESPACHAR</Text>
            <Text style={[styles.statValue, { color: '#f39c12' }]}>{resumen.pendientes}</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.statCard, { borderLeftColor: '#e74c3c' }]}
            onPress={() => navigation.navigate('InventarioAdmin')}
          >
            <Text style={styles.statLabel}>STOCK CRÍTICO</Text>
            <Text style={[styles.statValue, { color: '#e74c3c' }]}>{resumen.stock_bajo}</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.menuLabel}>MÓDULOS DE NEGOCIO</Text>

        {userRole === 'admin' && (
          <TouchableOpacity 
            style={[styles.menuButton, styles.shadow]} 
            onPress={() => navigation.navigate('Ventas')}
          >
            <View style={[styles.iconBox, { backgroundColor: '#e8f8f5' }]}><Text style={styles.icon}>💰</Text></View>
            <View style={{flex: 1}}>
              <Text style={styles.menuTitle}>Ventas y Finanzas</Text>
              <Text style={styles.menuDesc}>Arqueo de caja y reportes diarios</Text>
            </View>
            <Text style={styles.arrow}>→</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity 
          style={[styles.menuButton, styles.shadow]} 
          onPress={() => navigation.navigate('Pedidos')}
        >
          <View style={[styles.iconBox, { backgroundColor: '#fef5e7' }]}><Text style={styles.icon}>📦</Text></View>
          <View style={{flex: 1}}>
            <Text style={styles.menuTitle}>Gestión de Pedidos</Text>
            <Text style={styles.menuDesc}>Control de entregas y estados</Text>
          </View>
          <Text style={styles.arrow}>→</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.menuButton, styles.shadow]} 
          onPress={() => navigation.navigate('InventarioAdmin')}
        >
          <View style={[styles.iconBox, { backgroundColor: '#ebf5fb' }]}><Text style={styles.icon}>💊</Text></View>
          <View style={{flex: 1}}>
            <Text style={styles.menuTitle}>Inventario de Productos</Text>
            <Text style={styles.menuDesc}>Cargar stock y editar precios</Text>
          </View>
          <Text style={styles.arrow}>→</Text>
        </TouchableOpacity>

        {userRole === 'admin' && (
          <>
            <Text style={styles.menuLabel}>SISTEMA Y PERSONAL</Text>
            <TouchableOpacity 
              style={styles.menuButton} 
              onPress={() => navigation.navigate('GestionUsuarios')}
            >
              <View style={[styles.iconBox, { backgroundColor: '#f4f6f7' }]}><Text style={styles.icon}>👥</Text></View>
              <View style={{flex: 1}}>
                <Text style={styles.menuTitle}>Gestión de Personal</Text>
                <Text style={styles.menuDesc}>Control de usuarios y accesos</Text>
              </View>
              <Text style={styles.arrow}>→</Text>
            </TouchableOpacity>
          </>
        )}

        {}
        <TouchableOpacity 
          style={styles.logoutButton} 
          onPress={handleLogout}
        >
          <Text style={styles.logoutText}>Cerrar Sesión</Text>
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollContent: { padding: 25 },
  header: { marginBottom: 25 },
  title: { fontSize: 26, fontWeight: 'bold', color: '#2c3e50' },
  subtitle: { fontSize: 14, color: '#7f8c8d' },
  statsGrid: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 25 },
  statCard: { backgroundColor: '#fff', width: '48%', padding: 15, borderRadius: 16, borderLeftWidth: 5, elevation: 3 },
  statLabel: { fontSize: 8, color: '#95a5a6', fontWeight: 'bold', letterSpacing: 0.5 },
  statValue: { fontSize: 22, fontWeight: 'bold', marginTop: 5 },
  menuLabel: { fontSize: 11, fontWeight: 'bold', color: '#bdc3c7', letterSpacing: 1, marginBottom: 15, marginTop: 10 },
  menuButton: { backgroundColor: '#fff', padding: 16, borderRadius: 20, flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  shadow: { elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 5 },
  iconBox: { width: 45, height: 45, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  icon: { fontSize: 20 },
  menuTitle: { fontSize: 16, fontWeight: 'bold', color: '#2c3e50' },
  menuDesc: { fontSize: 12, color: '#7f8c8d', marginTop: 2 },
  arrow: { fontSize: 18, color: '#bdc3c7', fontWeight: 'bold' },
  logoutButton: { marginTop: 20, padding: 18, borderRadius: 18, backgroundColor: '#fff', alignItems: 'center', borderWidth: 1, borderColor: '#f2f4f4' },
  logoutText: { color: '#e74c3c', fontWeight: 'bold' }
});