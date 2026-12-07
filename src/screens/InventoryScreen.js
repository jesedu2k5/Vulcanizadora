import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Alert, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from '../lib/supabase'; // Importamos la conexión a tu base de datos
import { sanitizeText } from '../utils/validators';
import { parsePositiveDecimal } from '../utils/validators';

export default function InventoryScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  
  // Estados para el formulario
  const [modalVisible, setModalVisible] = useState(false);
  const [isExisting, setIsExisting] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ barcode: '', name: '', price: '', stock: '' });

  if (!permission) return <View style={styles.container} />;
  
  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.text}>Necesitamos permiso para usar la cámara.</Text>
        <TouchableOpacity style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>Otorgar Permiso</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Se ejecuta al leer el código
  const handleBarcodeScanned = async ({ type, data }) => {
    setScanned(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    
    // Buscamos si el código ya existe en Supabase
    const { data: existingProduct, error } = await supabase
      .from('inventory')
      .select('*')
      .eq('barcode', data)
      .single();

    if (existingProduct) {
      // Si existe, precargamos los datos para actualizar el stock
      setFormData({
        barcode: existingProduct.barcode,
        name: existingProduct.name,
        price: existingProduct.price.toString(),
        stock: existingProduct.stock.toString(),
      });
      setIsExisting(true);
    } else {
      // Si es nuevo, dejamos el formulario en blanco
      setFormData({ barcode: data, name: '', price: '', stock: '' });
      setIsExisting(false);
    }
    
    setModalVisible(true); // Abrimos el formulario
  };

  // Función para guardar o actualizar en Supabase
  const handleSave = async () => {
    if (!formData.name || !formData.price || !formData.stock) {
      Alert.alert('Atención', 'Por favor llena todos los campos.');
      return;
    }

    setLoading(true);

    if (isExisting) {
      // Actualizar producto existente
      const { error } = await supabase
        .from('inventory')
        .update({
          name: formData.name,
          price: parseFloat(formData.price),
          stock: parseInt(formData.stock, 10)
        })
        .eq('barcode', formData.barcode);

      if (error) Alert.alert('Error', error.message);
      else Alert.alert('Actualizado', 'Inventario modificado correctamente.');
    } else {
      // Crear producto nuevo (por defecto le asignamos 'refaccion'[cite: 5])
      const { error } = await supabase
        .from('inventory')
        .insert([{
          barcode: formData.barcode,
          name: formData.name,
          item_type: 'refaccion',
          price: parseFloat(formData.price),
          stock: parseInt(formData.stock, 10)
        }]);

      if (error) Alert.alert('Error', error.message);
      else Alert.alert('Guardado', 'Nuevo producto registrado en la base de datos.');
    }

    setLoading(false);
    setModalVisible(false);
    setScanned(false);
  };

  return (
    <View style={styles.container}>
      <CameraView
        style={styles.camera}
        facing="back"
        onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
        barcodeScannerSettings={{ barcodeTypes: ["ean13", "ean8", "upc_a", "upc_e", "qr"] }}
      >
        <View style={styles.overlay}>
          <View style={styles.scanFrame} />
          <Text style={styles.instructionText}>Apunta al código de barras</Text>
        </View>

        {scanned && !modalVisible && (
          <TouchableOpacity style={styles.scanAgainButton} onPress={() => setScanned(false)}>
            <Text style={styles.scanAgainText}>Escanear de nuevo</Text>
          </TouchableOpacity>
        )}
      </CameraView>

      {/* Formulario Emergente (Modal) */}
      <Modal visible={modalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalBackground}>
          <ScrollView contentContainerStyle={styles.modalContainer}>
            <Text style={styles.modalTitle}>
              {isExisting ? 'Actualizar Inventario' : 'Registrar Refacción'}
            </Text>
            
            <Text style={styles.label}>Código Escaneado:</Text>
            <Text style={styles.barcodeText}>{formData.barcode}</Text>

            <TextInput
              style={styles.input}
              placeholder="Nombre (Ej. Llanta Michelin...)"
              value={formData.name}
              onChangeText={(text) => setFormData({ ...formData, name: text })}
            />
            
            <TextInput
              style={styles.input}
              placeholder="Precio de venta ($)"
              value={formData.price}
              keyboardType="numeric"
              onChangeText={(text) => setFormData({ ...formData, price: text })}
            />
            
            <TextInput
              style={styles.input}
              placeholder="Cantidad en Stock"
              value={formData.stock}
              keyboardType="numeric"
              onChangeText={(text) => setFormData({ ...formData, stock: text })}
            />

            <TouchableOpacity 
              style={[styles.button, loading && { backgroundColor: '#999' }]} 
              onPress={handleSave}
              disabled={loading}
            >
              <Text style={styles.buttonText}>{loading ? 'Guardando...' : 'Guardar'}</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.button, { backgroundColor: '#FF3B30', marginTop: 10 }]} 
              onPress={() => { setModalVisible(false); setScanned(false); }}
              disabled={loading}
            >
              <Text style={styles.buttonText}>Cancelar</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  camera: { flex: 1, width: '100%' },
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'transparent' },
  scanFrame: { width: 250, height: 150, borderWidth: 2, borderColor: '#4CAF50', marginBottom: 20 },
  instructionText: { color: '#FFF', fontSize: 16, fontWeight: 'bold', backgroundColor: 'rgba(0,0,0,0.5)', padding: 10, borderRadius: 8 },
  scanAgainButton: { position: 'absolute', bottom: 40, alignSelf: 'center', backgroundColor: '#2196F3', padding: 15, borderRadius: 8 },
  scanAgainText: { color: '#FFF', fontWeight: 'bold', fontSize: 16 },
  
  // Estilos del Modal
  modalBackground: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 20 },
  modalContainer: { backgroundColor: '#FFF', padding: 20, borderRadius: 10, elevation: 5 },
  modalTitle: { fontSize: 22, fontWeight: 'bold', marginBottom: 15, textAlign: 'center' },
  label: { fontSize: 14, color: '#666', marginBottom: 5 },
  barcodeText: { fontSize: 16, fontWeight: 'bold', marginBottom: 15, color: '#333' },
  input: { backgroundColor: '#F5F5F5', padding: 15, borderRadius: 8, marginBottom: 15, borderWidth: 1, borderColor: '#DDD', fontSize: 16 },
  button: { backgroundColor: '#4CAF50', padding: 15, borderRadius: 8, alignItems: 'center' },
  buttonText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' }
});