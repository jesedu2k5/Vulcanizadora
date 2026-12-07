import { createClient } from '@supabase/supabase-js';
import 'react-native-url-polyfill/auto';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

const CHUNK_SIZE = 1800; // Seguro por debajo del límite de 2048 bytes
const sanitizeKey = (key) => key.replace(/[^a-zA-Z0-9._-]/g, '_');

const ExpoSecureStoreAdapter = {
  getItem: async (key) => {
    const safeKey = sanitizeKey(key);
    const countStr = await SecureStore.getItemAsync(`${safeKey}_count`);

    if (!countStr) {
      return await SecureStore.getItemAsync(safeKey);
    }

    const count = parseInt(countStr, 10);
    let value = '';
    for (let i = 0; i < count; i++) {
      const chunk = await SecureStore.getItemAsync(`${safeKey}_chunk_${i}`);
      if (chunk === null) return null;
      value += chunk;
    }
    return value;
  },

  setItem: async (key, value) => {
    const safeKey = sanitizeKey(key);
    const oldCountStr = await SecureStore.getItemAsync(`${safeKey}_count`);
    const oldCount = oldCountStr ? parseInt(oldCountStr, 10) : 0;

    const chunks = [];
    for (let i = 0; i < value.length; i += CHUNK_SIZE) {
      chunks.push(value.slice(i, i + CHUNK_SIZE));
    }

    for (let i = 0; i < chunks.length; i++) {
      await SecureStore.setItemAsync(`${safeKey}_chunk_${i}`, chunks[i]);
    }
    await SecureStore.setItemAsync(`${safeKey}_count`, String(chunks.length));

    // Elimina fragmentos sobrantes si la sesión anterior ocupaba más espacio
    for (let i = chunks.length; i < oldCount; i++) {
      await SecureStore.deleteItemAsync(`${safeKey}_chunk_${i}`);
    }
  },

  removeItem: async (key) => {
    const safeKey = sanitizeKey(key);
    const countStr = await SecureStore.getItemAsync(`${safeKey}_count`);
    if (countStr) {
      const count = parseInt(countStr, 10);
      for (let i = 0; i < count; i++) {
        await SecureStore.deleteItemAsync(`${safeKey}_chunk_${i}`);
      }
      await SecureStore.deleteItemAsync(`${safeKey}_count`);
    }
    await SecureStore.deleteItemAsync(safeKey);
  },
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: ExpoSecureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Cliente sin persistencia para dar de alta atenderos sin cerrar sesión del admin
export const supabaseRegister = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
});