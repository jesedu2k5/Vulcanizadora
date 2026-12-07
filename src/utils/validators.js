// Validación estricta de correo electrónico
export function isValidEmail(email) {
  if (!email || typeof email !== 'string') return false;
  const trimmed = email.trim();
  if (trimmed.length > 100) return false;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  return emailRegex.test(trimmed);
}

// Política de contraseñas seguras (mínimo 8 caracteres, mayúscula, minúscula y número)
export function validatePassword(password) {
  if (!password || password.length < 8) {
    return { valid: false, message: 'La contraseña debe tener al menos 8 caracteres.' };
  }
  if (password.length > 64) {
    return { valid: false, message: 'La contraseña no puede superar los 64 caracteres.' };
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
    return {
      valid: false,
      message: 'Debe incluir al menos una mayúscula, una minúscula y un número.',
    };
  }
  return { valid: true, message: '' };
}

// Enteros positivos estrictos (ej. parches, válvulas, unidades en stock)
export function parsePositiveInt(value, max = 500) {
  const cleaned = String(value ?? '').trim();
  if (!/^\d+$/.test(cleaned)) return null;
  const num = parseInt(cleaned, 10);
  if (num <= 0 || num > max) return null;
  return num;
}

// Decimales positivos estrictos (ej. onzas de plomo, precios)
export function parsePositiveDecimal(value, max = 100000) {
  const cleaned = String(value ?? '').trim().replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const num = parseFloat(cleaned);
  if (Number.isNaN(num) || num <= 0 || num > max) return null;
  return num;
}

// Limpia espacios y elimina caracteres de control
export function sanitizeText(value, maxLength = 80) {
  return String(value ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength);
}

// Evita exponer detalles internos de PostgreSQL o Supabase en alertas
export function getSafeErrorMessage(error, fallback = 'Ocurrió un error inesperado. Intenta nuevamente.') {
  const msg = error?.message || '';

  // Mensajes controlados de negocio desde nuestro RPC
  if (
    msg.startsWith('Stock insuficiente') ||
    msg.startsWith('Acceso denegado') ||
    msg.startsWith('El producto') ||
    msg.startsWith('La cantidad') ||
    msg.startsWith('El carrito') ||
    msg.startsWith('Servicio de mano de obra')
  ) {
    return msg;
  }

  // Mensajes comunes de Auth traducidos de forma segura
  if (msg.includes('Invalid login credentials')) {
    return 'Correo o contraseña incorrectos.';
  }
  if (msg.includes('User already registered')) {
    return 'Este correo ya se encuentra registrado.';
  }
  if (msg.includes('Network request failed')) {
    return 'Sin conexión a internet. Verifica tu red e intenta de nuevo.';
  }

  return fallback;
}