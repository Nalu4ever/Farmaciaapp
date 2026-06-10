import React, { useState, useEffect } from 'react'; // Añadido useEffect
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../../Constantes/Config';

export default function LoginScreen({ navigation }) {
  const [nombreUsuario, setUsername] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    const checkExistingSession = async () => {
      const token = await AsyncStorage.getItem('userToken');
      const userData = await AsyncStorage.getItem('userData');
      if (token && userData) {
        const user = JSON.parse(userData);
        // Si ya hay sesión válida, saltamos el login de inmediato
        if (user.rol === 'admin' || user.rol === 'vendedor') {
          navigation.replace('Admin');
        } else {
          navigation.replace('Home');
        }
      }
    };
    checkExistingSession();
  }, []);

  const handleLogin = async () => {
    if (!nombreUsuario || !password) {
      Alert.alert('Atención', 'Por favor ingresa usuario y contraseña');
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/login`, { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: nombreUsuario,
          password: password
        })
      });

      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        Alert.alert('Error', 'El servidor respondió con un error de formato.');
        return;
      }

      const data = await response.json();

      if (data.success && data.token) {
        await AsyncStorage.setItem('userToken', data.token); 
        await AsyncStorage.setItem('userData', JSON.stringify(data.user)); 
        
        console.log("Sesión iniciada. Rol:", data.user.rol);

        if (data.user.rol === 'admin' || data.user.rol === 'vendedor') {
          navigation.replace('Admin'); 
        } else {
          navigation.replace('Home');
        }

      } else {
        Alert.alert('Acceso Denegado', data.message || 'Credenciales incorrectas');
      }

    } catch (error) {
      console.error("Error de conexión:", error);
      Alert.alert('Error', 'No se pudo conectar al servidor.');
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}
    >
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.logo}>💊 FarmaApp</Text>
        
        <TextInput 
          style={styles.input} 
          placeholder="Usuario" 
          autoCapitalize="none"
          value={nombreUsuario}
          onChangeText={setUsername}
        />
        
        <TextInput 
          style={styles.input} 
          placeholder="Contraseña" 
          secureTextEntry 
          value={password}
          onChangeText={setPassword}
        />

        <TouchableOpacity style={styles.button} onPress={handleLogin}>
          <Text style={styles.buttonText}>Entrar</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate('Registro')}>
          <Text style={styles.registroLink}>¿No tienes cuenta? Regístrate aquí</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', padding: 20, backgroundColor: '#fff' },
  logo: { fontSize: 32, fontWeight: 'bold', textAlign: 'center', marginBottom: 40, color: '#2ecc71' },
  input: { borderBottomWidth: 1, borderColor: '#ccc', marginBottom: 20, padding: 10 },
  button: { backgroundColor: '#2ecc71', padding: 15, borderRadius: 10, marginTop: 10 },
  buttonText: { color: '#fff', textAlign: 'center', fontWeight: 'bold' },
  registroLink: { textAlign: 'center', marginTop: 20, color: '#3498db' }
});