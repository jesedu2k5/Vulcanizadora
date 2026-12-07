import { useState } from 'react';
import { Alert, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from '../lib/supabase';

export default function RegisterScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleRegister() {
    if (!privacyAccepted) {
      Alert.alert('Atención', 'Debes aceptar el aviso de privacidad para registrarte.');
      return;
    }
    if (!email || !password) {
      Alert.alert('Atención', 'Por favor, llena todos los campos.');
      return;
    }

    setLoading(true);
    
    const { error } = await supabase.auth.signUp({
      email: email,
      password: password,
    });

    if (error) {
      Alert.alert('Error de Registro', error.message);
    } else {
      Alert.alert('¡Éxito!', 'Usuario registrado correctamente. Ya puedes iniciar sesión.');
      navigation.navigate('Login'); 
    }
    
    setLoading(false);
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Nuevo Empleado</Text>

      <TextInput
        style={styles.input}
        placeholder="Correo electrónico"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />

      <TextInput
        style={styles.input}
        placeholder="Contraseña (mínimo 6 caracteres)"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />

      <View style={styles.switchContainer}>
        <Switch
          value={privacyAccepted}
          onValueChange={setPrivacyAccepted}
          trackColor={{ false: '#767577', true: '#81b0ff' }}
          thumbColor={privacyAccepted ? '#2196F3' : '#f4f3f4'}
        />
        
        <View style={styles.privacyTextContainer}>
          <Text style={styles.switchText}>He leído y acepto el </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Privacy')}>
            <Text style={styles.linkText}>Aviso de Privacidad</Text>
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity 
        style={[styles.button, (!privacyAccepted || loading) && styles.buttonDisabled]} 
        onPress={handleRegister}
        disabled={!privacyAccepted || loading}
      >
        <Text style={styles.buttonText}>
          {loading ? 'Registrando...' : 'Registrar Cuenta'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, justifyContent: 'center', backgroundColor: '#F5F5F5' },
  title: { fontSize: 28, fontWeight: 'bold', marginBottom: 30, textAlign: 'center', color: '#333' },
  input: { backgroundColor: '#FFF', padding: 15, borderRadius: 8, marginBottom: 15, borderWidth: 1, borderColor: '#DDD', fontSize: 16 },
  switchContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 25, paddingRight: 20 },
  privacyTextContainer: { flexDirection: 'row', flexWrap: 'wrap', marginLeft: 10, flex: 1 },
  switchText: { fontSize: 14, color: '#555' },
  linkText: { fontSize: 14, color: '#2196F3', fontWeight: 'bold', textDecorationLine: 'underline' },
  button: { backgroundColor: '#2196F3', padding: 15, borderRadius: 8, alignItems: 'center' },
  buttonDisabled: { backgroundColor: '#A0C8EA' },
  buttonText: { color: '#FFF', fontSize: 18, fontWeight: 'bold' }
});