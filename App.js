import React, { useState, useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Importaciones existentes
import LoginScreen from './Pantallas/Auth/Login.js';
import HomeScreen from './Pantallas/User/inicio.js';
import CartScreen from './Pantallas/User/Carrito.js';
import ProfileScreen from './Pantallas/User/Perfil.js';
import RegistroScreen from './Pantallas/Auth/Registro.js';
import HistoryScreen from './Pantallas/User/Historial.js';

// Administración
import AdminScreen from './Pantallas/Admin/PantallaAdmin.js'; 
import GestionUsuariosScreen from './Pantallas/Admin/GestionUsuarios.js';
import InventoryAdmin from './Pantallas/Admin/InventarioAdmin.js'; 
import Sells from './Pantallas/Admin/Ventas.js';
import PedidosScreen from './Pantallas/Admin/GestiondePedidos.js'; // Asegúrate que el nombre de archivo coincida

const Stack = createNativeStackNavigator();

export default function App() {
  const [loading, setLoading] = useState(true);
  const [rutaInicial, setRutaInicial] = useState('Login');

  useEffect(() => {
    const verificarSesion = async () => {
      try {
        const token = await AsyncStorage.getItem('userToken');
        const userData = await AsyncStorage.getItem('userData');

        if (token && userData) {
          const user = JSON.parse(userData);
          // CORRECCIÓN AQUÍ: Cambié 'AdminDashboard' por 'Admin' para que coincida con el Stack.Screen
          if (user.rol === 'admin' || user.rol === 'vendedor') {
            setRutaInicial('Admin'); 
          } else {
            setRutaInicial('Home');
          }
        }
      } catch (e) {
        console.error("Error al verificar sesión inicial:", e);
      } finally {
        setLoading(false);
      }
    };

    verificarSesion();
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
        <ActivityIndicator size="large" color="#2ecc71" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Stack.Navigator initialRouteName={rutaInicial}>
          
          {/* PANTALLAS DE ACCESO PÚBLICO */}
          <Stack.Screen 
            name="Login" 
            component={LoginScreen} 
            options={{ headerShown: false }} 
          />
          <Stack.Screen 
            name="Registro" 
            component={RegistroScreen} 
            options={{ title: 'Crear Cuenta' }}
          />

          {/* PANTALLAS DEL CLIENTE */}
          <Stack.Screen 
            name="Home" 
            component={HomeScreen} 
            options={{ headerShown: false }} 
          />
          <Stack.Screen 
            name="Carrito" 
            component={CartScreen} 
            options={{ title: 'Mi Carrito' }}
          />
          <Stack.Screen 
            name="Perfil" 
            component={ProfileScreen} 
            options={{ title: 'Mi Perfil' }}
          />
          <Stack.Screen 
            name="Historial" 
            component={HistoryScreen} 
            options={{ title: 'Historial de Compra' }}
          />

          {/* PANTALLAS DEL ADMINISTRADOR Y VENDEDOR */}
          <Stack.Screen 
            name="Admin" 
            component={AdminScreen} 
            options={{ headerShown: false }} 
          />
          <Stack.Screen 
            name="GestionUsuarios" 
            component={GestionUsuariosScreen} 
            options={{ title: 'Gestionar Personal' }} 
          />
          <Stack.Screen 
            name="InventarioAdmin" 
            component={InventoryAdmin} 
            options={{ title: 'Administrar Inventario' }} 
          />
          <Stack.Screen 
            name="Ventas" 
            component={Sells} 
            options={{ title: 'Historial de Ventas' }}
          />
          <Stack.Screen 
            name="Pedidos" 
            component={PedidosScreen} 
            options={{ title: 'Gestión de Pedidos' }}
          />

        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
