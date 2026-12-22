// Formato en bolivianos: "Bs 1.250" o "Bs 1.250,50" (sin ",00" al final)
export function formatBs(value) {
  const num = Number(value) || 0
  return `Bs ${num.toLocaleString('es-BO', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  })}`
}
