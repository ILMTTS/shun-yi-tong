// Offline provisioning only. Never put the two-line login file in this repository.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {resolve,relative,isAbsolute,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash,randomBytes,pbkdf2Sync,createCipheriv,createDecipheriv} from 'node:crypto';
import {adminPanel} from './admin-panel.mjs';

const file = resolve(process.argv[2] || '');
const root = fileURLToPath(new URL('../',import.meta.url));
const rel = relative(root,file);
if (!isAbsolute(rel) && !rel.startsWith('..'+sep)) throw Error('Keep the login file outside the repository.');
const [name, password] = readFileSync(file,'utf8').trim().split(/\r?\n/);
if (!/^[^@\s]+@[^@\s]+$/.test(name) || name !== name.toLowerCase() || name.length>32 ||
    !/^[a-zA-Z0-9_-]{32,128}$/.test(password)) throw Error('Expected a lowercase email and a generated password.');
const dest = new URL('static/assets/scripts/member-access.js',import.meta.url);
const prefix = 'window.shunyiAccess = Object.freeze(';
const previous = existsSync(dest) ? JSON.parse(readFileSync(dest,'utf8').trim().slice(prefix.length,-2)) : null;
const id = createHash('sha256').update('shunyi-member:'+name).digest('base64');
const salt = previous?.salt || randomBytes(16).toString('base64');
const key = pbkdf2Sync(password,Buffer.from(salt,'base64'),600000,32,'sha256');
const aad = Buffer.from('shunyi-admin:v1:'+id);
const body = JSON.stringify({name, panel:adminPanel});
if (previous) {
  const dec = createDecipheriv('aes-256-gcm',key,Buffer.from(previous.iv,'base64'));
  const blob = Buffer.from(previous.data,'base64');
  dec.setAAD(aad);
  dec.setAuthTag(blob.subarray(-16));
  const old = Buffer.concat([dec.update(blob.subarray(0,-16)),dec.final()]).toString();
  if (old===body) { console.log('Admin panel is current.'); process.exit(0); }
}
const iv = randomBytes(12);
const enc = createCipheriv('aes-256-gcm',key,iv);
enc.setAAD(aad);
const data = Buffer.concat([enc.update(body,'utf8'),enc.final(),enc.getAuthTag()]).toString('base64');
writeFileSync(dest,prefix+JSON.stringify({id,salt,iv:iv.toString('base64'),data})+');\n');
console.log('Protected admin panel updated.');
