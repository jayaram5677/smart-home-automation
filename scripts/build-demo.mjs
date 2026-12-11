import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const files = [
    'static/css/style.css',
    'static/js/demo-transport.js',
    'static/js/room-control.js',
    'static/js/voice-control.js'
];
for (const file of files) {
    const output = new URL('dist/' + file, root);
    await mkdir(new URL('./', output), { recursive: true });
    await copyFile(new URL(file, root), output);
}
const template = await readFile(new URL('templates/index.html', root), 'utf8');
const page = template
    .replace(/{{ url_for\('static', filename='([^']+)'\) }}/g, './static/$1')
    .replace('https://cdnjs.cloudflare.com/ajax/libs/socket.io/4.0.1/socket.io.js', './static/js/demo-transport.js')
    .replace('<body>', '<body>\n    <p style="margin:0;padding:.65rem;text-align:center">Interactive demo · Devices are simulated in this tab.</p>');
await writeFile(new URL('dist/index.html', root), page);
