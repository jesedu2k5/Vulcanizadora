import { ScrollView, StyleSheet, Text, View } from 'react-native';

export default function PrivacyNoticeScreen() {
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Aviso de Privacidad</Text>
      
      <View style={styles.card}>
        <Text style={styles.paragraph}>
          <Text style={styles.bold}>Vulcanizadora "El Rápido" mPOS</Text> recopila su dirección de correo electrónico 
          exclusivamente para fines de autenticación, control de acceso y seguridad dentro de la aplicación.
        </Text>
        
        <Text style={styles.paragraph}>
          Sus datos están resguardados en servidores seguros (Supabase) y no serán compartidos 
          con terceros ni utilizados para fines de marketing o publicidad.
        </Text>

        <Text style={styles.paragraph}>
          Al registrarse en el sistema, usted acepta que el administrador del negocio 
          pueda auditar las transacciones y movimientos de inventario realizados bajo su cuenta 
          con el fin de mantener el control operativo del taller.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, backgroundColor: '#F5F5F5' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20, color: '#333', textAlign: 'center' },
  card: { backgroundColor: '#FFF', padding: 20, borderRadius: 10, elevation: 3 },
  paragraph: { fontSize: 16, color: '#555', marginBottom: 15, lineHeight: 24 },
  bold: { fontWeight: 'bold', color: '#000' }
});