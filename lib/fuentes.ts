import { Barlow_Condensed, Inter } from 'next/font/google'

// Tipografía del rediseño "Transmisión": Barlow Condensed 800/900 (también
// cursiva) para títulos, marcadores y números grandes; Inter para el texto.
// Solo los pesos usados. Se importan desde un solo módulo para que el sitio,
// la página del capitán y el 404 compartan los mismos archivos.
export const fuenteTitulos = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['800', '900'],
  style: ['normal', 'italic'],
  variable: '--font-barlow-tv',
  display: 'swap',
})

export const fuenteTexto = Inter({ subsets: ['latin'], variable: '--font-texto', display: 'swap' })

export const clasesFuentes = `${fuenteTitulos.variable} ${fuenteTexto.variable}`
