import { describe, expect, it } from 'vitest'
import { clienteIdDelJwt, mensajeDeError, motivoDeCierre } from './api/cliente'
import { completarCon, curpCoincide, inicioCurp, inicioRfc, rfcCoincide, type DatosIdentidad } from './curp'
import { dinero, fechaCorta, importeConSigno } from './formato'
import {
  horaLocalLegible,
  leerPasoLogin,
  leerPago,
  leerProducto,
  leerReferencia,
  leerResultado,
  movimientosConImportes,
  numeroOculto,
  permiteContinuar,
  pideTelefono,
  precioFijo,
  resultadoRechazado,
  secretoLegible,
  seVende,
} from './modelos'
import {
  cuerpoRegistro,
  esMayorDeEdad,
  esMexico,
  validarCampo,
  validarCorreo,
  validarRegistro,
  type DatosRegistro,
} from './validaciones'

describe('formato', () => {
  it('dinero agrega separador de miles y dos decimales', () => {
    expect(dinero(1250.5)).toBe('$1,250.50')
    expect(dinero(0)).toBe('$0.00')
    expect(dinero(1234567)).toBe('$1,234,567.00')
  })

  it('importe con signo', () => {
    expect(importeConSigno(500)).toBe('+$500.00')
    expect(importeConSigno(-50)).toBe('−$50.00')
  })

  it('fechaCorta dice Hoy, Ayer o la fecha', () => {
    const ahora = new Date(2026, 10, 14, 12, 0)
    expect(fechaCorta(new Date(2026, 10, 14, 10, 42), ahora)).toBe('Hoy · 10:42')
    expect(fechaCorta(new Date(2026, 10, 13, 18, 5), ahora)).toBe('Ayer · 18:05')
    expect(fechaCorta(new Date(2026, 10, 3, 9, 15), ahora)).toBe('3 nov · 09:15')
    expect(fechaCorta(null, ahora)).toBe('')
  })
})

