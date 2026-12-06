#!/usr/bin/env python3
"""Banda de sonido del video tutorial, hecha desde cero (solo numpy).

    python3 scripts/video/sonido.py LINEA.json SALIDA.wav [--solo-efectos]

LINEA.json la arma montar.cjs: la duración total, los clips (parte, desde,
largo) y los eventos de la grabación ya puestos en el tiempo del video
(clic, tipeo, cartel, scroll, placa, éxito, rechazo, mensaje).

Música: original, sintetizada (nada de samples ni temas de terceros). Estilo
"transmisión deportiva": La menor, Am–F–C–G, 114,3 BPM (un tiempo = 0,525 s,
así los pasos del cierre, que se encienden cada 1,05 s, caen en el compás).
Cada parte arranca con un golpe justo cuando entra el título de su placa:
  apertura y parte A: arriba, con batería completa
  parte B (el panel, mucho para leer): más liviana y más baja
  parte C: intermedia
  cierre: crece con cada paso, se corta y remata con el título final.
Efectos: clic suave, teclas, el cartel que entra, scroll, la franja de las
placas, "guardado" (dos notas que suben), "rechazado" (dos que bajan), la
burbuja del mensaje y una nota por cada paso del cierre.
"""
import json
import sys
import wave

import numpy as np

SR = 44100
TIEMPO = 0.525          # segundos por negra
COMPAS = 4 * TIEMPO
rng = np.random.default_rng(7)


# ---------------------------------------------------------------- utilidades
def midi(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def tiempo(seg):
    return np.arange(int(seg * SR)) / SR


def filtro(x, lo=None, hi=None):
    """Pasa banda por FFT, con bordes suaves (para sonidos cortos)."""
    n = len(x)
    if n == 0:
        return x
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    g = np.ones_like(f)
    if lo:
        g *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4)
    if hi:
        g *= 1 / (1 + (f / hi) ** 4)
    return np.fft.irfft(X * g, n)


def sierra(f, t, armonicos=10, caida=1.0, detune=0.0):
    y = np.zeros_like(t)
    for k in range(1, armonicos + 1):
        if f * k > 9000:
            break
        y += np.sin(2 * np.pi * k * f * (1 + detune) * t + rng.uniform(0, 6.28) * (k > 1)) / k ** caida
    return y


def adsr(n, a=0.005, d=0.0, s=1.0, r=0.05):
    e = np.ones(n) * s
    na, nd, nr = int(a * SR), int(d * SR), int(r * SR)
    na = min(na, n)
    e[:na] = np.linspace(0, 1, na, endpoint=False) if na else e[:na]
    if nd:
        e[na:na + nd] = np.linspace(1, s, len(e[na:na + nd]))
    if nr and n > nr:
        e[-nr:] *= np.linspace(1, 0, nr)
    return e


class Pista:
    """Buffer estéreo que empieza en el segundo `origen` del video."""
    def __init__(self, segundos, origen=0.0):
        self.origen = origen
        self.n = int(segundos * SR) + SR
        self.b = np.zeros((self.n, 2), dtype=np.float32)

    def poner(self, x, t, gan=1.0, pan=0.0):
        """Suma x (mono o estéreo) en el segundo t. pan: -1 izquierda, 1 derecha."""
        i = int(round((t - self.origen) * SR))
        if i >= self.n or len(x) == 0:
            return
        if i < 0:
            x = x[-i:]
            i = 0
        x = x[: self.n - i]
        if x.ndim == 1:
            izq = np.cos((pan + 1) * np.pi / 4)
            der = np.sin((pan + 1) * np.pi / 4)
            self.b[i:i + len(x), 0] += x * gan * izq * 1.414
            self.b[i:i + len(x), 1] += x * gan * der * 1.414
        else:
            self.b[i:i + len(x)] += x * gan


def reverb(b, segundos=1.4, mezcla=0.25):
    """Convolución con una cola de ruido que decae (estéreo, por bloques)."""
    n_ir = int(segundos * SR)
    t = np.arange(n_ir) / SR
    out = b.copy() * (1 - mezcla)
    for c in range(2):
        ir = rng.standard_normal(n_ir) * np.exp(-t / (segundos / 5))
        ir = filtro(ir, lo=200, hi=6000)
        ir /= np.sqrt(np.sum(ir ** 2))
        bloque = 1 << 17
        nfft = 1 << int(np.ceil(np.log2(bloque + n_ir)))
        IR = np.fft.rfft(ir, nfft)
        y = np.zeros(len(b) + n_ir)
        for i in range(0, len(b), bloque):
            seg = b[i:i + bloque, c]
            y[i:i + len(seg) + n_ir] += np.fft.irfft(np.fft.rfft(seg, nfft) * IR, nfft)[: len(seg) + n_ir]
        out[:, c] += y[: len(b)] * mezcla
    return out


