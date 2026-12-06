import { describe, expect, it } from 'vitest'
import { MENSAJE_GENERICO, traducirError } from './errores'

describe('traducirError', () => {
  it('el jugador en dos equipos de la misma zona dice en cuál está', () => {
    const error = {
      code: '23505',
      message: 'duplicate key value violates unique constraint "plantel_torneo_id_zona_jugador_id_key"',
      details: 'Key (torneo_id, zona, jugador_id)=(2, 1, 116) already exists.',
    }
    expect(traducirError(error, { zonaRepetida: () => 'Ya está en Alter, que es de la misma zona' }))
      .toBe('Ya está en Alter, que es de la misma zona')
  })

  it('sin contexto, la zona repetida igual se explica', () => {
    const error = { code: '23505', message: 'duplicate key', details: 'Key (torneo_id, zona, jugador_id)=(2, 1, 5) already exists.' }
    expect(traducirError(error)).toBe('Ese jugador ya está en otro equipo de la misma zona.')
  })

  it('un duplicado común usa el mensaje del contexto', () => {
    expect(traducirError({ code: '23505', message: 'duplicate key value' }, { duplicado: 'Ya hay un equipo con ese nombre' }))
      .toBe('Ya hay un equipo con ese nombre')
  })

  it('RLS y permisos', () => {
    expect(traducirError({ code: '42501', message: 'new row violates row-level security policy for table "equipos"' }))
      .toBe('No tenés permiso para hacer esto.')
    expect(traducirError({ message: 'permission denied for table cargos' })).toBe('No tenés permiso para hacer esto.')
  })

  it('clave foránea al borrar algo que se usa', () => {
    const error = { code: '23503', message: 'update or delete on table "equipos" violates foreign key constraint', details: 'Key (id)=(3) is still referenced from table "partidos".' }
    expect(traducirError(error, { enUso: 'Ese equipo tiene partidos cargados' })).toBe('Ese equipo tiene partidos cargados')
    expect(traducirError(error)).toMatch(/se usa en otro lado/)
  })

  it('mensajes propios de las funciones de la base pasan tal cual', () => {
    expect(traducirError({ code: 'P0001', message: 'El monto supera lo que debe el equipo' }))
      .toBe('El monto supera lo que debe el equipo')
  })

  it('sin conexión y sesión vencida', () => {
    expect(traducirError(new TypeError('fetch failed'))).toMatch(/conexión/)
    expect(traducirError({ code: 'PGRST301', message: 'JWT expired' })).toMatch(/sesión venció/)
  })

  it('formatos y datos faltantes', () => {
    expect(traducirError({ code: '22P02', message: 'invalid input syntax for type integer: "abc"' })).toMatch(/formato/)
    expect(traducirError({ code: '23502', message: 'null value in column "nombre"' })).toBe('Falta completar un dato obligatorio.')
  })

  it('lo desconocido da un mensaje genérico, nunca el texto técnico', () => {
    expect(traducirError({ code: 'XX000', message: 'internal error at foo.c:123' })).toBe(MENSAJE_GENERICO)
    expect(traducirError(null)).toBe(MENSAJE_GENERICO)
  })
})
