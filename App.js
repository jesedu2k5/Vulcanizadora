import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import HomeScreen from './src/screens/HomeScreen';
import InventoryListScreen from './src/screens/InventoryListScreen';
import InventoryScreen from './src/screens/InventoryScreen';
import LoginScreen from './src/screens/LoginScreen';
import POSScreen from './src/screens/POSScreen';
import PrivacyNoticeScreen from './src/screens/PrivacyNoticeScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import ReportsScreen from './src/screens/ReportsScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Login">
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Home"
          component={HomeScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Register"
          component={RegisterScreen}
          options={{ title: 'Alta de Usuario' }}
        />
        <Stack.Screen
          name="Privacy"
          component={PrivacyNoticeScreen}
          options={{ title: 'Aviso de Privacidad' }}
        />

        <Stack.Screen
          name="Inventory"
          component={InventoryScreen}
          options={{ title: 'Inventario y Escáner' }}
        />

        <Stack.Screen
          name="InventoryList"
          component={InventoryListScreen}
          options={{ title: 'Catálogo de Inventario' }}
        />

        <Stack.Screen
          name="POS"
          component={POSScreen}
          options={{ title: 'Caja / Punto de Venta' }}
        />

        <Stack.Screen
          name='Reports'
          component={ReportsScreen}
          options={{ title: 'Dashboard Gerencial' }}
        />

        <Stack.Screen
          name="RegisterUser"
          component={RegisterScreen}
          options={{ title: 'Alta de Personal' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}