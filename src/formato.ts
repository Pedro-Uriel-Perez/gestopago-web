const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const dos = (n: number) => String(n).padStart(2, '0')

/** 1250.5 -> "$1,250.50" */
export const dinero = (valor: number): string => {
  const negativo = valor < 0
  const [entero, decimales] = Math.abs(valor).toFixed(2).split('.')
  return `${negativo ? '−' : ''}$${entero.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${decimales}`
}

/** "+$500.00" / "−$50.00" */
export const importeConSigno = (valor: number): string => (valor > 0 ? `+${dinero(valor)}` : dinero(valor))

/** "Hoy · 10:42", "Ayer · 18:05" o "3 nov · 09:15" */
export const fechaCorta = (fecha: Date | null, ahora: Date = new Date()): string => {
  if (!fecha) return ''
  const dia = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate())
  const hoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate())
  const diferencia = Math.round((hoy.getTime() - dia.getTime()) / 86_400_000)
  const hora = `${dos(fecha.getHours())}:${dos(fecha.getMinutes())}`
  if (diferencia === 0) return `Hoy · ${hora}`
  if (diferencia === 1) return `Ayer · ${hora}`
  const anio = fecha.getFullYear() === ahora.getFullYear() ? '' : ` ${fecha.getFullYear()}`
  return `${fecha.getDate()} ${MESES[fecha.getMonth()]}${anio} · ${hora}`
}

/** "31/01/2000 10:42" */
export const fechaLarga = (fecha: Date): string =>
  `${dos(fecha.getDate())}/${dos(fecha.getMonth() + 1)}/${fecha.getFullYear()} ` +
  `${dos(fecha.getHours())}:${dos(fecha.getMinutes())}`
