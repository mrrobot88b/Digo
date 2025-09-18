
export function formatBRL(n: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(n);
}

export function getYearMonth(d: Date): string {
  return d.toISOString().slice(0, 7); // YYYY-MM
}

export function formatDate(d: Date): string {
  return new Date(d).toLocaleDateString('pt-BR');
}

export function classNames(...classes: (string | boolean | undefined)[]): string {
    return classes.filter(Boolean).join(' ');
}
