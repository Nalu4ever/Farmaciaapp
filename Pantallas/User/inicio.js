import React, { useEffect, useState, useRef } from 'react';
import { 
  View, Text, FlatList, StyleSheet, TouchableOpacity, 
  ActivityIndicator, Image, Animated, TextInput, Alert 
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../../Constantes/Config';

export default function HomeScreen({ navigation }) {
  const [productos, setProductos] = useState([]);
  const [productosFiltrados, setProductosFiltrados] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [loading, setLoading] = useState(true);
  const [carrito, setCarrito] = useState([]);
  const insets = useSafeAreaInsets();
  const badgeScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    cargarProductos();

    // Refresco automático cada 30 segundos
    const intervalo = setInterval(() => {
      cargarProductos();
    }, 30000);

    return () => clearInterval(intervalo);
  }, []);

  const cargarProductos = async () => {
    try {
      const token = await AsyncStorage.getItem('userToken');

      if (!token) {
        navigation.replace('Login');
        return;
      }

    
      const response = await fetch(`${API_URL}/api/productos`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.status === 401 || response.status === 403) {
        Alert.alert('Sesión Expirada', 'Por favor inicia sesión de nuevo.');
        navigation.replace('Login');
        return;
      }

      const data = await response.json();
      setProductos(data);
      setProductosFiltrados(data);
      setLoading(false);

    } catch (err) {
      console.error("Error cargando productos:", err);
      setLoading(false);
    }
  };

  const handleSearch = (text) => {
    setBusqueda(text);
    const filtrados = productos.filter(item => 
      item.nombre.toLowerCase().includes(text.toLowerCase())
    );
    setProductosFiltrados(filtrados);
  };

  const agregarAlCarrito = (producto) => {
    Animated.sequence([
      Animated.timing(badgeScale, { toValue: 1.3, duration: 100, useNativeDriver: true }),
      Animated.timing(badgeScale, { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start();

    setCarrito(prev => {
      const existe = prev.find(item => item.id === producto.id);
      if (existe) {
        return prev.map(item => item.id === producto.id ? { ...item, cantidad: item.cantidad + 1 } : item);
      }
      return [...prev, { ...producto, cantidad: 1 }];
    });
  };

  const quitarDelCarrito = (producto) => {
    setCarrito(prev => {
      const existe = prev.find(item => item.id === producto.id);
      if (!existe) return prev;
      if (existe.cantidad === 1) return prev.filter(item => item.id !== producto.id);
      return prev.map(item => item.id === producto.id ? { ...item, cantidad: item.cantidad - 1 } : item);
    });
  };

  const totalItems = carrito.reduce((sum, item) => sum + item.cantidad, 0);
  const totalPagar = carrito.reduce((sum, item) => sum + (item.precio * item.cantidad), 0);

  const renderProducto = ({ item }) => {
    const prodEnCarrito = carrito.find(p => p.id === item.id);
    const cantidad = prodEnCarrito ? prodEnCarrito.cantidad : 0;

    return (
      <View style={styles.card}>
        <Image 
          source={{ uri: `${API_URL}/imagenes/${item.imagen}` }} 
          style={styles.prodImage} 
          resizeMode="contain" 
        />
        
        <View style={styles.infoContainer}>
          <Text style={styles.prodName}>{item.nombre}</Text>
          <Text style={styles.prodPrice}>C$ {parseFloat(item.precio).toFixed(2)}</Text>
        </View>

        <View style={styles.selectorContainer}>
          {cantidad > 0 && (
            <>
              <TouchableOpacity style={styles.btnMinus} onPress={() => quitarDelCarrito(item)}>
                <Text style={styles.btnText}>-</Text>
              </TouchableOpacity>
              <Text style={styles.quantityText}>{cantidad}</Text>
            </>
          )}
          <TouchableOpacity style={styles.btnPlus} onPress={() => agregarAlCarrito(item)}>
            <Text style={styles.btnText}>+</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Farmacia Thesla 💊</Text>
        <TouchableOpacity style={styles.profileIcon} onPress={() => navigation.navigate('Perfil')}>
          <Text style={{fontSize: 22}}>👤</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar medicamento..."
          value={busqueda}
          onChangeText={handleSearch}
          placeholderTextColor="#95a5a6"
        />
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#2ecc71" style={{ flex: 1 }} />
      ) : (
        <FlatList
          data={productosFiltrados}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderProducto}
          contentContainerStyle={[styles.listContent, { paddingBottom: 120 + insets.bottom }]}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No encontramos "{busqueda}"</Text>
          }
        />
      )}

      {totalItems > 0 && (
        <View style={[styles.footer, { paddingBottom: insets.bottom + 15 }]}>
          <TouchableOpacity 
            style={styles.cartBar}
            onPress={() => navigation.navigate('Carrito', { carrito })}
          >
            <View style={styles.cartInfo}>
              <Animated.View style={[styles.badge, { transform: [{ scale: badgeScale }] }]}>
                <Text style={styles.badgeText}>{totalItems}</Text>
              </Animated.View>
              <Text style={styles.barMainText}>Ver mi pedido</Text>
            </View>
            <Text style={styles.barTotalText}>C$ {totalPagar.toFixed(2)}</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FBFA' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, backgroundColor: '#FFF' },
  headerTitle: { fontSize: 22, fontWeight: 'bold', color: '#27ae60' },
  profileIcon: { backgroundColor: '#F0F2F1', padding: 10, borderRadius: 12 },
  searchContainer: { paddingHorizontal: 20, marginBottom: 15 },
  searchInput: { 
    backgroundColor: '#FFF', 
    paddingHorizontal: 20, 
    paddingVertical: 12, 
    borderRadius: 15, 
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#EEE',
    elevation: 2,
  },
  listContent: { paddingHorizontal: 20 },
  card: { backgroundColor: '#FFF', borderRadius: 18, padding: 14, flexDirection: 'row', alignItems: 'center', marginBottom: 14, elevation: 2 },
  prodImage: { width: 70, height: 70 },
  infoContainer: { flex: 1, marginLeft: 15 },
  prodName: { fontSize: 16, fontWeight: 'bold', color: '#2c3e50' },
  prodPrice: { fontSize: 15, color: '#2ecc71', fontWeight: 'bold', marginTop: 4 },
  selectorContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F1F3F2', borderRadius: 10, padding: 4 },
  btnPlus: { backgroundColor: '#2ecc71', width: 32, height: 32, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  btnMinus: { backgroundColor: '#E74C3C', width: 32, height: 32, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  btnText: { color: '#FFF', fontSize: 20, fontWeight: 'bold' },
  quantityText: { marginHorizontal: 10, fontSize: 16, fontWeight: 'bold', color: '#2c3e50' },
  emptyText: { textAlign: 'center', marginTop: 50, color: '#95a5a6', fontSize: 16 },
  footer: { position: 'absolute', bottom: 0, width: '100%', paddingHorizontal: 20 },
  cartBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 18, borderRadius: 22, backgroundColor: '#2c3e50', elevation: 10 },
  cartInfo: { flexDirection: 'row', alignItems: 'center' },
  badge: { backgroundColor: '#2ecc71', minWidth: 26, height: 26, borderRadius: 13, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  badgeText: { color: '#FFF', fontSize: 12, fontWeight: 'bold' },
  barMainText: { color: '#FFF', fontWeight: 'bold', fontSize: 16 },
  barTotalText: { color: '#FFF', fontSize: 17, fontWeight: 'bold' }
});