describe('modelos', () => {
  it('calcula el importe de cada movimiento contra el saldo anterior', () => {
    const lista = movimientosConImportes([
      { id: 3, monto: 450, tipoMovimiento: 'COMPRA' },
      { id: 2, monto: 500, tipoMovimiento: 'DEPOSITO' },
      { id: 1, monto: 0, tipoMovimiento: 'APERTURA' },
    ])
    expect(lista.map((m) => m.importe)).toEqual([-50, 500, 0])
  })

  it('oculta el numero de cuenta salvo los ultimos 4 digitos', () => {
    expect(numeroOculto('1234564821')).toBe('•••• 4821')
  })

  it('reglas de producto: recarga, servicio y tipos sin telefono', () => {
    const recarga = leerProducto({ idProducto: 582, tipoFront: 1, idCatTipoServicio: 2, precio: '10.0' })
    const servicio = leerProducto({ idProducto: 272, tipoFront: 2, precio: '6.0', categoria: 'Pago de Servicios' })
    const consulta = leerProducto({ idProducto: 398, tipoFront: 4 })
    expect(pideTelefono(recarga)).toBe(true)
    expect(precioFijo(recarga)).toBe(10)
    expect(pideTelefono(servicio)).toBe(false)
    expect(precioFijo(servicio)).toBeNull() // en servicios "precio" es la comision
    expect(servicio.categoria).toBe('Pago de Servicios')
    expect(pideTelefono(leerProducto({ idProducto: 1, tipoFront: 1, idCatTipoServicio: 10 }))).toBe(false)
    expect([recarga, servicio, consulta].filter(seVende)).toHaveLength(2)
  })

  it('un resultado sin autorizacion queda pendiente, nunca exitoso', () => {
    expect(leerResultado({ numeroAutorizacion: '100', idTransaccion: '9', pagoId: 3 }).estado).toBe('EXITOSO')
    expect(leerResultado({ codigo: 202, mensaje: 'No fue posible confirmar' }).estado).toBe('PENDIENTE')
    expect(leerResultado({ numeroAutorizacion: '-1' }).estado).toBe('PENDIENTE')
    expect(resultadoRechazado('Saldo insuficiente')).toMatchObject({ estado: 'RECHAZADO', mensaje: 'Saldo insuficiente' })
  })

  it('un rechazo de GestoPago llega con su estado y su comprobante', () => {
    const r = leerResultado({
      estado: 'RECHAZADO',
      numeroAutorizacion: '-1',
      mensaje: 'Origen Valido',
      pagoId: 8,
      comprobante: {
        id: 8, estado: 'RECHAZADO', concepto: 'Recarga de $10.00 Telcel', monto: 10, numeroAutorizacion: '-1',
        codigoRespuesta: '55', upc: '2ea0b9b14234432', horaLocal: '20261120183503', dispositivo: 'GPS83-TPV-17',
        unidad: '083', cuenta: '****1804', leyenda: 'Conserva tu comprobante',
      },
    })
    expect(r.estado).toBe('RECHAZADO')
    expect(r.comprobante).toMatchObject({
      concepto: 'Recarga de $10.00 Telcel', numeroAutorizacion: '-1', upc: '2ea0b9b14234432',
      dispositivo: 'GPS83-TPV-17', cuenta: '****1804', codigoCanje: null,
    })
  })

  it('muestra la hora local enviada a GestoPago con formato de fecha', () => {
    expect(horaLocalLegible('20261120183503')).toBe('20/11/2026 18:35:03')
    expect(horaLocalLegible('raro')).toBe('raro')
    expect(horaLocalLegible(null)).toBeNull()
  })

  it('lee un pago del historial con su folio y a quien se le pago', () => {
    const pago = leerPago({ id: 5, telefono: '5512345678', monto: 50, estado: 'RECHAZADO', idTransaccion: '946033922' })
    expect(pago.estado).toBe('RECHAZADO')
    expect(pago.idTransaccion).toBe('946033922')
    expect(leerPago({ id: 1, estado: 'RARO', monto: 1 }).estado).toBe('PENDIENTE')
  })

  it('solo una referencia invalida impide continuar al pago', () => {
    expect(permiteContinuar(leerReferencia({ estado: 'VALIDA', mensaje: 'ok' }))).toBe(true)
    expect(permiteContinuar(leerReferencia({ estado: 'NO_VERIFICABLE', mensaje: 'x' }))).toBe(true)
    expect(permiteContinuar(leerReferencia({ estado: 'INVALIDA', mensaje: 'x' }))).toBe(false)
  })

  it('lee el primer paso del inicio de sesion con el QR para conectar la app', () => {
    const paso = leerPasoLogin({ paso: 'CONFIGURAR_2FA', tokenTemporal: 't', qr: 'data:image/png;base64,x', secreto: 'JBSWY3DPEHPK3PXP' })
    expect(paso.paso).toBe('CONFIGURAR_2FA')
    expect(paso.uriOtpauth).toBeNull()
    expect(leerPasoLogin({ paso: 'RARO', tokenTemporal: 't' }).paso).toBe('CODIGO_2FA')
    expect(secretoLegible('JBSWY3DPEHPK3PXP')).toBe('JBSW Y3DP EHPK 3PXP')
  })
})

describe('api/cliente', () => {
  it('toma el clienteId del "sub" del JWT', () => {
    expect(clienteIdDelJwt('eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIyNSJ9.firma')).toBe(25)
    expect(clienteIdDelJwt('no-es-un-jwt')).toBeNull()
  })

  it('muestra los mensajes de validacion del backend uno por linea', () => {
    expect(mensajeDeError({ codigo: 1, mensaje: 'Datos no validos{curp=La CURP no es valida, rfc=El RFC no es valido}' }, 400))
      .toBe('La CURP no es valida\nEl RFC no es valido')
    expect(mensajeDeError({ codigo: 409, mensaje: 'Saldo insuficiente' }, 409)).toBe('Saldo insuficiente')
    expect(mensajeDeError(null, 500)).toBe('Ocurrió un error (500). Intenta de nuevo.')
  })

  it('explica por que se cerro la sesion', () => {
    expect(motivoDeCierre('Token invalido: tu sesion se cerro porque se inicio sesion en otro dispositivo'))
      .toContain('otro dispositivo')
    expect(motivoDeCierre('Token invalido: tu sesion se cerro por inactividad')).toContain('inactividad')
    expect(motivoDeCierre('Token invalido, ausente o sesion expirada')).toContain('expiró')
  })
})

