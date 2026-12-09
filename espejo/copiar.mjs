// Copia la web pública de CazaPhish para publicarla en espejo.cazaphish.com (GitHub Pages).
// - Lee la lista de archivos de https://cazaphish.com/espejo-archivos.txt (la genera la publicación de la web).
//   Desde el 9 dic 2026 cazaphish.pages.dev redirige a cazaphish.com (para que nadie se salte las reglas de seguridad del dominio).
// - Descarga cada archivo; si falla la lista o más del 2 % de los archivos, se para sin publicar (se queda la copia anterior).
// - En cada página añade: noindex (para no duplicar en Google) y la misma política de seguridad (CSP) que cazaphish.com.
// - robots.txt que no deja indexar, sin sitemap, y el dominio propio (CNAME).
import fs from 'node:fs';
import path from 'node:path';

const ORIGEN = process.env.ORIGEN || 'https://cazaphish.com';
const DOMINIO = 'espejo.cazaphish.com';
const SALIDA = path.resolve(process.argv[2] || '_site');
const UA = 'Mozilla/5.0 (compatible; CazaPhish-espejo; +https://github.com/Martinezg-dev/cazaphish-espejo)';

async function traer(url, intentos = 3) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA }, redirect: 'follow', signal: AbortSignal.timeout(30000) });
      if (r.ok) return r;
      if (i >= intentos || r.status < 500) throw new Error(url + ' → ' + r.status);
    } catch (e) { if (i >= intentos) throw e; }
    await new Promise(res => setTimeout(res, 2000 * i));
  }
}

const lista = (await (await traer(ORIGEN + '/espejo-archivos.txt')).text()).split('\n').map(s => s.trim()).filter(Boolean);
const validas = lista.filter(p => /^\/[A-Za-z0-9._\-\/]+$/.test(p) && !p.includes('..') && !/(^|\/)(_worker\.js|_headers|_routes\.json|admin-[^/]*)$/.test(p));
if (validas.length < 100) throw new Error('Lista de archivos sospechosa: ' + validas.length + ' archivos');
console.log('Archivos en la lista:', validas.length);

// La misma CSP que cazaphish.com, sin frame-ancestors (no vale en <meta>)
const cab = (await traer(ORIGEN + '/')).headers.get('content-security-policy') || '';
const csp = cab.split(';').map(s => s.trim()).filter(s => s && !/^(frame-ancestors|report-uri|report-to|sandbox)\b/i.test(s)).join('; ');
if (!/script-src/.test(csp)) throw new Error('No se pudo leer la política de seguridad (CSP) de la web');
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const META = '<meta name="robots" content="noindex, nofollow"><meta http-equiv="Content-Security-Policy" content="' + esc(csp) + '">';

fs.rmSync(SALIDA, { recursive: true, force: true });
fs.mkdirSync(SALIDA, { recursive: true });
let fallos = [], paginas = 0;
const cola = validas.slice();
async function trabajador() {
  for (let p; (p = cola.shift()); ) {
    try {
      const r = await traer(ORIGEN + p);
      let datos = Buffer.from(await r.arrayBuffer());
      if (p.endsWith('.html')) {
        let html = datos.toString('utf8');
        if (!/<head[^>]*>/i.test(html)) throw new Error('página sin <head>');
        html = html.replace(/<head([^>]*)>/i, m => m + META);
        datos = Buffer.from(html, 'utf8'); paginas++;
      }
      const destino = path.join(SALIDA, p);
      if (!destino.startsWith(SALIDA + path.sep)) throw new Error('ruta fuera de la carpeta');
      fs.mkdirSync(path.dirname(destino), { recursive: true });
      fs.writeFileSync(destino, datos);
    } catch (e) { fallos.push(p + ': ' + e.message); }
  }
}
await Promise.all(Array.from({ length: 8 }, trabajador));
console.log('Páginas:', paginas, '· fallos:', fallos.length);
if (fallos.length) console.log(fallos.slice(0, 20).join('\n'));
if (fallos.length > validas.length * 0.02 || paginas < 50) throw new Error('Demasiados fallos: no se publica y se queda la copia anterior');

fs.writeFileSync(path.join(SALIDA, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
fs.rmSync(path.join(SALIDA, 'sitemap.xml'), { force: true });
fs.writeFileSync(path.join(SALIDA, 'CNAME'), DOMINIO + '\n');
fs.writeFileSync(path.join(SALIDA, '.nojekyll'), '');
fs.writeFileSync(path.join(SALIDA, 'espejo.json'), JSON.stringify({ copiado: new Date().toISOString(), origen: ORIGEN, archivos: validas.length }) + '\n');
console.log('Copia lista en', SALIDA);
