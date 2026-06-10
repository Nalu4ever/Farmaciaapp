import React, { useState, useEffect } from 'react';
import { 
  View, Text, FlatList, StyleSheet, TouchableOpacity, Image, Alert, ActivityIndicator, Modal 
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { API_URL } from '../../Constantes/Config';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function CartScreen({ route, navigation }) {
  // 1. Obtenemos el carrito de los parámetros de navegación
  const { carrito = [] } = route?.params || {}; 
  const insets = useSafeAreaInsets();
  
  // Estados de carga y usuario
  const [procesando, setProcesando] = useState(false);
  const [usuario, setUsuario] = useState(null);

  useEffect(() => {
    const cargarUsuario = async () => {
      try {
        const valor = await AsyncStorage.getItem('userData');
        if (valor !== null) {
          setUsuario(JSON.parse(valor));
        }
      } catch (e) {
        console.error("Error al recuperar usuario de AsyncStorage:", e);
      }
    };
    cargarUsuario();
  }, []);

  // Cálculos de montos
  const subtotal = carrito.reduce((sum, item) => sum + (item.precio * item.cantidad), 0);
  const envio = subtotal > 0 ? 30.00 : 0; 
  const total = subtotal + envio;

  const confirmarCompra = async () => {
    // Validación de seguridad local
    if (!usuario) {
      Alert.alert("Sesión requerida", "Inicia sesión para poder comprar.");
      return;
    }

    setProcesando(true); 

    try {
      const token = await AsyncStorage.getItem('userToken');

      // 1. VALIDACIÓN DE STOCK: Llamamos al servidor antes de procesar
      // Usamos /api/ para coincidir con el backend corregido
      const resValidar = await fetch(`${API_URL}/api/productos`, {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      const productosDB = await resValidar.json();

      // CORRECCIÓN CLAVE: Si el servidor falla (404), productosDB no será un Array
      if (!Array.isArray(productosDB)) {
         throw new Error("El inventario no está disponible. Revisa la conexión.");
      }

      let stockDisponible = true;
      let productoSinStock = "";

      for (const item of carrito) {
        const dbInfo = productosDB.find(p => p.id === item.id);
        // Si no existe el producto o la cantidad pedida supera el stock de la DB
        if (!dbInfo || dbInfo.stock < item.cantidad) {
          stockDisponible = false;
          productoSinStock = item.nombre;
          break;
        }
      }

      if (!stockDisponible) {
        setProcesando(false);
        Alert.alert("Stock insuficiente", `Lo sentimos, ya no hay suficientes unidades de: ${productoSinStock}.`);
        return;
      }

      // 2. PROCESAR EL PEDIDO
      const resCompra = await fetch(`${API_URL}/api/confirmar-compra`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          productos: carrito,
          usuario_id: usuario.id,
          total: total 
        })
      });

      const dataFinal = await resCompra.json();
      
      if (resCompra.ok) {
        setProcesando(false);
        // Pequeño delay para que el usuario vea el éxito tras cerrar el modal
        setTimeout(() => {
          Alert.alert("¡Éxito!", "Pedido confirmado. Puedes verlo en tu historial.");
          navigation.navigate('Home'); 
        }, 300);
      } else {
        throw new Error(dataFinal.error || "No se pudo completar la compra.");
      }

    } catch (error) {
      setProcesando(false);
      console.error("Error en confirmarCompra:", error);
      Alert.alert("Fallo en el pedido", error.message || "Error de conexión con el servidor.");
    }
  };

  const renderItem = ({ item }) => (
    <View style={styles.cartItem}>
      <Image 
        source={{ uri: `${API_URL}/imagenes/${item.imagen}` }} 
        style={styles.itemImage} 
        resizeMode="contain" 
      />
      <View style={styles.itemInfo}>
        <Text style={styles.itemName}>{item.nombre}</Text>
        <Text style={styles.itemQty}>
          {item.cantidad} x C$ {parseFloat(item.precio).toFixed(2)}
        </Text>
      </View>
      <Text style={styles.itemSubtotal}>
        C$ {(item.precio * item.cantidad).toFixed(2)}
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Modal visible={procesando} transparent={true} animationType="fade">
        <View style={styles.modalLoadingContainer}>
          <View style={styles.modalLoadingContent}>
            <ActivityIndicator size="large" color="#2ecc71" />
            <Text style={styles.loadingText}>Procesando pedido...</Text>
            <Text style={styles.subLoadingText}>Verificando stock en Farmacia Thesla</Text>
          </View>
        </View>
      </Modal>

      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtnWrapper}>
          <Text style={styles.backBtn}>⬅️</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Resumen de Compra</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* LISTA DE PRODUCTOS */}
      <FlatList
        data={carrito}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>Tu carrito está vacío</Text>
          </View>
        }
      />

      {/* RESUMEN Y BOTÓN FINAL */}
      <View style={[styles.summaryContainer, { paddingBottom: insets.bottom + 20 }]}>
        <View style={styles.row}>
          <Text style={styles.label}>Subtotal</Text>
          <Text style={styles.value}>C$ {subtotal.toFixed(2)}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Costo de Envío</Text>
          <Text style={styles.value}>C$ {envio.toFixed(2)}</Text>
        </View>
        
        <View style={[styles.row, styles.totalRow]}>
          <Text style={styles.totalLabel}>Total a Pagar</Text>
          <Text style={styles.totalValue}>C$ {total.toFixed(2)}</Text>
        </View>

        <TouchableOpacity 
          style={[styles.checkoutBtn, (procesando || carrito.length === 0) && styles.btnDisabled]}
          onPress={confirmarCompra}
          disabled={procesando || carrito.length === 0}
        >
          <Text style={styles.checkoutBtnText}>Confirmar Pedido</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  header: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    padding: 20, 
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0'
  },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#2c3e50' },
  backBtnWrapper: { padding: 5 },
  backBtn: { fontSize: 24 },
  listContent: { padding: 20 },
  cartItem: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    marginBottom: 15, 
    paddingBottom: 15, 
    borderBottomWidth: 1, 
    borderBottomColor: '#F9F9F9' 
  },
  itemImage: { width: 60, height: 60 },
  itemInfo: { flex: 1, marginLeft: 15 },
  itemName: { fontSize: 16, fontWeight: 'bold', color: '#2c3e50' },
  itemQty: { fontSize: 14, color: '#7f8c8d', marginTop: 2 },
  itemSubtotal: { fontSize: 15, fontWeight: 'bold', color: '#27ae60' },
  emptyContainer: { alignItems: 'center', marginTop: 50 },
  emptyText: { fontSize: 16, color: '#95a5a6' },
  summaryContainer: { 
    backgroundColor: '#FDFDFD', 
    padding: 25, 
    borderTopLeftRadius: 30, 
    borderTopRightRadius: 30, 
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 5
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  label: { color: '#7f8c8d', fontSize: 15 },
  value: { fontWeight: '600', fontSize: 15, color: '#2c3e50' },
  totalRow: { marginTop: 10, paddingTop: 15, borderTopWidth: 1, borderTopColor: '#EEE' },
  totalLabel: { fontSize: 18, fontWeight: 'bold', color: '#2c3e50' },
  totalValue: { fontSize: 22, fontWeight: 'bold', color: '#2ecc71' },
  checkoutBtn: { 
    backgroundColor: '#2ecc71', 
    padding: 18, 
    borderRadius: 18, 
    marginTop: 15, 
    alignItems: 'center',
    shadowColor: '#2ecc71',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5
  },
  btnDisabled: { backgroundColor: '#bdc3c7', shadowOpacity: 0 },
  checkoutBtnText: { color: '#FFF', fontSize: 18, fontWeight: 'bold' },
  modalLoadingContainer: { 
    flex: 1, 
    backgroundColor: 'rgba(0,0,0,0.5)', 
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  modalLoadingContent: { 
    backgroundColor: '#FFF', 
    padding: 30, 
    borderRadius: 25, 
    alignItems: 'center',
    width: '80%'
  },
  loadingText: { marginTop: 15, fontWeight: 'bold', fontSize: 17, color: '#2c3e50' },
  subLoadingText: { marginTop: 5, fontSize: 13, color: '#95a5a6' }
});