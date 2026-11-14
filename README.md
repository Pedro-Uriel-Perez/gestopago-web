# GestoPago Web

Plataforma web de GestoPago para clientes: recargas y pagos de servicios.
Tiene las mismas funciones que la app móvil (Flutter) y usa el mismo backend
(Spring Boot), con las mismas credenciales.

## Funciones

- **Registro** de cliente (se le abre una cuenta automáticamente) e **inicio de sesión**.
- **Sesión web y móvil al mismo tiempo**: la web inicia sesión como dispositivo
  `WEB`. Si se inicia sesión en la app móvil, la web muestra un aviso (y llega un correo).
- **Inicio**: saldo, depósito y últimos movimientos.
- **Pagar**: catálogo de GestoPago con logotipo del proveedor, categoría, filtro y buscador.
- **Pago de servicios**: la referencia se valida con GestoPago antes de poder pagar.
- **Confirmación con PIN** enviado al correo (vence en 5 minutos).
- **Resultado** con tres estados: exitoso, rechazado o pendiente de confirmar.
- **Historial de pagos** con folio, referencia, estado y detalle de cada operación.
- **Perfil** y cierre de sesión (solo de este dispositivo).
- **PWA**: se puede instalar; la estructura carga sin conexión (los datos siempre en línea).

## Cómo correrla

Requiere Node 20 o superior.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # pruebas de la lógica
npm run build      # versión de producción en dist/
```

Por defecto usa el backend desplegado en Render
(`https://gestopago-ark3.onrender.com`). Para usar el backend local, crear un
archivo `.env.local` con:

```
VITE_API_URL=http://localhost:8080
```

El plan gratis de Render se duerme: la primera petición puede tardar hasta un
minuto y medio.

## Estructura

```
src/
  api/          cliente HTTP (token, errores, tiempo máximo) y un método por endpoint
  modelos.ts    tipos de las respuestas del backend y reglas que dependen solo de ellas
  validaciones.ts  reglas del formulario de registro (las mismas que el backend)
  formato.ts    dinero y fechas
  hooks/        useCarga: carga de datos con estado de error y reintento
  contexto/     avisos (mensajes cortos) y regreso al login si la sesión expira
  componentes/  estructura con menú, diálogo, iconos y piezas comunes
  paginas/      una pantalla por archivo
```

**Seguridad:** no hay credenciales en el código. El JWT se guarda en
`sessionStorage` (se borra al cerrar la pestaña) y el backend cierra la sesión
tras 5 minutos sin actividad. Las llaves de GestoPago viven solo en el backend.
