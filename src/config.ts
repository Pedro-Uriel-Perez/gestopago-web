/**
 * URL del backend. Por defecto apunta al despliegue en Render; para usar el
 * backend local se crea un archivo .env.local con:
 *   VITE_API_URL=http://localhost:8080
 */
export const API_URL: string = import.meta.env.VITE_API_URL ?? 'https://gestopago-ark3.onrender.com'

/** Render (plan gratis) tarda hasta ~90 s en despertar y sendTx hasta 62 s. */
export const TIEMPO_MAXIMO_MS = 120_000

/** Cada cuanto se revisa si se inicio sesion en otro dispositivo. */
export const REVISAR_SESIONES_MS = 20_000
