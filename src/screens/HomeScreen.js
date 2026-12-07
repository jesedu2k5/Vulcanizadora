import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { supabase } from '../lib/supabase';

export default function HomeScreen({ navigation }) {
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUserRole();
  }, []);

  async function fetchUserRole() {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .single();

        if (profile) {
          setRole(profile.role);
        }
      }
    } catch (error) {
      console.log('Error obteniendo rol:', error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    navigation.replace('Login'); 
  }

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4CAF50" />
        <Text style={{ marginTop: 10, color: '#666' }}>Verificando permisos...</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Panel Central</Text>
      <Text style={styles.subtitle}>
        Vulcanizadora El Rápido ({role === 'admin' ? 'Administrador' : 'Atendero'})
      </Text>
      
      {/* MÓDULOS OPERATIVOS: Visibles para Atenderos y Administrador */}
      <TouchableOpacity 
        style={[styles.menuButton, { backgroundColor: '#FF9800' }]} 
        onPress={() => navigation.navigate('POS')}
      >
        <Text style={styles.menuButtonText}>🛒 Caja / Punto de Venta</Text>
      </TouchableOpacity>

      <TouchableOpacity 
        style={[styles.menuButton, { backgroundColor: '#2196F3' }]} 
        onPress={() => navigation.navigate('InventoryList')}
      >
        <Text style={styles.menuButtonText}>📋 Ver Catálogo de Precios</Text>
      </TouchableOpacity>

      <TouchableOpacity 
        style={styles.menuButton} 
        onPress={() => navigation.navigate('Inventory')}
      >
        <Text style={styles.menuButtonText}>📦 Agregar Inventario</Text>
      </TouchableOpacity>

      {/* ZONA RESTRINGIDA: Solo visible para Administrador */}
      {role === 'admin' && (
        <>
          <TouchableOpacity 
            style={[styles.menuButton, { backgroundColor: '#9C27B0' }]} 
            onPress={() => navigation.navigate('Reports')}
          >
            <Text style={styles.menuButtonText}>📈 Finanzas y Reportes</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.menuButton, { backgroundColor: '#607D8B' }]} 
            onPress={() => navigation.navigate('RegisterUser')}
          >
            <Text style={styles.menuButtonText}>👥 Registrar Atendero</Text>
          </TouchableOpacity>
        </>
      )}
      
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>Cerrar Sesión</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F5F5F5' },
  container: { flexGrow: 1, padding: 20, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F5F5F5' },
  title: { fontSize: 28, fontWeight: 'bold', color: '#333' },
  subtitle: { fontSize: 16, color: '#666', marginBottom: 30 },
  menuButton: { backgroundColor: '#4CAF50', padding: 18, borderRadius: 10, width: '100%', alignItems: 'center', marginBottom: 15 },
  menuButtonText: { color: '#FFF', fontWeight: 'bold', fontSize: 18 },
  logoutButton: { backgroundColor: '#FF3B30', padding: 15, borderRadius: 8, width: '100%', alignItems: 'center', marginTop: 20 },
  logoutText: { color: '#FFF', fontWeight: 'bold', fontSize: 16 }
});