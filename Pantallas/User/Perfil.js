import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../../Constantes/Config';

export default function ProfileScreen({ navigation }) {
  const [usuario, setUsuario] = useState(null);
  const [loading, setLoading] = useState(true);

  const handleLogout = useCallback(async () => {
    try {
      await AsyncStorage.clear(); 
      navigation.reset({
        index: 0,
        routes: [{ name: 'Login' }],
      });
    } catch (e) {
      console.error("Error al cerrar sesión:", e);
    }
  }, [navigation]);

  const obtenerDatosPerfil = useCallback(async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('userToken');
      
      if (!token) {
        handleLogout();
        return;
      }

      const response = await fetch(`${API_URL}/api/perfil`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setUsuario(data);
      } else if (response.status === 401 || response.status === 403) {

        handleLogout();
      } else {
        Alert.alert("Error", "No se pudo actualizar la información del perfil.");
      }

    } catch (error) {
      console.error("Error en Perfil:", error);
      Alert.alert("Sin conexión", "Mostrando datos locales. Revisa tu internet en Matagalpa.");
      
      const localData = await AsyncStorage.getItem('userData');
      if (localData) setUsuario(JSON.parse(localData));
      
    } finally {
      setLoading(false);
    }
  }, [handleLogout]);

  useEffect(() => {
    obtenerDatosPerfil();
  }, [obtenerDatosPerfil]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2ecc71" />
        <Text style={{ marginTop: 10, color: '#7f8c8d' }}>Cargando perfil...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {usuario?.nombre ? usuario.nombre.charAt(0).toUpperCase() : '?'}
          </Text>
        </View>
        <Text style={styles.name}>{usuario?.nombre || 'Sin nombre'}</Text>
        
        {/* CORRECCIÓN DE ETIQUETA DE ROL */}
        <Text style={[styles.roleTag, usuario?.rol === 'admin' ? {color: '#f39c12', backgroundColor: '#fef5e7'} : {}]}>
          {usuario?.rol === 'admin' ? 'Administrador' : usuario?.rol === 'vendedor' ? 'Vendedor' : 'Cliente'}
        </Text>
      </View>
      
      <View style={styles.menu}>
        <Text style={styles.sectionTitle}>Mi Actividad</Text>
        
        <TouchableOpacity 
          style={styles.menuItem} 
          onPress={() => navigation.navigate('Historial')}
        >
          <View style={styles.menuIconContainer}>
            <Text style={styles.menuIcon}>📦</Text>
          </View>
          <Text style={styles.menuText}>Mis Compras</Text>
          <Text style={styles.arrow}>〉</Text>
        </TouchableOpacity>

        {/* Solo mostrar acceso al panel si es admin o vendedor */}
        {(usuario?.rol === 'admin' || usuario?.rol === 'vendedor') && (
          <TouchableOpacity 
            style={[styles.menuItem, { marginTop: 10 }]}
            onPress={() => navigation.navigate('AdminDashboard')}
          >
            <View style={[styles.menuIconContainer, { backgroundColor: '#f1c40f' }]}>
              <Text style={styles.menuIcon}>📊</Text>
            </View>
            <Text style={[styles.menuText, { fontWeight: 'bold' }]}>Panel de Control</Text>
            <Text style={styles.arrow}>〉</Text>
          </TouchableOpacity>
        )}
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Text style={styles.logoutText}>Cerrar Sesión</Text>
      </TouchableOpacity>
    </View>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8f9fa' },
  header: { 
    alignItems: 'center', 
    paddingVertical: 40, 
    backgroundColor: '#fff', 
    borderBottomLeftRadius: 30, 
    borderBottomRightRadius: 30,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 10
  },
  avatar: { 
    width: 90, height: 90, borderRadius: 45, 
    backgroundColor: '#2ecc71', 
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 15,
    borderWidth: 4,
    borderColor: '#e8f8f0'
  },
  avatarText: { fontSize: 36, color: '#fff', fontWeight: 'bold' },
  name: { fontSize: 22, fontWeight: 'bold', color: '#2c3e50' },
  roleTag: { 
    marginTop: 5, 
    fontSize: 12, 
    color: '#27ae60', 
    backgroundColor: '#e8f8f0', 
    paddingHorizontal: 12, 
    paddingVertical: 4, 
    borderRadius: 20,
    textTransform: 'uppercase',
    letterSpacing: 1
  },
  sectionTitle: { fontSize: 14, fontWeight: 'bold', color: '#bdc3c7', marginLeft: 25, marginBottom: 10, textTransform: 'uppercase' },
  menu: { marginTop: 30, paddingHorizontal: 20 },
  menuItem: { 
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16, 
    borderRadius: 15,
    backgroundColor: '#fff', 
    marginBottom: 12,
    elevation: 2
  },
  menuIconContainer: {
    width: 40, height: 40, borderRadius: 10, backgroundColor: '#f0f2f5',
    justifyContent: 'center', alignItems: 'center', marginRight: 15
  },
  menuIcon: { fontSize: 18 },
  menuText: { flex: 1, fontSize: 16, color: '#34495e' },
  arrow: { color: '#bdc3c7', fontSize: 18 },
  logoutBtn: { 
    marginHorizontal: 25,
    backgroundColor: '#fff', 
    padding: 18, 
    borderRadius: 15, 
    alignItems: 'center',
    marginBottom: 30,
    marginTop: 'auto',
    borderWidth: 1,
    borderColor: '#fadbd8'
  },
  logoutText: { color: '#e74c3c', fontWeight: 'bold', fontSize: 16 }
});