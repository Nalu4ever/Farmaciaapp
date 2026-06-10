import React, { useEffect, useState, useCallback } from 'react';
import { 
  View, Text, FlatList, StyleSheet, TouchableOpacity, 
  Image, ActivityIndicator, TextInput, Modal, Alert 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage'; 
import * as ImagePicker from 'expo-image-picker';
import { API_URL } from '../../Constantes/Config'; 

export default function InventarioScreen({ navigation }) {
  const [productos, setProductos] = useState([]);
  const [productosFiltrados, setProductosFiltrados] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busqueda, setBusqueda] = useState('');

  // Estados para Edición
  const [modalVisible, setModalVisible] = useState(false);
  const [productoSeleccionado, setProductoSeleccionado] = useState(null);
  const [nuevoPrecio, setNuevoPrecio] = useState('');
  const [nuevoStock, setNuevoStock] = useState('');

  // Estados para Nuevo Producto (Agregados)
  const [modalNuevoVisible, setModalNuevoVisible] = useState(false);
  const [nombreN, setNombreN] = useState('');
  const [precioN, setPrecioN] = useState('');
  const [stockN, setStockN] = useState('');
  const [imagenSeleccionada, setImagenSeleccionada] = useState(null);

  const cargarProductos = useCallback(async (showLoading = false) => {
    if (showLoading) setLoading(true);

    try {
      const token = await AsyncStorage.getItem('userToken'); 
      
      const res = await fetch(`${API_URL}/api/admin/productos`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();

      if (res.ok) {
        setProductos(data);
        if (busqueda === '') {
          setProductosFiltrados(data);
        }
      } else {
        console.error("Error del servidor:", data.error);
      }
    } catch (err) {
      console.error("Error de red:", err);
    } finally {
      setLoading(false);
    }
  }, [busqueda]);

  useEffect(() => {
    cargarProductos(true); 

    const timer = setInterval(() => {
      cargarProductos(false); 
    }, 15000);

    return () => clearInterval(timer);
  }, [cargarProductos]);

  
  const seleccionarImagen = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert("Permiso denegado", "Se necesita acceso a la galería para subir fotos.");
      return;
    }

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 1,
    });

    if (!result.canceled) {
      setImagenSeleccionada(result.assets[0]);
    }
  };

  const handleCrearProducto = async () => {
    if (!nombreN || !precioN || !stockN || !imagenSeleccionada) {
      Alert.alert("Error", "Por favor completa todos los campos y selecciona una imagen");
      return;
    }

    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('userToken');
      
      const formData = new FormData();
      formData.append('nombre', nombreN);
      formData.append('precio', precioN);
      formData.append('stock', stockN);

      
      const localUri = imagenSeleccionada.uri;
      const filename = localUri.split('/').pop(); 
      const match = /\.(\w+)$/.exec(filename);
      const type = match ? `image/${match[1]}` : `image`;

      formData.append('imagen', {
        uri: localUri,
        name: filename,
        type: type,
      });

      const res = await fetch(`${API_URL}/api/admin/productos/nuevo`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
        body: formData,
      });

      if (res.ok) {
        Alert.alert("Éxito", "Producto registrado correctamente");
        setModalNuevoVisible(false);
        setNombreN(''); setPrecioN(''); setStockN(''); setImagenSeleccionada(null);
        cargarProductos(false);
      } else {
        const errorData = await res.json();
        Alert.alert("Error", errorData.error);
      }
    } catch (err) {
      console.error(err);
      Alert.alert("Error", "No hay conexión con el servidor");
    } finally {
      setLoading(false);
    }
  };

  const abrirEditor = (producto) => {
    setProductoSeleccionado(producto);
    setNuevoPrecio(producto.precio.toString());
    setNuevoStock(producto.stock.toString());
    setModalVisible(true);
  };

  const guardarCambios = async () => {
    if (!productoSeleccionado) return;

    if (!nuevoPrecio || !nuevoStock) {
      Alert.alert("Error", "Por favor completa ambos campos");
      return;
    }

    try {
      const token = await AsyncStorage.getItem('userToken');
      
      const res = await fetch(`${API_URL}/api/productos/${productoSeleccionado.id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({
          precio: parseFloat(nuevoPrecio),
          stock: parseInt(nuevoStock)
        }),
      });

      if (res.ok) {
        Alert.alert("Éxito", "Producto actualizado correctamente");
        setModalVisible(false);
        cargarProductos(false);
      } else {
        Alert.alert("Error", "No se pudo actualizar");
      }
    } catch (err) {
      console.error(err);
      Alert.alert("Error", "No hay conexión con el servidor");
    }
  };

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <Image 
        source={{ uri: `${API_URL}/imagenes/${item.imagen}` }} 
        style={styles.img} 
      />
      <View style={styles.info}>
        <Text style={styles.name}>{item.nombre}</Text>
        <Text style={styles.details}>Precio: C$ {parseFloat(item.precio).toFixed(2)}</Text>
        <Text style={[styles.details, { color: item.stock < 10 ? '#e74c3c' : '#7f8c8d' }]}>
          Stock: {item.stock} unidades
        </Text>
      </View>
      <TouchableOpacity style={styles.btnEdit} onPress={() => abrirEditor(item)}>
        <Text style={{fontSize: 20}}>✏️</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}><Text style={styles.back}>⬅️</Text></TouchableOpacity>
        <Text style={styles.title}>Gestión de Inventario</Text>
        <View style={{ flexDirection: 'row' }}>
          <TouchableOpacity onPress={() => setModalNuevoVisible(true)} style={{ marginRight: 15 }}>
            <Text style={styles.refresh}>➕</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => cargarProductos(true)}>
            <Text style={styles.refresh}>🔄</Text>
          </TouchableOpacity>
        </View>
      </View>

      <TextInput
        style={styles.search}
        placeholder="Buscar medicamento..."
        value={busqueda}
        onChangeText={(t) => {
          setBusqueda(t);
          setProductosFiltrados(productos.filter(p => p.nombre.toLowerCase().includes(t.toLowerCase())));
        }}
      />

      {loading ? (
        <ActivityIndicator size="large" color="#2ecc71" style={{ flex: 1 }} />
      ) : (
        <FlatList
          data={productosFiltrados}
          keyExtractor={item => item.id.toString()}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 20 }}
        />
      )}

      {}
      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Editar {productoSeleccionado?.nombre}</Text>
            
            <Text style={styles.label}>Precio (C$):</Text>
            <TextInput 
              style={styles.input} 
              keyboardType="numeric" 
              value={nuevoPrecio} 
              onChangeText={setNuevoPrecio} 
            />

            <Text style={styles.label}>Stock disponible:</Text>
            <TextInput 
              style={styles.input} 
              keyboardType="numeric" 
              value={nuevoStock} 
              onChangeText={setNuevoStock} 
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity style={[styles.btn, styles.btnCancel]} onPress={() => setModalVisible(false)}>
                <Text style={styles.btnText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btn, styles.btnSave]} onPress={guardarCambios}>
                <Text style={styles.btnText}>Guardar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      
      <Modal visible={modalNuevoVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Nuevo Medicamento</Text>
            
            <TextInput style={styles.input} value={nombreN} onChangeText={setNombreN} placeholder="Nombre del medicamento" />
            <TextInput style={styles.input} keyboardType="numeric" value={precioN} onChangeText={setPrecioN} placeholder="Precio (C$)" />
            <TextInput style={styles.input} keyboardType="numeric" value={stockN} onChangeText={setStockN} placeholder="Stock inicial" />

            <TouchableOpacity style={styles.btnPick} onPress={seleccionarImagen}>
              <Text style={styles.btnPickText}>
                {imagenSeleccionada ? "✅ Foto seleccionada" : "📸 Elegir de galería"}
              </Text>
            </TouchableOpacity>

            {imagenSeleccionada && (
              <Image source={{ uri: imagenSeleccionada.uri }} style={styles.preview} />
            )}

            <View style={styles.modalButtons}>
              <TouchableOpacity style={[styles.btn, styles.btnCancel]} onPress={() => { setModalNuevoVisible(false); setImagenSeleccionada(null); }}>
                <Text style={styles.btnText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btn, styles.btnSave]} onPress={handleCrearProducto}>
                <Text style={styles.btnText}>Crear</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f7f6' },
  header: { flexDirection: 'row', justifyContent: 'space-between', padding: 20, alignItems: 'center', backgroundColor: '#fff' },
  title: { fontSize: 20, fontWeight: 'bold' },
  back: { fontSize: 24 },
  refresh: { fontSize: 24 },
  search: { backgroundColor: '#fff', margin: 15, padding: 12, borderRadius: 12, elevation: 3 },
  card: { backgroundColor: '#fff', flexDirection: 'row', padding: 15, borderRadius: 15, marginBottom: 12, alignItems: 'center', elevation: 2 },
  img: { width: 60, height: 60, borderRadius: 8 },
  info: { flex: 1, marginLeft: 15 },
  name: { fontSize: 16, fontWeight: 'bold' },
  details: { fontSize: 14, marginTop: 2 },
  btnEdit: { backgroundColor: '#f0f3f1', padding: 10, borderRadius: 10 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalContent: { backgroundColor: '#fff', borderRadius: 20, padding: 25 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
  label: { fontSize: 14, color: '#7f8c8d', marginBottom: 5 },
  input: { borderBottomWidth: 1, borderBottomColor: '#ccc', marginBottom: 20, fontSize: 18, paddingVertical: 5 },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-between' },
  btn: { padding: 15, borderRadius: 10, width: '45%', alignItems: 'center' },
  btnCancel: { backgroundColor: '#95a5a6' },
  btnSave: { backgroundColor: '#2ecc71' },
  btnText: { color: '#fff', fontWeight: 'bold' },
  // Estilos nuevos para la subida
  btnPick: { backgroundColor: '#3498db', padding: 12, borderRadius: 10, marginBottom: 15, alignItems: 'center' },
  btnPickText: { color: '#fff', fontWeight: 'bold' },
  preview: { width: 100, height: 100, alignSelf: 'center', marginBottom: 15, borderRadius: 10 }
});