import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { EstructuraConSesion } from './componentes/Estructura'
import { ProveedorAvisos } from './contexto/Avisos'
import Compra from './paginas/Compra'
import DetallePago from './paginas/DetallePago'
import Historial from './paginas/Historial'
import Inicio from './paginas/Inicio'
import Login from './paginas/Login'
import Movimientos from './paginas/Movimientos'
import Pagar from './paginas/Pagar'
import Perfil from './paginas/Perfil'
import Pin from './paginas/Pin'
import Registro from './paginas/Registro'
import Resultado from './paginas/Resultado'

/** Mismas pantallas y flujo que la app movil (Flutter). */
export default function App() {
  return (
    <BrowserRouter>
      <ProveedorAvisos>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/registro" element={<Registro />} />
          <Route element={<EstructuraConSesion />}>
            <Route index element={<Inicio />} />
            <Route path="movimientos" element={<Movimientos />} />
            <Route path="pagar" element={<Pagar />} />
            <Route path="pagar/:idProducto" element={<Compra />} />
            <Route path="pagar/:idProducto/pin" element={<Pin />} />
            <Route path="resultado" element={<Resultado />} />
            <Route path="historial" element={<Historial />} />
            <Route path="historial/:id" element={<DetallePago />} />
            <Route path="perfil" element={<Perfil />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ProveedorAvisos>
    </BrowserRouter>
  )
}
