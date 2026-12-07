import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text, TextInput, TouchableOpacity,
  View
} from 'react-native';
import { supabaseRegister } from '../lib/supabase';
import { getSafeErrorMessage, isValidEmail, validatePassword } from '../utils/validators';

export default function RegisterUserScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleRegister() {
    const cleanEmail = email.trim().toLowerCase();

    if (!isValidEmail(cleanEmail)) {
      Alert.alert('Correo inválido', 'Ingresa un correo electrónico con formato válido.');
      return;
    }

    const passCheck = validatePassword(password);
    if (!passCheck.valid) {
      Alert.alert('Contraseña débil', passCheck.message);
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabaseRegister.auth.signUp({
        email: cleanEmail,
        password: password,
      });

      if (error) throw error;

      Alert.alert(
        '¡Atendero Registrado!',
        `La cuenta ${cleanEmail} ya puede iniciar sesión con permisos de Atendero.`,
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
      setEmail('');
      setPassword('');
    } catch (error) {
      Alert.alert(
        'Error al registrar',
        getSafeErrorMessage(error, 'No se pudo crear la cuenta del atendero.')
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Nuevo Atendero</Text>
      <Text style={styles.subtitle}>Acceso a Caja, Catálogo e Inventario (sin Finanzas)</Text>

      <TextInput
        style={styles.input}
        placeholder="Correo electrónico del empleado"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        maxLength={100}
      />

      <TextInput
        style={styles.input}
        placeholder="Contraseña (8+ chars, Mayús, minús y número)"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        maxLength={64}
      />

      <TouchableOpacity style={styles.button} onPress={handleRegister} disabled={loading}>
        {loading ? (
          <ActivityIndicator color="#FFF" />
        ) : (
          <Text style={styles.buttonText}>Registrar Atendero</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#F5F5F5', justifyContent: 'center' },
  title: { fontSize: 26, fontWeight: 'bold', color: '#333', textAlign: 'center', marginBottom: 5 },
  subtitle: { fontSize: 14, color: '#666', textAlign: 'center', marginBottom: 30 },
  input: { backgroundColor: '#FFF', padding: 15, borderRadius: 8, borderWidth: 1, borderColor: '#DDD', marginBottom: 15, fontSize: 16 },
  button: { backgroundColor: '#607D8B', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  buttonText: { color: '#FFF', fontWeight: 'bold', fontSize: 16 },
});