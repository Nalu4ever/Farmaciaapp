import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, SectionList, TextInput } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../../Constantes/Config';

export default function GestionUsuarios() {
  const [usuariosRaw, setUsuariosRaw] = useState([]); 
  const [usuariosFiltrados, setUsuariosFiltrados] = useState([]); 
  const [loading, setLoading] = useState(true);
  const [currentAdminId, setCurrentAdminId] = useState(null);
  const [busqueda, setBusqueda] = useState('');

  
  const cargarDatos = useCallback(async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('userToken');
      const userData = await AsyncStorage.getItem('userData');
      
      if (userData) {
        const user = JSON.parse(userData);
        setCurrentAdminId(user.id);
      }

      const res = await fetch(`${API_URL}/api/usuarios`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setUsuariosRaw(data);
      setUsuariosFiltrados(data); 
    } catch (err) {
      console.error(err);
      Alert.alert("Error", "No se pudieron cargar los usuarios");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { 
    cargarDatos(); 
  }, [cargarDatos]);

  
  const filtrarUsuarios = (texto) => {
    setBusqueda(texto);
    const filtrados = usuariosRaw.filter(u => 
      u.nombre.toLowerCase().includes(texto.toLowerCase())
    );
    setUsuariosFiltrados(filtrados);
  };

  
  const prepararSecciones = () => {
    const grupos = [
      { title: '⭐ Administradores', data: usuariosFiltrados.filter(u => u.rol === 'admin') },
      { title: '💊 Vendedores', data: usuariosFiltrados.filter(u => u.rol === 'vendedor') },
      { title: '🛵 Repartidores', data: usuariosFiltrados.filter(u => u.rol === 'repartidor') },
      { title: '👤 Clientes', data: usuariosFiltrados.filter(u => u.rol === 'cliente' || !u.rol) },
    ];
    
    return grupos.filter(section => section.data.length > 0);
  };

  const ejecutarCambio = async (usuarioId, nuevoRol) => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      const res = await fetch(`${API_URL}/api/admin/usuarios/rol`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({ usuarioId, nuevoRol })
      });
      
      const data = await res.json();
      if (data.success) {
        Alert.alert("Éxito", "Rol actualizado correctamente");
        setBusqueda(''); 
        cargarDatos(); 
      } else {
        Alert.alert("Error", data.error);
      }
    } catch (e) {
      Alert.alert("Error", "Fallo de conexión");
    }
  };

  const handleCambiarRol = (id, nombre, rolActual) => {
    Alert.alert(
      "Gestionar Rango",
      `¿Qué puesto asignarás a ${nombre}?`,
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Vendedor", onPress: () => ejecutarCambio(id, 'vendedor') },
        { text: "Repartidor", onPress: () => ejecutarCambio(id, 'repartidor') },
        { text: "Cliente", onPress: () => ejecutarCambio(id, 'cliente') }
      ]
    );
  };

  if (loading) return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color="#2ecc71" />
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Control de Personal 👥</Text>

      {/* BUSCADOR */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar por nombre..."
          value={busqueda}
          onChangeText={filtrarUsuarios}
        />
      </View>
      
      <SectionList
        sections={prepararSecciones()}
        keyExtractor={(item) => item.id.toString()}
        renderSectionHeader={({ section: { title, data } }) => (
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{title} ({data.length})</Text>
          </View>
        )}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={{flex: 1}}>
              <Text style={styles.name}>{item.nombre}</Text>
              <Text style={styles.email}>{item.email || 'Sin correo registrado'}</Text>
            </View>

            {currentAdminId === 1 && item.id !== 1 && (
              <TouchableOpacity 
                style={styles.btn} 
                onPress={() => handleCambiarRol(item.id, item.nombre, item.rol)}
              >
                <Text style={styles.btnText}>⚙️ Editar</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
        stickySectionHeadersEnabled={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#f4f6f9' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 26, fontWeight: 'bold', marginBottom: 15, color: '#2c3e50' },
  searchContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 15,
    marginBottom: 20,
    elevation: 2,
  },
  searchInput: { height: 45, fontSize: 16 },
  sectionHeader: {
    backgroundColor: '#f4f6f9',
    paddingVertical: 10,
    marginTop: 10,
  },
  sectionTitle: { fontSize: 14, fontWeight: 'bold', color: '#7f8c8d', letterSpacing: 1 },
  card: { 
    padding: 15, 
    backgroundColor: '#fff', 
    marginBottom: 8, 
    borderRadius: 12, 
    flexDirection: 'row', 
    alignItems: 'center',
    borderLeftWidth: 4,
    borderLeftColor: '#3498db'
  },
  name: { fontSize: 16, fontWeight: 'bold', color: '#34495e' },
  email: { fontSize: 12, color: '#95a5a6' },
  btn: { backgroundColor: '#ebf5fb', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8 },
  btnText: { color: '#3498db', fontWeight: 'bold', fontSize: 12 }
});