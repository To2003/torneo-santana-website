// Placas animadas del video (HTML + CSS), con el estilo Transmisión: fondo
// noche, franjas naranja y amarilla que entran deslizando, Barlow cursiva.
// Las animaciones arrancan cuando el grabador agrega la clase v-anima al body.

const BASE_CSS = `
  <style>
    body { margin: 0; background: #0d2340; overflow: hidden }
    .v-placa { position: fixed; inset: 0; background: radial-gradient(ellipse at 25% 40%, #17224a 0%, #0d2340 65%); color: #eef2ff; overflow: hidden;
      font-family: var(--tv-texto, Inter, sans-serif) }
    .v-t { font-family: var(--tv-titulos, 'Barlow Condensed', sans-serif); font-weight: 900; font-style: italic; text-transform: uppercase; letter-spacing: .5px }
    .v-franja { position: absolute; top: -300px; bottom: -300px; width: 260px; transform: skewX(-24deg) translateX(900px); opacity: 0 }
    .v-franja.n { right: 18%; background: #e8752a }
    .v-franja.a { right: calc(18% - 60px); width: 46px; background: #f5a623 }
    .v-anima .v-franja { animation: v-franja .7s cubic-bezier(.2,.7,.2,1) forwards }
    .v-anima .v-franja.a { animation-delay: .12s }
    @keyframes v-franja { to { transform: skewX(-24deg) translateX(0); opacity: 1 } }
    .v-sube { opacity: 0; transform: translateY(30px) }
    .v-anima .v-sube { animation: v-sube .6s cubic-bezier(.2,.7,.2,1) forwards; animation-delay: var(--d, .3s) }
    @keyframes v-sube { to { opacity: 1; transform: none } }
    .v-cinta { position: absolute; left: 0; right: 0; bottom: 0; height: 22px; background: #f5a623; transform: scaleX(0); transform-origin: left }
    .v-anima .v-cinta { animation: v-cinta .9s .2s cubic-bezier(.2,.7,.2,1) forwards }
    @keyframes v-cinta { to { transform: scaleX(1) } }
  </style>`

// Placa de título: letra de la parte (A/B/C) en un paralelogramo, título enorme y bajada
function placaTitulo({ letra, titulo, bajada }) {
  return `${BASE_CSS}
  <div class="v-placa">
    <span class="v-franja n"></span><span class="v-franja a"></span>
    <div style="position:absolute;left:150px;top:50%;transform:translateY(-50%);max-width:1150px">
      ${letra ? `<div class="v-sube v-t" style="--d:.15s;display:inline-block;background:#e8752a;color:#0d2340;font-size:44px;padding:6px 34px;clip-path:polygon(8% 0,100% 0,92% 100%,0 100%);margin-bottom:24px">Parte ${letra}</div>` : ''}
      <div class="v-sube v-t" style="--d:.3s;font-size:150px;line-height:.86">${titulo}</div>
      ${bajada ? `<div class="v-sube" style="--d:.6s;font-size:44px;color:#c9d2ee;margin-top:28px;font-weight:600">${bajada}</div>` : ''}
    </div>
    <div class="v-cinta"></div>
  </div>`
}

// Cierre: los pasos del circuito se encienden de a uno, unidos por una franja
function placaCierre(pasos) {
  const filas = pasos.map((p, i) => `
    <div class="v-paso" style="--i:${i}">
      <span class="v-num v-t">${i + 1}</span>
      <span class="v-t v-nom">${p}</span>
    </div>`).join('')
  return `${BASE_CSS}
  <style>
    .v-pasos { position: absolute; left: 150px; right: 150px; top: 250px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 34px 40px }
    .v-paso { display: flex; align-items: center; gap: 18px; opacity: .12; transform: translateY(16px); transition: none }
    .v-anima .v-paso { animation: v-paso .5s cubic-bezier(.2,.7,.2,1) forwards; animation-delay: calc(.8s + var(--i) * 1.05s) }
    @keyframes v-paso { to { opacity: 1; transform: none } }
    .v-num { flex: none; width: 92px; height: 92px; display: grid; place-items: center; background: #f5a623; color: #0d2340; font-size: 60px;
      clip-path: polygon(12% 0, 100% 0, 88% 100%, 0 100%) }
    .v-nom { font-size: 46px; line-height: .95 }
    .v-linea { position: absolute; left: 150px; right: 150px; top: 640px; height: 10px; background: linear-gradient(90deg, #e8752a, #f5a623);
      transform: scaleX(0); transform-origin: left }
    .v-anima .v-linea { animation: v-cinta ${pasos.length * 1.05}s .8s linear forwards }
  </style>
  <div class="v-placa">
    <div class="v-sube v-t" style="--d:.1s;position:absolute;left:150px;top:110px;font-size:92px">Todo el circuito</div>
    <div class="v-pasos">${filas}</div>
    <div class="v-linea"></div>
    <div class="v-sube v-t" style="--d:${(0.8 + pasos.length * 1.05 + 0.3).toFixed(2)}s;position:absolute;left:150px;top:720px;font-size:120px;color:#f5a623">Torneo Santana</div>
    <div class="v-sube" style="--d:${(0.8 + pasos.length * 1.05 + 0.7).toFixed(2)}s;position:absolute;left:156px;top:860px;font-size:46px;color:#c9d2ee;font-weight:600">Todo en un solo lugar</div>
    <div class="v-cinta"></div>
  </div>`
}

// Burbuja de WhatsApp (escena C1): lo que le llega al capitán. El link es de
// ejemplo, sin token real.
function burbujaWhatsapp() {
  return `${BASE_CSS}
  <div class="v-placa">
    <span class="v-franja n"></span><span class="v-franja a"></span>
    <div style="position:absolute;left:34%;top:50%;transform:translate(-50%,-50%);width:445px;height:940px;border-radius:52px;background:#05070f;padding:14px;box-shadow:0 0 0 3px #2a3972,0 30px 80px rgba(0,0,0,.6)">
      <div style="width:100%;height:100%;border-radius:40px;background:#0b141a;overflow:hidden;display:flex;flex-direction:column">
        <div style="background:#1f2c33;color:#e9edef;padding:26px 22px 16px;font:600 22px Inter,sans-serif;display:flex;align-items:center;gap:12px">
          <span style="width:44px;height:44px;border-radius:50%;background:#f5a623;display:grid;place-items:center;color:#0d2340;font:900 italic 20px var(--tv-titulos)">TS</span>Torneo Santana
        </div>
        <div style="flex:1;padding:26px 16px">
          <div class="v-sube" style="--d:.5s;background:#005c4b;color:#e9edef;border-radius:14px 14px 14px 4px;padding:14px 16px;font:400 21px/1.35 Inter,sans-serif;max-width:92%">
            ¡Hola! Este es el link de la cuenta de <b>Equipo de ejemplo</b> en el Torneo Santana (saldo: $40.000). Ahí ves lo que deben y podés subir el comprobante cuando pagues:
            <span style="color:#53bdeb;text-decoration:underline;display:block;margin-top:6px">torneosantana…/equipo/••••••</span>
            <span style="display:block;text-align:right;font-size:15px;color:#9fb0b8;margin-top:6px">20:14 ✓✓</span>
          </div>
        </div>
      </div>
    </div>
  </div>`
}

module.exports = { placaTitulo, placaCierre, burbujaWhatsapp }