# ------------------------------------------------------------ instrumentos
def bombo():
    t = tiempo(0.45)
    f = 44 + 80 * np.exp(-t * 32)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 8)
    y += filtro(rng.standard_normal(len(t)), lo=1500) * np.exp(-t * 400) * 0.25
    return np.tanh(y * 1.6)


def tambor():
    t = tiempo(0.3)
    ruido = filtro(rng.standard_normal(len(t)), lo=900, hi=7000) * np.exp(-t * 17)
    cuerpo = np.sin(2 * np.pi * 190 * t) * np.exp(-t * 28)
    return ruido * 0.7 + cuerpo * 0.6


def aplauso():
    t = tiempo(0.25)
    y = np.zeros_like(t)
    for d in (0, 0.009, 0.019):
        i = int(d * SR)
        y[i:] += (rng.standard_normal(len(t) - i) * np.exp(-t[: len(t) - i] * 40))
    return filtro(y, lo=900, hi=5000) * 0.6


def platillo(abierto=False):
    t = tiempo(0.45 if abierto else 0.08)
    return filtro(rng.standard_normal(len(t)), lo=7000) * np.exp(-t * (9 if abierto else 70))


def crash():
    t = tiempo(2.2)
    y = filtro(rng.standard_normal(len(t)), lo=3500, hi=14000) * np.exp(-t * 2.2)
    return y * adsr(len(t), a=0.002)


def bajo(m, dur):
    t = tiempo(dur)
    f = midi(m)
    y = sierra(f, t, armonicos=9, caida=1.3) + 0.6 * np.sin(2 * np.pi * f / 2 * t)
    return y * adsr(len(t), a=0.004, r=0.03) * np.exp(-t * 3.5)


def colchon(notas, dur):
    t = tiempo(dur)
    izq = np.zeros_like(t)
    der = np.zeros_like(t)
    for m in notas:
        izq += sierra(midi(m), t, armonicos=7, caida=1.6, detune=-0.003)
        der += sierra(midi(m), t, armonicos=7, caida=1.6, detune=0.003)
    e = adsr(len(t), a=0.35, r=0.4)
    return np.stack([izq * e, der * e], axis=1) / len(notas)


def pulso(m, dur=0.28):
    t = tiempo(dur)
    f = midi(m)
    y = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t) + 0.12 * np.sin(2 * np.pi * 3 * f * t)
    return y * np.exp(-t * 13) * adsr(len(t), a=0.002, r=0.02)


def marimba(m, dur=0.9):
    t = tiempo(dur)
    f = midi(m)
    y = np.sin(2 * np.pi * f * t) * np.exp(-t * 6) + 0.5 * np.sin(2 * np.pi * 3.93 * f * t) * np.exp(-t * 18)
    return y * adsr(len(t), a=0.002, r=0.05)


def campana(m, dur=0.9):
    t = tiempo(dur)
    f = midi(m)
    y = (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * 2.76 * f * t) * np.exp(-t * 6)
         + 0.2 * np.sin(2 * np.pi * 5.4 * f * t) * np.exp(-t * 12))
    return y * np.exp(-t * 4.5) * adsr(len(t), a=0.003, r=0.05)


def barrido(dur, desde=300, hasta=4000, gan=1.0):
    """Ráfaga de aire que sube (la franja que entra)."""
    t = tiempo(dur)
    k = t / dur
    centro = desde * (hasta / desde) ** k
    y = np.zeros_like(t)
    for _ in range(40):
        r = rng.uniform(0.7, 1.4)
        y += np.sin(2 * np.pi * np.cumsum(centro * r) / SR + rng.uniform(0, 6.28))
    y = y / 40 + filtro(rng.standard_normal(len(t)), lo=desde, hi=hasta * 1.5) * 0.6
    return y * np.sin(np.pi * k) ** 1.5 * gan


def golpe():
    """Impacto grave para cuando entra un título."""
    t = tiempo(1.6)
    f = 32 + 60 * np.exp(-t * 10)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 3.2)
    y += filtro(rng.standard_normal(len(t)), hi=900) * np.exp(-t * 12) * 0.5
    return np.tanh(y * 0.9) / np.tanh(0.9)


