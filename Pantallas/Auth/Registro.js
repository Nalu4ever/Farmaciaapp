import React, { useState } from 'react';
import { 
  View, Text, TextInput, TouchableOpacity, 
  StyleSheet, Alert, ActivityIndicator, KeyboardAvoidingView, Platform 
} from 'react-native';
import { API_URL } from '../../Constantes/Config';

export default function RegistroScreen({ navigation }) {
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    // Validación rápida
    if (!nombre || !password) {
      Alert.alert("Campos obligatorios", "Por favor ingresa un nombre y una contraseña.");
      return;
    }

    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/api/registro`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre, email, password })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        Alert.alert('¡Éxito!', 'Usuario creado correctamente. Ya puedes iniciar sesión.', [
          { text: 'Ir al Login', onPress: () => navigation.navigate('Login') }
        ]);
      } else {
        Alert.alert('Error', data.error || data.message || 'No se pudo completar el registro');
      }
    } catch (error) {
      console.log("Error en fetch registro:", error);
      Alert.alert("Error de conexión", "Asegúrate de que el servidor esté encendido y en la misma red Wi-Fi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
      <View style={styles.card}>
        <Text style={styles.emoji}>💊</Text>
        <Text style={styles.title}>Crear Cuenta</Text>
        <Text style={styles.subtitle}>Regístrate para gestionar tus pedidos</Text>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Nombre de usuario *</Text>
          <TextInput 
            style={styles.input} 
            placeholder="Ej: DaniloQ" 
            onChangeText={setNombre} 
            value={nombre}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Email (Opcional)</Text>
          <TextInput 
            style={styles.input} 
            placeholder="correo@ejemplo.com" 
            onChangeText={setEmail} 
            value={email}
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Contraseña *</Text>
          <TextInput 
            style={styles.input} 
            placeholder="********" 
            onChangeText={setPassword} 
            value={password}
            secureTextEntry 
          />
        </View>
        
        <TouchableOpacity 
          style={[styles.button, loading && { backgroundColor: '#a5d6a7' }]} 
          onPress={handleRegister}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.buttonText}>REGISTRARSE</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity 
          onPress={() => navigation.navigate('Login')}
          style={styles.loginLink}
        >
          <Text style={styles.loginLinkText}>
            ¿Ya tienes cuenta? <Text style={{fontWeight: 'bold', color: '#2ecc71'}}>Inicia sesión</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa', justifyContent: 'center', padding: 20 },
  card: {
    backgroundColor: 'white',
    borderRadius: 30,
    padding: 25,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  emoji: { fontSize: 40, textAlign: 'center', marginBottom: 10 },
  title: { fontSize: 26, fontWeight: 'bold', textAlign: 'center', color: '#2c3e50', marginBottom: 5 },
  subtitle: { fontSize: 14, textAlign: 'center', color: '#7f8c8d', marginBottom: 25 },
  inputGroup: { marginBottom: 15 },
  label: { fontSize: 12, fontWeight: 'bold', color: '#95a5a6', marginBottom: 5, marginLeft: 5 },
  input: { 
    backgroundColor: '#f9f9f9',
    borderWidth: 1, 
    borderColor: '#eee', 
    padding: 15, 
    borderRadius: 15,
    fontSize: 16,
    color: '#2c3e50'
  },
  button: { 
    backgroundColor: '#2ecc71', 
    padding: 18, 
    borderRadius: 15, 
    alignItems: 'center',
    marginTop: 10,
    elevation: 3
  },
  buttonText: { color: 'white', fontWeight: 'bold', fontSize: 16, letterSpacing: 1 },
  loginLink: { marginTop: 20, alignItems: 'center' },
  loginLinkText: { color: '#7f8c8d', fontSize: 14 }
});