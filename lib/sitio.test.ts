import { describe, expect, it } from 'vitest'
import { fechaLarga, linkMaps, mapaEmbebido, normalizarTextosSitio, TEXTOS_RESPALDO, validarTextosSitio } from './sitio'

describe('textos del sitio', () => {
  it('lee config.sitio tal como lo cargó el SQL 13', () => {
    const t = normalizarTextosSitio({
      reglas: ['Una', 'Dos'], titulo: 'Bienvenidos', maps_url: null, direccion: 'Maestro Santana 335',
      temporada: 'Temporada 2026', descripcion: 'Desc', fecha_inicio: '2026-08-15', reglamento_url: null, fecha_fin_texto: 'Diciembre',
    })
    expect(t.reglas).toEqual(['Una', 'Dos'])
    expect(t.maps_url).toBeNull()
    // reglamento vacío: el link de siempre
    expect(t.reglamento_url).toBe(TEXTOS_RESPALDO.reglamento_url)
  })

  it('si falta algo o está vacío, usa el texto de antes (nunca un hueco)', () => {
    expect(normalizarTextosSitio(null)).toEqual({ ...TEXTOS_RESPALDO, maps_url: null })
    const t = normalizarTextosSitio({ titulo: '   ', reglas: [] })
    expect(t.titulo).toBe(TEXTOS_RESPALDO.titulo)
    expect(t.reglas).toEqual(TEXTOS_RESPALDO.reglas)
  })

  it('el mapa se arma con la dirección; "Abrir en Maps" usa maps_url si hay', () => {
    expect(mapaEmbebido('Maestro Santana 335, Tigre')).toBe('https://www.google.com/maps?q=Maestro%20Santana%20335%2C%20Tigre&output=embed')
    expect(linkMaps({ maps_url: null, direccion: 'A B' })).toBe('https://www.google.com/maps/search/?api=1&query=A%20B')
    expect(linkMaps({ maps_url: 'https://maps.app.goo.gl/x', direccion: 'A B' })).toBe('https://maps.app.goo.gl/x')
  })

  it('fecha larga en castellano', () => {
    expect(fechaLarga('2026-08-15')).toBe('15 de agosto de 2026')
    expect(fechaLarga(null)).toBeNull()
  })

  it('valida antes de guardar', () => {
    expect(validarTextosSitio(TEXTOS_RESPALDO)).toBeNull()
    expect(validarTextosSitio({ ...TEXTOS_RESPALDO, maps_url: 'maps.google.com' })).toMatch(/https/)
    expect(validarTextosSitio({ ...TEXTOS_RESPALDO, reglas: [' '] })).toMatch(/regla/)
  })
})
