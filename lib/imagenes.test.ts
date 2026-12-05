import { describe, expect, it } from 'vitest'
import { MAX_BYTES, nombreDeArchivo, tamanoReducido, TIPOS_COMPROBANTE, TIPOS_IMAGEN, validarArchivo } from './imagenes'
import { coincide, normalizar } from './texto'

describe('tamanoReducido', () => {
  it('achica manteniendo la proporción', () => {
    expect(tamanoReducido(4000, 3000, 1600)).toEqual({ ancho: 1600, alto: 1200 })
    expect(tamanoReducido(1000, 3000, 600)).toEqual({ ancho: 200, alto: 600 })
  })
  it('no agranda una imagen chica', () => {
    expect(tamanoReducido(800, 600, 1600)).toEqual({ ancho: 800, alto: 600 })
  })
})

describe('nombreDeArchivo', () => {
  it('sin espacios ni acentos, con marca de tiempo', () => {
    expect(nombreDeArchivo('Martínez Voley', 'jpg', 123)).toBe('martinez-voley-123.jpg')
    expect(nombreDeArchivo('Pingüinos!!', '.png', 9)).toBe('pinguinos-9.png')
    expect(nombreDeArchivo('', 'pdf', 1)).toBe('archivo-1.pdf')
  })
})

describe('validarArchivo', () => {
  it('acepta imágenes y PDF para comprobantes', () => {
    expect(validarArchivo({ type: 'image/jpeg', size: 1000 }, TIPOS_COMPROBANTE)).toBeNull()
    expect(validarArchivo({ type: 'application/pdf', size: 1000 }, TIPOS_COMPROBANTE)).toBeNull()
  })
  it('rechaza tipos y tamaños no permitidos con un mensaje claro', () => {
    expect(validarArchivo({ type: 'application/pdf', size: 1000 }, TIPOS_IMAGEN)).toMatch(/JPG, PNG o WEBP/)
    expect(validarArchivo({ type: 'image/heic', size: 1000 }, TIPOS_COMPROBANTE)).toMatch(/foto .* o un PDF/)
    expect(validarArchivo({ type: 'image/png', size: MAX_BYTES + 1 }, TIPOS_IMAGEN)).toMatch(/5 MB/)
  })
})

describe('búsqueda sin acentos', () => {
  it('normaliza', () => {
    expect(normalizar('  Martínez ')).toBe('martinez')
    expect(normalizar(null)).toBe('')
  })
  it('coincide en cualquiera de los campos', () => {
    expect(coincide('pinguinos', 'Pingüinos')).toBe(true)
    expect(coincide('JUANI', 'Juan Ignacio', 'Juani')).toBe(true)
    expect(coincide('zz', 'Alter')).toBe(false)
    expect(coincide('', 'lo que sea')).toBe(true)
  })
})
