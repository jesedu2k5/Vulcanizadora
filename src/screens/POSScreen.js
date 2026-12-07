import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { supabase } from '../lib/supabase';
import {
  getSafeErrorMessage,
  parsePositiveDecimal,
  parsePositiveInt,
  sanitizeText
} from '../utils/validators';

const PRECIOS = {
  desponchadura_obra: 40,
  parche_material: 20,
  balanceo_obra: 100,
  plomo_oz: 15,
  valvula: 40,
};

export default function POSScreen() {
  const [cart, setCart] = useState([]);
  const [isScanning, setIsScanning] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();

  const [serviceModal, setServiceModal] = useState({ visible: false, type: '' });
  const [config, setConfig] = useState({ qty: '1', rinType: 'fierro', oz: '' });

  const addToCart = (item) => {
    setCart((prevCart) => {
      const existingIndex = prevCart.findIndex(
        (c) => item.barcode && c.barcode === item.barcode
      );
      if (existingIndex >= 0) {
        const updated = [...prevCart];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: Number((updated[existingIndex].quantity + item.quantity).toFixed(2)),
        };
        return updated;
      }
      return [...prevCart, { ...item, cartId: `${Date.now()}-${Math.random()}` }];
    });
  };

  const removeFromCart = (cartId) => {
    setCart((prev) => prev.filter((item) => item.cartId !== cartId));
  };

  const total = cart.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0);

  const handleBarcodeScanned = async ({ data }) => {
    setIsScanning(false);
    const cleanBarcode = sanitizeText(data, 64);

    if (!cleanBarcode) {
      Alert.alert('Código inválido', 'No se pudo leer el código de barras.');
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    try {
      const { data: product, error } = await supabase
        .from('inventory')
        .select('barcode, name, price, stock, item_type')
        .eq('barcode', cleanBarcode)
        .single();

      if (error || !product) {
        Alert.alert('No encontrado', 'Este código no está registrado en el inventario.');
        return;
      }

      if (Number(product.stock) <= 0) {
        Alert.alert('Sin Stock', 'No hay existencias disponibles de este producto.');
        return;
      }

      addToCart({
        barcode: product.barcode,
        name: product.name,
        price: Number(product.price),
        type: product.item_type,
        quantity: 1,
      });
    } catch (error) {
      Alert.alert('Error', getSafeErrorMessage(error, 'No se pudo consultar el producto.'));
    }
  };

  const openCamera = async () => {
    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) {
        Alert.alert('Permiso requerido', 'Necesitas permitir acceso a la cámara para escanear.');
        return;
      }
    }
    setIsScanning(true);
  };

  const handleCheckout = async () => {
    if (isProcessing) return;
    if (cart.length === 0) {
      Alert.alert('Atención', 'El carrito está vacío.');
      return;
    }

    setIsProcessing(true);
    try {
      const { data, error } = await supabase.rpc('procesar_venta', {
        p_total: total,
        p_carrito: cart,
      });

      if (error) throw error;

      const totalCobrado = data?.total_cobrado ?? total;
      Alert.alert('¡Venta Exitosa!', `Total cobrado: $${Number(totalCobrado).toFixed(2)}`);
      setCart([]);
    } catch (error) {
      Alert.alert('Error al cobrar', getSafeErrorMessage(error, 'No se pudo procesar la venta.'));
    } finally {
      setIsProcessing(false);
    }
  };

  const confirmService = () => {
    if (serviceModal.type === 'desponchadura') {
      const qtyNum = parsePositiveInt(config.qty, 20);
      if (qtyNum === null) {
        Alert.alert('Cantidad inválida', 'Ingresa un número entero de parches entre 1 y 20.');
        return;
      }
      addToCart({
        name: 'Mano de Obra: Desponchadura',
        price: PRECIOS.desponchadura_obra,
        type: 'servicio',
        barcode: 'SERV-DESP',
        quantity: 1,
      });
      addToCart({
        name: 'Material: Parche',
        price: PRECIOS.parche_material,
        type: 'refaccion',
        barcode: 'PARCHE-01',
        quantity: qtyNum,
      });
    } else if (serviceModal.type === 'balanceo') {
      if (config.rinType === 'aluminio') {
        const ozText = String(config.oz ?? '').trim();
        let ozNum = 0;
        if (ozText !== '' && ozText !== '0') {
          ozNum = parsePositiveDecimal(ozText, 50);
          if (ozNum === null) {
            Alert.alert('Onzas inválidas', 'Ingresa una cantidad válida de onzas (ej. 2.5, máximo 50).');
            return;
          }
        }
        addToCart({
          name: 'Mano de Obra: Balanceo (aluminio)',
          price: PRECIOS.balanceo_obra,
          type: 'servicio',
          barcode: 'SERV-BAL-ALUM',
          quantity: 1,
        });
        if (ozNum > 0) {
          addToCart({
            name: 'Material: Plomo (oz)',
            price: PRECIOS.plomo_oz,
            type: 'refaccion',
            barcode: 'PLOMO-OZ',
            quantity: ozNum,
          });
        }
      } else {
        addToCart({
          name: 'Mano de Obra: Balanceo (fierro)',
          price: PRECIOS.balanceo_obra,
          type: 'servicio',
          barcode: 'SERV-BAL-FIERRO',
          quantity: 1,
        });
      }
    } else if (serviceModal.type === 'valvula') {
      const qtyNum = parsePositiveInt(config.qty, 20);
      if (qtyNum === null) {
        Alert.alert('Cantidad inválida', 'Ingresa un número entero de válvulas entre 1 y 20.');
        return;
      }
      addToCart({
        name: 'Válvula Nueva',
        price: PRECIOS.valvula,
        type: 'refaccion',
        barcode: 'VALVULA-01',
        quantity: qtyNum,
      });
    }

    setServiceModal({ visible: false, type: '' });
  };

  const renderCartItem = ({ item }) => (
    <View style={styles.cartItem}>
      <View style={{ flex: 1 }}>
        <Text style={styles.cartItemText}>{item.name}</Text>
        <Text style={styles.cartItemSub}>
          Cant: {item.quantity} | {item.type === 'refaccion' ? '📦 Descuenta Stock' : '🔧 Solo Servicio'}
        </Text>
      </View>
      <View style={styles.cartItemRight}>
        <Text style={styles.cartItemPrice}>${(item.price * item.quantity).toFixed(2)}</Text>
        <TouchableOpacity onPress={() => removeFromCart(item.cartId)}>
          <Text style={styles.deleteText}>❌</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Taller y Servicios</Text>
      <View style={styles.quickButtonsContainer}>
        <TouchableOpacity
          style={styles.quickButton}
          onPress={() => {
            setConfig({ qty: '1', rinType: 'fierro', oz: '' });
            setServiceModal({ visible: true, type: 'desponchadura' });
          }}
        >
          <Text style={styles.quickButtonText}>Desponchadura</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.quickButton}
          onPress={() => {
            setConfig({ qty: '1', rinType: 'fierro', oz: '' });
            setServiceModal({ visible: true, type: 'balanceo' });
          }}
        >
          <Text style={styles.quickButtonText}>Balanceo</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.quickButton, { backgroundColor: '#FF9800' }]}
          onPress={() => {
            setConfig({ qty: '1', rinType: 'fierro', oz: '' });
            setServiceModal({ visible: true, type: 'valvula' });
          }}
        >
          <Text style={styles.quickButtonText}>Válvulas</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.scanButton} onPress={openCamera}>
        <Text style={styles.scanButtonText}>📷 Escanear Llantas / Refacciones</Text>
      </TouchableOpacity>

      <Text style={styles.sectionTitle}>Ticket de Venta</Text>
      <View style={styles.cartContainer}>
        <FlatList
          data={cart}
          keyExtractor={(item) => item.cartId}
          renderItem={renderCartItem}
          ListEmptyComponent={<Text style={styles.emptyText}>Ticket vacío.</Text>}
        />
      </View>

      <View style={styles.footer}>
        <Text style={styles.totalText}>Total: ${total.toFixed(2)}</Text>
        <TouchableOpacity
          style={[styles.checkoutButton, isProcessing && { opacity: 0.6 }]}
          onPress={handleCheckout}
          disabled={isProcessing}
        >
          {isProcessing ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.checkoutText}>Cobrar</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* MODAL DINÁMICO CON VALIDACIÓN */}
      <Modal visible={serviceModal.visible} transparent={true} animationType="fade">
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {serviceModal.type === 'desponchadura'
                ? 'Detalle de Desponchadura'
                : serviceModal.type === 'balanceo'
                ? 'Detalle de Balanceo'
                : 'Válvulas Nuevas'}
            </Text>

            {(serviceModal.type === 'desponchadura' || serviceModal.type === 'valvula') && (
              <View>
                <Text style={styles.label}>
                  {serviceModal.type === 'desponchadura'
                    ? '¿Cuántos parches usaste?'
                    : '¿Cuántas válvulas pusiste?'}
                </Text>
                <TextInput
                  style={styles.input}
                  keyboardType="number-pad"
                  maxLength={2}
                  value={config.qty}
                  onChangeText={(val) => setConfig({ ...config, qty: val.replace(/[^0-9]/g, '') })}
                />
              </View>
            )}

            {serviceModal.type === 'balanceo' && (
              <View>
                <Text style={styles.label}>Tipo de Rin:</Text>
                <View style={styles.row}>
                  <TouchableOpacity
                    style={[styles.rinBtn, config.rinType === 'fierro' && styles.rinBtnActive]}
                    onPress={() => setConfig({ ...config, rinType: 'fierro', oz: '' })}
                  >
                    <Text style={[styles.rinText, config.rinType === 'fierro' && styles.rinTextActive]}>
                      Fierro (Plomo incluido)
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.rinBtn, config.rinType === 'aluminio' && styles.rinBtnActive]}
                    onPress={() => setConfig({ ...config, rinType: 'aluminio' })}
                  >
                    <Text style={[styles.rinText, config.rinType === 'aluminio' && styles.rinTextActive]}>
                      Aluminio (Cobrar extra)
                    </Text>
                  </TouchableOpacity>
                </View>

                {config.rinType === 'aluminio' && (
                  <View style={{ marginTop: 15 }}>
                    <Text style={styles.label}>Onzas (oz) de plomo usadas:</Text>
                    <TextInput
                      style={styles.input}
                      keyboardType="decimal-pad"
                      maxLength={5}
                      value={config.oz}
                      onChangeText={(val) =>
                        setConfig({ ...config, oz: val.replace(/[^0-9.,]/g, '') })
                      }
                      placeholder="Ej: 2.5"
                    />
                  </View>
                )}
              </View>
            )}

            <TouchableOpacity style={styles.confirmBtn} onPress={confirmService}>
              <Text style={styles.confirmBtnText}>Agregar al Ticket</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => setServiceModal({ visible: false, type: '' })}
            >
              <Text style={styles.cancelBtnText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL CÁMARA */}
      <Modal visible={isScanning} animationType="slide" transparent={false}>
        <CameraView
          style={{ flex: 1 }}
          facing="back"
          onBarcodeScanned={handleBarcodeScanned}
          barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'qr'] }}
        >
          <View style={styles.overlay}>
            <View style={styles.scanFrame} />
            <Text style={styles.instructionText}>Apunta a la llanta</Text>
            <TouchableOpacity style={styles.cancelScanBtn} onPress={() => setIsScanning(false)}>
              <Text style={styles.cancelScanText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </CameraView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 15, backgroundColor: '#F5F5F5' },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 10, color: '#333' },
  quickButtonsContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
  quickButton: { backgroundColor: '#4CAF50', padding: 15, borderRadius: 8, width: '31%', alignItems: 'center' },
  quickButtonText: { color: '#FFF', fontSize: 12, fontWeight: 'bold', textAlign: 'center' },
  scanButton: { backgroundColor: '#2196F3', padding: 15, borderRadius: 8, alignItems: 'center', marginBottom: 15 },
  scanButtonText: { color: '#FFF', fontWeight: 'bold', fontSize: 16 },
  cartContainer: { flex: 1, backgroundColor: '#FFF', borderRadius: 8, padding: 10, borderWidth: 1, borderColor: '#DDD', marginBottom: 15 },
  cartItem: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#EEE' },
  cartItemText: { fontSize: 16, color: '#333', fontWeight: 'bold' },
  cartItemSub: { fontSize: 12, color: '#666', marginTop: 3 },
  cartItemRight: { flexDirection: 'row', alignItems: 'center', gap: 15 },
  cartItemPrice: { fontSize: 16, fontWeight: 'bold', color: '#4CAF50' },
  deleteText: { fontSize: 16 },
  emptyText: { textAlign: 'center', color: '#999', marginTop: 20 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#FFF', padding: 15, borderRadius: 8, borderWidth: 1, borderColor: '#DDD' },
  totalText: { fontSize: 22, fontWeight: 'bold', color: '#333' },
  checkoutButton: { backgroundColor: '#FF9800', paddingVertical: 12, paddingHorizontal: 25, borderRadius: 8, minWidth: 100, alignItems: 'center' },
  checkoutText: { color: '#FFF', fontSize: 18, fontWeight: 'bold' },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: '#FFF', padding: 20, borderRadius: 10 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
  label: { fontSize: 16, color: '#333', marginBottom: 10 },
  input: { borderWidth: 1, borderColor: '#DDD', padding: 10, borderRadius: 8, fontSize: 18, marginBottom: 20 },
  row: { flexDirection: 'row', gap: 10 },
  rinBtn: { flex: 1, padding: 10, borderWidth: 1, borderColor: '#DDD', borderRadius: 8, alignItems: 'center' },
  rinBtnActive: { backgroundColor: '#E3F2FD', borderColor: '#2196F3' },
  rinText: { fontSize: 14, color: '#666', textAlign: 'center' },
  rinTextActive: { color: '#2196F3', fontWeight: 'bold' },
  confirmBtn: { backgroundColor: '#4CAF50', padding: 15, borderRadius: 8, alignItems: 'center', marginBottom: 10 },
  confirmBtnText: { color: '#FFF', fontWeight: 'bold', fontSize: 16 },
  cancelBtn: { padding: 15, alignItems: 'center' },
  cancelBtnText: { color: '#FF3B30', fontSize: 16, fontWeight: 'bold' },
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.4)' },
  scanFrame: { width: 250, height: 150, borderWidth: 2, borderColor: '#4CAF50', marginBottom: 20 },
  instructionText: { color: '#FFF', fontSize: 16, fontWeight: 'bold', backgroundColor: 'rgba(0,0,0,0.6)', padding: 10, borderRadius: 8 },
  cancelScanBtn: { position: 'absolute', bottom: 40, backgroundColor: '#FF3B30', padding: 15, borderRadius: 8 },
  cancelScanText: { color: '#FFF', fontWeight: 'bold', fontSize: 16 },
});