def tic(agudo=1800, largo=0.03):
    t = tiempo(largo)
    y = np.sin(2 * np.pi * agudo * t) * np.exp(-t * 160)
    y += filtro(rng.standard_normal(len(t)), lo=2500) * np.exp(-t * 400) * 0.5
    return y


# ------------------------------------------------------------------ música
AM, F, C, G = 'Am', 'F', 'C', 'G'
ACORDES = {
    AM: dict(raiz=33, colchon=[57, 60, 64, 69], arpegio=[69, 72, 76, 81]),
    F: dict(raiz=29, colchon=[53, 57, 60, 65], arpegio=[65, 69, 72, 77]),
    C: dict(raiz=36, colchon=[55, 60, 64, 67], arpegio=[67, 72, 76, 79]),
    G: dict(raiz=31, colchon=[55, 59, 62, 67], arpegio=[67, 71, 74, 79]),
}
PROG = [AM, F, C, G, AM, F, C, G, F, G, AM, AM, F, G, C, G]

ESTILOS = {
    #            batería   bajo        arpegio  ganancia
    'arriba': dict(bat='completa', bajo='corcheas', arp=16, gan=1.0),
    'liviano': dict(bat='liviana', bajo='negras', arp=8, gan=0.72),
    'medio': dict(bat='media', bajo='corcheas', arp=16, gan=0.82),
    'intro': dict(bat='entra', bajo='negras', arp=16, gan=0.9),
}

S_BOMBO, S_TAMBOR, S_APLAUSO = bombo(), tambor(), aplauso()
S_HAT, S_HAT_AB = platillo(), platillo(True)


def seccion(m, desde, hasta, estilo, redoble=True):
    """Música de desde a hasta, con la grilla arrancando en desde."""
    e = ESTILOS[estilo]
    g = e['gan']
    n_comp = int(np.ceil((hasta - desde) / COMPAS)) + 1
    for c in range(n_comp):
        t0 = desde + c * COMPAS
        if t0 >= hasta:
            break
        ac = ACORDES[PROG[c % len(PROG)]]
        # colchón (va a la reverb)
        m['col'].poner(colchon(ac['colchon'], COMPAS + 0.4), t0, 0.16 * g)
        # bajo
        if e['bajo'] == 'corcheas':
            for k in range(8):
                nota = ac['raiz'] + (12 if k % 2 else 0)
                m['mus'].poner(bajo(nota, TIEMPO / 2), t0 + k * TIEMPO / 2, 0.42 * g)
        else:
            for k in range(4):
                m['mus'].poner(bajo(ac['raiz'] + (12 if k == 3 else 0), TIEMPO * 0.9), t0 + k * TIEMPO, 0.42 * g)
        # arpegio
        paso = TIEMPO / (e['arp'] / 4)
        orden = [0, 1, 2, 3, 2, 1, 2, 3]
        for k in range(int(round(COMPAS / paso))):
            nota = ac['arpegio'][orden[k % 8]]
            m['col'].poner(pulso(nota), t0 + k * paso, 0.085 * g, pan=-0.45 if k % 2 else 0.45)
        # batería
        bat = e['bat']
        if bat == 'entra' and c == 0:
            continue
        for k in range(4):
            tt = t0 + k * TIEMPO
            if bat in ('completa', 'media', 'entra') or k in (0, 2):
                m['mus'].poner(S_BOMBO, tt, 0.85 * g)
            if k in (1, 3):
                if bat == 'completa':
                    m['mus'].poner(S_APLAUSO, tt, 0.55 * g)
                    m['mus'].poner(S_TAMBOR, tt, 0.35 * g)
                elif bat in ('media', 'entra'):
                    m['mus'].poner(S_TAMBOR, tt, 0.42 * g)
                elif k == 3:
                    m['mus'].poner(S_TAMBOR, tt, 0.22 * g)
            m['mus'].poner(S_HAT, tt, 0.13 * g, pan=0.3)
            m['mus'].poner(S_HAT_AB if bat == 'completa' else S_HAT, tt + TIEMPO / 2, 0.1 * g, pan=0.3)
    # Final de la sección: se apaga en 0,6 s y, si hay batería, un redoble hacia el próximo golpe
    for pista, extra in ((m['mus'], 0.0), (m['col'], 0.3)):
        o = pista.origen
        pista.b[int((hasta + extra - o) * SR):] = 0
        i0, i1 = int((hasta - 0.6 - o) * SR), int((hasta - o) * SR)
        pista.b[i0:i1] *= np.linspace(1, 0.15, i1 - i0, dtype=np.float32)[:, None]
    if redoble and estilo != 'liviano':
        for k in range(8):
            m['red'].poner(S_TAMBOR, hasta - 0.525 + k * TIEMPO / 8, (0.12 + 0.05 * k) * g)


