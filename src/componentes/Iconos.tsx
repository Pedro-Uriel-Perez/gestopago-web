/** Iconos de trazo en linea (sin dependencias). Son decorativos: aria-hidden. */
import type { ReactNode } from 'react'

const Icono = ({ children, tamano = 22 }: { children: ReactNode; tamano?: number }) => (
  <svg
    aria-hidden="true"
    width={tamano}
    height={tamano}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {children}
  </svg>
)

type P = { tamano?: number }

export const IconoInicio = (p: P) => <Icono {...p}><path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" /></Icono>
export const IconoPagar = (p: P) => <Icono {...p}><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20" /></Icono>
export const IconoHistorial = (p: P) => <Icono {...p}><path d="M6 2h12v20l-3-2-3 2-3-2-3 2z" /><path d="M9 7h6M9 11h6M9 15h4" /></Icono>
export const IconoPerfil = (p: P) => <Icono {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></Icono>
export const IconoCelular = (p: P) => <Icono {...p}><rect x="7" y="2" width="10" height="20" rx="2" /><path d="M11 18h2" /></Icono>
export const IconoRayo = (p: P) => <Icono {...p}><path d="M13 2 4 14h7l-1 8 9-12h-7z" /></Icono>
export const IconoAtras = (p: P) => <Icono {...p}><path d="M15 18l-6-6 6-6" /></Icono>
export const IconoOjo = (p: P) => <Icono {...p}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></Icono>
export const IconoOjoTachado = (p: P) => <Icono {...p}><path d="M3 3l18 18" /><path d="M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.1 6.1C3.4 8 2 12 2 12s3.5 7 10 7a9.6 9.6 0 0 0 4.2-.9" /></Icono>
export const IconoAyuda = (p: P) => <Icono {...p}><circle cx="12" cy="12" r="10" /><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2-3 4M12 17h.01" /></Icono>
export const IconoCheck = (p: P) => <Icono {...p}><path d="M20 6 9 17l-5-5" /></Icono>
export const IconoCruz = (p: P) => <Icono {...p}><path d="M18 6 6 18M6 6l12 12" /></Icono>
export const IconoReloj = (p: P) => <Icono {...p}><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></Icono>
export const IconoArriba = (p: P) => <Icono {...p}><path d="M12 19V5M5 12l7-7 7 7" /></Icono>
export const IconoAbajo = (p: P) => <Icono {...p}><path d="M12 5v14M5 12l7 7 7-7" /></Icono>
export const IconoCartera = (p: P) => <Icono {...p}><path d="M3 7h18v12H3z" /><path d="M16 13h2M3 7l3-4h12l3 4" /></Icono>
export const IconoSalir = (p: P) => <Icono {...p}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></Icono>
export const IconoDispositivos = (p: P) => <Icono {...p}><rect x="2" y="4" width="14" height="10" rx="1" /><rect x="17" y="8" width="5" height="12" rx="1" /><path d="M6 18h6" /></Icono>
export const IconoBuscar = (p: P) => <Icono {...p}><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></Icono>
export const IconoVerificado = (p: P) => <Icono {...p}><path d="M12 2l3 2 3.5.5.5 3.5 2 3-2 3-.5 3.5-3.5.5-3 2-3-2-3.5-.5L5 15l-2-3 2-3 .5-3.5L9 4z" /><path d="m9 12 2 2 4-4" /></Icono>
