// Pantallas del panel, con los nombres del prototipo. Un solo lugar para el menú
// lateral, la barra inferior del celular y qué rol ve cada una.
import type { Rol } from './servidor'

export interface PaginaAdmin {
  ruta: string
  titulo: string
  grupo: 1 | 2 // 1 = "Cada fecha", 2 = "De vez en cuando"
  icono: keyof typeof ICONOS
  rol: Rol // rol mínimo que la ve
}

export const ICONOS = {
  fecha: '<path d="M3 5h14v12H3z"/><path d="M3 9h14M7 3v3M13 3v3"/>',
  torneos: '<path d="M5 3h10v4a5 5 0 0 1-10 0z"/><path d="M8 12h4M7 17h6M10 12v5"/>',
  equipos: '<circle cx="7" cy="7" r="3"/><path d="M2 17a5 5 0 0 1 10 0"/><circle cx="14" cy="8" r="2.5"/><path d="M12 17a4 4 0 0 1 6-3"/>',
  jugadores: '<path d="M3 17v-1a4 4 0 0 1 4-4h2a4 4 0 0 1 4 4v1"/><circle cx="8" cy="6" r="3"/><path d="M14 7h4M16 5v4"/>',
  sanciones: '<path d="M10 3 2 17h16z"/><path d="M10 8v4M10 14.5v.5"/>',
  pagos: '<path d="M2 6h16v9H2z"/><path d="M2 9h16"/><path d="M5 13h3"/>',
  playoffs: '<path d="M3 4h4v4H3zM3 12h4v4H3z"/><path d="M7 6h3v8H7M10 10h3"/><path d="M13 8h4v4h-4z"/>',
  sponsors: '<path d="M3 4h14v8H3z"/><path d="M7 16h6"/><path d="M10 12v4"/>',
  tienda: '<path d="M4 7h12l-1 10H5z"/><path d="M7 7a3 3 0 0 1 6 0"/>',
  ajustes: '<circle cx="10" cy="10" r="2.6"/><path d="M10 2v2M10 16v2M2 10h2M16 10h2M4.5 4.5l1.4 1.4M14.1 14.1l1.4 1.4M15.5 4.5l-1.4 1.4M5.9 14.1l-1.4 1.4"/>',
} as const

export const PAGINAS: PaginaAdmin[] = [
  { ruta: '/admin/fecha', titulo: 'Carga de fecha', grupo: 1, icono: 'fecha', rol: 'resultados' },
  { ruta: '/admin/torneos', titulo: 'Torneos', grupo: 1, icono: 'torneos', rol: 'admin' },
  { ruta: '/admin/jugadores', titulo: 'Lista de buena fe', grupo: 2, icono: 'jugadores', rol: 'admin' },
  { ruta: '/admin/equipos', titulo: 'Equipos', grupo: 2, icono: 'equipos', rol: 'admin' },
  { ruta: '/admin/sanciones', titulo: 'Sanciones', grupo: 2, icono: 'sanciones', rol: 'admin' },
  { ruta: '/admin/playoffs', titulo: 'Playoffs', grupo: 2, icono: 'playoffs', rol: 'admin' },
  { ruta: '/admin/pagos', titulo: 'Pagos y gastos', grupo: 2, icono: 'pagos', rol: 'admin' },
  { ruta: '/admin/sponsors', titulo: 'Sponsors', grupo: 2, icono: 'sponsors', rol: 'admin' },
  { ruta: '/admin/tienda', titulo: 'Tienda e Instagram', grupo: 2, icono: 'tienda', rol: 'admin' },
  { ruta: '/admin/ajustes', titulo: 'Ajustes', grupo: 2, icono: 'ajustes', rol: 'admin' },
]

export function paginasPara(rol: Rol): PaginaAdmin[] {
  return PAGINAS.filter(p => rol === 'admin' || p.rol === 'resultados')
}