def musica(linea, total):
    """Arma las secciones según dónde caen las placas en el video."""
    placas = [e for e in linea['eventos'] if e['tipo'] == 'placa']
    golpes = {}
    for e in placas:
        parte = e.get('parte')
        golpes.setdefault(parte, e['t'])
    pistas = []
    # Secciones: (parte de la placa, estilo)
    orden = [('0', 'intro'), ('A', 'arriba'), ('B', 'liviano'), ('C', 'medio')]
    inicio_cierre = golpes.get('Z', total)
    marcas = [(golpes[p] + 0.3, est) for p, est in orden if p in golpes]
    marcas.sort()
    for i, (t, est) in enumerate(marcas):
        fin = marcas[i + 1][0] if i + 1 < len(marcas) else inicio_cierre + 0.8
        m = {k: Pista(fin - t + 3, origen=t) for k in ('mus', 'col', 'red')}
        seccion(m, t, fin, est)
        pistas.append(m)
    return pistas, inicio_cierre


def cierre(m, t, total, pasos=8):
    """Los pasos se encienden en t+0,8+i·1,05 (cada 2 tiempos): crece, corta y remata."""
    g0 = t + 0.8
    fin_pasos = g0 + pasos * 2 * TIEMPO
    escala = [57, 60, 62, 64, 67, 69, 72, 74, 76]
    prog = [AM, AM, F, F, C, C, G, G]
    for i in range(pasos):
        tt = g0 + i * 2 * TIEMPO
        ac = ACORDES[prog[i]]
        crece = 0.55 + 0.45 * i / (pasos - 1)
        m['col'].poner(colchon(ac['colchon'], 2 * TIEMPO + 0.3), tt, 0.15 * crece)
        for k in range(2):
            m['mus'].poner(S_BOMBO, tt + k * TIEMPO, 0.8 * crece)
            m['mus'].poner(S_HAT, tt + k * TIEMPO + TIEMPO / 2, 0.1 * crece, pan=0.3)
            m['mus'].poner(bajo(ac['raiz'], TIEMPO / 2), tt + k * TIEMPO, 0.4 * crece)
            m['mus'].poner(bajo(ac['raiz'] + 12, TIEMPO / 2), tt + k * TIEMPO + TIEMPO / 2, 0.4 * crece)
        for k in range(4):
            m['col'].poner(pulso(ac['arpegio'][k]), tt + k * TIEMPO / 2, 0.08 * crece, pan=-0.4 if k % 2 else 0.4)
        # la nota del paso
        m['fx'].poner(marimba(escala[i]), tt, 0.32, pan=-0.5 + i / (pasos - 1))
        m['fx'].poner(marimba(escala[i] + 12), tt, 0.12, pan=-0.5 + i / (pasos - 1))
    # redoble en el último paso, corte y remate con el título "Torneo Santana" (t + 9,5 s)
    for k in range(8):
        m['red'].poner(S_TAMBOR, fin_pasos - TIEMPO + k * TIEMPO / 8, 0.12 + 0.05 * k)
    remate = t + 0.8 + pasos * 1.05 + 0.3
    m['fx'].poner(golpe(), remate, 0.5)
    m['fx'].poner(crash(), remate, 0.32)
    dur = max(1.0, total - remate)
    acorde = colchon([45, 57, 64, 69, 71, 76], dur + 0.5)
    acorde *= np.exp(-np.arange(len(acorde)) / SR / (dur / 2.2))[:, None]
    m['col'].poner(acorde, remate, 0.3)
    m['col'].poner(campana(81, 2.5), remate + 0.02, 0.18)
    m['col'].poner(campana(88, 2.5), remate + 0.1, 0.1)