describe('validaciones del registro', () => {
  const valido: DatosRegistro = {
    nombre: 'Li', segundoNombre: '', apellidoPaterno: 'Perez', apellidoMaterno: 'Monzon',
    fechaNacimiento: '2002-05-10', curp: 'PEMP020510HDFRNDA3', rfc: 'PEMP020510K21', sexo: 'M', entidadNacimiento: 'DF',
    nacionalidadId: '1', estadoCivil: 'SOLTERO', correoElectronico: 'pedro@correo.com', password: 'contrasena123',
    confirmarPassword: 'contrasena123', telefonoMovil: '5512345678', telefonoAlternativo: '', ocupacionId: '24',
    empresa: 'UTNG', rangoIngresoId: '1', calle: 'Av. Principal', numeroExterior: '10', numeroInterior: '',
    colonia: 'Centro', municipio: 'Dolores Hidalgo', estado: 'Guanajuato', codigoPostal: '37800', pais: 'Mexico',
  }
  const hoy = new Date(2026, 10, 14)

  it('acepta datos validos (nombre de 2 letras incluido)', () => {
    expect(validarRegistro(valido, { hoy })).toEqual({})
  })

  it('rechaza menores de edad, CURP/RFC mal formados y telefonos incompletos', () => {
    const errores = validarRegistro(
      { ...valido, nombre: 'L', fechaNacimiento: '2010-01-01', curp: 'XXX', rfc: 'YYY', telefonoMovil: '55', confirmarPassword: 'otra' },
      { hoy },
    )
    expect(Object.keys(errores).sort()).toEqual(['confirmarPassword', 'curp', 'fechaNacimiento', 'nombre', 'rfc', 'telefonoMovil'])
  })

  it('dice en vivo cuanto le falta a cada campo', () => {
    expect(validarCampo('nombre', { ...valido, nombre: 'L' })).toBe('Te falta 1 letra (mínimo 2)')
    expect(validarCampo('nombre', { ...valido, nombre: 'L4' })).toBe('Solo letras y espacios, sin números ni símbolos')
    expect(validarCampo('nombre', { ...valido, nombre: 'A'.repeat(65) })).toBe('Máximo 64 letras (llevas 65)')
    expect(validarCampo('apellidoPaterno', { ...valido, apellidoPaterno: 'A'.repeat(51) })).toBe('Máximo 50 letras (llevas 51)')
    expect(validarCampo('segundoNombre', { ...valido, segundoNombre: '' })).toBeNull()
    expect(validarCampo('calle', { ...valido, calle: 'Av' })).toBe('Te falta 1 carácter (mínimo 3)')
    expect(validarCampo('calle', { ...valido, calle: 'x'.repeat(64) })).toBe('Máximo 63 caracteres (llevas 64)')
    expect(validarCampo('codigoPostal', { ...valido, codigoPostal: '378' })).toBe('Te faltan 2 dígitos (mínimo 5)')
    expect(validarCampo('codigoPostal', { ...valido, codigoPostal: '12345678901' })).toBe('Máximo 10 dígitos (llevas 11)')
    expect(validarCampo('telefonoMovil', { ...valido, telefonoMovil: '551234567' })).toBe('Te falta 1 dígito (son 10)')
    expect(validarCampo('curp', { ...valido, curp: 'PEMP02' })).toBe('Te faltan 12 caracteres (son 18)')
    expect(validarCampo('password', { ...valido, password: 'abc' })).toBe('Te faltan 5 caracteres (mínimo 8)')
    expect(validarCampo('ocupacionId', { ...valido, ocupacionId: '' })).toBe('Elige tu ocupación')
    expect(validarCampo('rangoIngresoId', { ...valido, rangoIngresoId: '' })).toBe('Elige tu rango de ingreso')
  })

  it('el correo debe tener un dominio completo', () => {
    expect(validarCorreo('pedro')).toContain('Falta la @')
    expect(validarCorreo('@gmail.com')).toContain('usuario')
    expect(validarCorreo('pedro@')).toContain('Falta el dominio')
    expect(validarCorreo('pedro@gmail')).toContain('terminación')
    expect(validarCorreo('pedro@gmail.c')).toBe('El correo no es válido')
    expect(validarCorreo('pedro@gmail.com')).toBeNull()
  })

  it('con catalogo de codigos postales la colonia debe ser de la lista', () => {
    const colonias = ['Centro Dolores Hidalgo', 'San Cristóbal']
    expect(validarCampo('colonia', { ...valido, colonia: '' }, { colonias })).toBe('Elige tu colonia')
    expect(validarCampo('colonia', { ...valido, colonia: 'Inventada' }, { colonias })).toBe('Elige una colonia de la lista')
    expect(validarCampo('colonia', { ...valido, colonia: 'San Cristóbal' }, { colonias })).toBeNull()
    expect(validarCampo('colonia', { ...valido, colonia: '' })).toBe('Escribe tu colonia')
  })

  it('la CURP y el RFC deben coincidir con la fecha, el sexo y el lugar de nacimiento', () => {
    expect(validarCampo('curp', { ...valido, sexo: 'F' })).toContain('sexo')
    expect(validarCampo('curp', { ...valido, entidadNacimiento: 'GT' })).toContain('entidad')
    expect(validarCampo('curp', { ...valido, fechaNacimiento: '2002-05-11' })).toContain('fecha')
    expect(validarCampo('rfc', { ...valido, fechaNacimiento: '2002-05-11' })).toContain('fecha')
    expect(validarCampo('entidadNacimiento', { ...valido, entidadNacimiento: '' })).toBe('Elige dónde naciste')
  })

  it('reconoce Mexico escrito de varias formas', () => {
    expect(esMexico('México')).toBe(true)
    expect(esMexico('  mexico ')).toBe(true)
    expect(esMexico('Estados Unidos')).toBe(false)
  })

  it('la mayoria de edad se cumple el dia del cumpleaños 18', () => {
    expect(esMayorDeEdad('2008-11-14', hoy)).toBe(true)
    expect(esMayorDeEdad('2008-11-15', hoy)).toBe(false)
  })

  it('arma el cuerpo de POST /clientes con mayusculas, ids de catalogo y opcionales en null', () => {
    const cuerpo = cuerpoRegistro({ ...valido, curp: 'pemp020510hdfrnda3' })
    expect(cuerpo.curp).toBe('PEMP020510HDFRNDA3')
    expect(cuerpo.segundoNombre).toBeNull()
    expect(cuerpo.nacionalidadId).toBe(1)
    expect(cuerpo.ocupacionId).toBe(24)
    expect(cuerpo.rangoIngresoId).toBe(1)
    expect(cuerpo.domicilio.numeroInterior).toBeNull()
  })
})

