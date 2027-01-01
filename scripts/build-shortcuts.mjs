// Run with Node and ImageMagick 7 (librsvg). Only Gamebook uses this mark.
import {execFileSync} from 'node:child_process';
import {copyFileSync, readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const cwd = fileURLToPath(new URL('../',import.meta.url));
const svg = readFileSync(new URL('../favicon.svg',import.meta.url),'utf8');
const full = svg.replace('rx="54"', 'rx="0"');
// Keep the night sky edge to edge. Inset the whole portal to the maskable safe zone.
const masked = full.replace('<g id="portal">', '<g id="portal" transform="translate(128 128) scale(.79) translate(-128 -128)">');
if (full === svg || !masked.includes('scale(.79)')) throw Error('Check the SVG background and portal group');
function png(mark, size, name) {
  execFileSync('magick',['-background','none','-density','432','RSVG:-','-resize',size+'x'+size,
    '-strip','-depth','8', (mark === svg ? 'PNG32:' : 'PNG24:')+'lfai-icons/'+name+'.png'], {cwd,input:mark});
}
const tiny = [16,32,48];
for (const size of tiny) png(svg,size,'favicon-'+size);
for (const size of [96,192]) png(svg,size,'mark-'+size);
for (const size of [192,512]) png(full,size,'icon-'+size);
png(masked,512,'icon-maskable-512');
png(full,180,'apple-touch-icon');
png(full,1024,'lfai-app-icon');
execFileSync('magick',[...tiny.map(n=>'lfai-icons/favicon-'+n+'.png'), 'favicon.ico'],{cwd});
copyFileSync(cwd+'favicon.ico',cwd+'lfai-icons/favicon.ico');
