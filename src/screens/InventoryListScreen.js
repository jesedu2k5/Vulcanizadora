import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from '../lib/supabase';

export default function InventoryListScreen() {
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Se ejecuta al cargar la pantalla
  useEffect(() => {
    fetchInventory();
  }, []);

  async function fetchInventory() {
    setLoading(true);
    const { data, error } = await supabase
      .from('inventory')
      .select('*')
      .order('name', { ascending: true });
    
    if (!error && data) {
      setInventory(data);
    }
    setLoading(false);
  }

  // Filtro de búsqueda (por nombre o código de barras)
  const filteredInventory = inventory.filter(item => 
    item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (item.barcode && item.barcode.includes(searchQuery))
  );

  const renderItem = ({ item }) => {
    const isLowStock = item.stock < 5; // Regla de negocio del Sprint 2

    return (
      <View style={styles.card}>
        <View style={styles.infoContainer}>
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.detail}>Precio: ${item.price}</Text>
          <Text style={styles.detail}>Código: {item.barcode}</Text>
        </View>
        
        {/* Indicador visual de alerta */}
        <View style={[styles.stockBadge, isLowStock ? styles.stockLow : styles.stockNormal]}>
          <Text style={styles.stockText}>{item.stock} pzas</Text>
          {isLowStock && <Text style={styles.alertText}>¡Bajo Stock!</Text>}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.searchInput}
        placeholder="Buscar por nombre o código..."
        value={searchQuery}
        onChangeText={setSearchQuery}
      />

      <TouchableOpacity style={styles.refreshButton} onPress={fetchInventory}>
        <Text style={styles.refreshText}>Actualizar Lista</Text>
      </TouchableOpacity>

      {loading ? (
        <ActivityIndicator size="large" color="#2196F3" style={{ marginTop: 20 }} />
      ) : (
        <FlatList
          data={filteredInventory}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          ListEmptyComponent={<Text style={styles.emptyText}>No se encontraron productos.</Text>}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 15, backgroundColor: '#F5F5F5' },
  searchInput: { backgroundColor: '#FFF', padding: 15, borderRadius: 8, borderWidth: 1, borderColor: '#DDD', marginBottom: 15, fontSize: 16 },
  refreshButton: { backgroundColor: '#2196F3', padding: 12, borderRadius: 8, alignItems: 'center', marginBottom: 15 },
  refreshText: { color: '#FFF', fontWeight: 'bold' },
  card: { backgroundColor: '#FFF', padding: 15, borderRadius: 10, marginBottom: 15, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', elevation: 2 },
  infoContainer: { flex: 1 },
  name: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 5 },
  detail: { fontSize: 14, color: '#666' },
  stockBadge: { padding: 10, borderRadius: 8, alignItems: 'center', minWidth: 80 },
  stockNormal: { backgroundColor: '#E8F5E9' }, // Verde claro
  stockLow: { backgroundColor: '#FFEBEE' }, // Rojo claro (Alerta)
  stockText: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  alertText: { fontSize: 12, color: '#D32F2F', fontWeight: 'bold', marginTop: 4 },
  emptyText: { textAlign: 'center', marginTop: 20, fontSize: 16, color: '#666' }
});