describe('CURP y RFC calculados', () => {
  const pedro: DatosIdentidad = {
    nombre: 'Pedro', segundoNombre: 'Uriel', apellidoPaterno: 'Pérez', apellidoMaterno: 'Monzón',
    fechaNacimiento: '2002-05-10', sexo: 'M', entidadNacimiento: 'GT',
  }

  it('arma los primeros 16 de la CURP y los primeros 10 del RFC', () => {
    expect(inicioCurp(pedro)).toBe('PEMP020510HGTRND')
    expect(inicioRfc(pedro)).toBe('PEMP020510')
  })

  it('usa el segundo nombre si el primero es Maria o Jose, y cambia la Ñ por X', () => {
    const maria = { ...pedro, nombre: 'María', segundoNombre: 'José', apellidoPaterno: 'López', apellidoMaterno: 'Núñez',
      fechaNacimiento: '1999-12-31', sexo: 'F', entidadNacimiento: 'DF' }
    expect(inicioCurp(maria)).toBe('LONJ991231MDFPXS')
  })

  it('ignora particulas de apellidos compuestos y evita palabras altisonantes', () => {
    expect(inicioCurp({ ...pedro, apellidoPaterno: 'de la Cruz' })?.slice(0, 2)).toBe('CU')
    expect(inicioRfc({ ...pedro, apellidoPaterno: 'Casas', apellidoMaterno: 'Cruz', nombre: 'Ana', segundoNombre: '' }))
      .toBe('CXCA020510')
  })

  it('sin datos suficientes no inventa nada', () => {
    expect(inicioCurp({ ...pedro, entidadNacimiento: '' })).toBeNull()
    expect(inicioRfc({ ...pedro, fechaNacimiento: '' })).toBeNull()
  })

  it('conserva la homoclave que el cliente ya habia escrito', () => {
    expect(completarCon('', 'PEMP020510HGTRND')).toBe('PEMP020510HGTRND')
    expect(completarCon('XXXX000000HDFXXXA3', 'PEMP020510HGTRND')).toBe('PEMP020510HGTRNDA3')
    expect(completarCon('ABC', null)).toBe('ABC')
  })

  it('revisa que coincidan con los datos', () => {
    expect(curpCoincide('PEMP020510HGTRNDA3', pedro)).toBeNull()
    expect(rfcCoincide('PEMP020510K21', pedro)).toBeNull()
    expect(rfcCoincide('PEM020510K21', pedro)).toBeNull()
  })
})