# ------------------------------------------------------------------ efectos
def efectos(fx, eventos):
    for e in eventos:
        t, tipo = e['t'], e['tipo']
        if tipo == 'clic':
            fx.poner(tic(1500 + rng.uniform(-80, 80)), t, 0.16)
        elif tipo == 'tipeo':
            n = max(1, e.get('n', 1))
            d0 = e.get('desde', t - 0.08 * n)
            for k in range(n):
                fx.poner(tic(rng.uniform(2600, 3400), 0.015), d0 + (k + 0.5) * (t - d0) / n, rng.uniform(0.05, 0.08), pan=rng.uniform(-0.2, 0.2))
        elif tipo == 'cartel':
            fx.poner(barrido(0.32, 600, 5000, 0.13), t - 0.05, 1.0, pan=-0.3)
            fx.poner(pulso(76, 0.25), t + 0.18, 0.06)
        elif tipo == 'scroll':
            fx.poner(barrido(max(0.4, e.get('dur', 1)), 250, 1400, 0.12), t, 1.0)
        elif tipo == 'placa':
            v = e.get('tipo_placa', 'titulo')
            if v == 'suave':
                fx.poner(barrido(0.6, 300, 3500, 0.16), t, 1.0, pan=0.4)
            elif v == 'cierre':
                fx.poner(barrido(0.5, 300, 3500, 0.14), t, 1.0)
                fx.poner(golpe(), t + 0.12, 0.25)
            else:
                # las franjas entran deslizando (0–0,7 s) y el título sube a los 0,3 s
                fx.poner(barrido(0.75, 250, 5000, 0.28), t - 0.05, 1.0, pan=0.5)
                fx.poner(golpe(), t + 0.3, 0.3)
                fx.poner(crash(), t + 0.3, 0.15)
        elif tipo == 'exito':
            fx.poner(campana(81), t, 0.15, pan=0.2)
            fx.poner(campana(88), t + 0.11, 0.15, pan=0.2)
        elif tipo == 'rechazo':
            fx.poner(campana(76), t, 0.11)
            fx.poner(campana(72), t + 0.13, 0.11)
        elif tipo == 'mensaje':
            fx.poner(pulso(79, 0.15), t, 0.2)
            fx.poner(pulso(84, 0.2), t + 0.07, 0.2)
        elif tipo == 'corte':
            fx.poner(barrido(0.35, 400, 2500, 0.05), t - 0.2, 1.0)


# ----------------------------------------------------------------- armado
def main():
    linea = json.load(open(sys.argv[1], encoding='utf-8'))
    salida = sys.argv[2]
    solo_efectos = '--solo-efectos' in sys.argv
    total = linea['duracion']
    # Las placas dicen de qué parte son
    for e in linea['eventos']:
        # (las primeras grabaciones guardaron la variante en `tipo`)
        if e['tipo'] in ('titulo', 'cierre', 'suave'):
            e['variante'], e['tipo'] = e['tipo'], 'placa'
        if e['tipo'] == 'placa':
            e['tipo_placa'] = e.get('variante') or 'titulo'

    mus = Pista(total)
    col = Pista(total)
    fx = Pista(total)
    fx_rev = Pista(total)
    if not solo_efectos:
        secciones, t_cierre = musica(linea, total)
        for s in secciones:
            for pista, destino in ((s['mus'], mus), (s['red'], mus), (s['col'], col)):
                i = int(round(pista.origen * SR))
                largo = min(pista.n, destino.n - i)
                destino.b[i:i + largo] += pista.b[:largo]
        cie = {k: Pista(total) for k in ('mus', 'col', 'red', 'fx')}
        if t_cierre < total:
            cierre(cie, t_cierre, total)
        mus.b += cie['mus'].b + cie['red'].b
        col.b += cie['col'].b
        fx_rev.b += cie['fx'].b
    efectos(fx, linea['eventos'])

    musica_total = mus.b + reverb(col.b, 1.6, 0.35)
    efectos_total = fx.b + reverb(fx_rev.b + fx.b * 0.25, 1.2, 0.3) - fx.b * 0.25 * 0.7
    mezcla = musica_total * 0.32 + efectos_total
    # fundido de entrada y salida
    n = int(total * SR)
    mezcla = mezcla[:n]
    mezcla[: int(0.05 * SR)] *= np.linspace(0, 1, int(0.05 * SR))[:, None]
    fin = int(2.5 * SR)
    mezcla[-fin:] *= np.linspace(1, 0, fin)[:, None] ** 1.5
    # nivel: RMS de -18,5 dBFS y un limitador suave desde 0,55 con techo en
    # 0,7 (-3 dBFS: la compresión a AAC después sube los picos hasta ~2 dB)
    rms = np.sqrt(np.mean(mezcla ** 2)) or 1
    mezcla *= 10 ** (-18.5 / 20) / rms
    a = np.abs(mezcla)
    lim = np.where(a > 0.55, np.sign(mezcla) * (0.55 + 0.15 * np.tanh((a - 0.55) / 0.15)), mezcla)
    pcm = (np.clip(lim, -1, 1) * 32767).astype('<i2')
    with wave.open(salida, 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print(f'{salida}: {total:.1f} s, pico {np.max(np.abs(lim)):.2f}')


if __name__ == '__main__':
    main()
