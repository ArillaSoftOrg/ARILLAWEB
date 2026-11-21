/**
 * Generates the bcrypt hash for the ADMIN_PASSWORD_HASH environment variable.
 *
 * Run it in YOUR OWN terminal (not through an assistant):
 *   node scripts/hash-admin-password.mjs
 *
 * The password is typed hidden, is never printed and is never written to disk.
 * Only the hash is printed. Copy it into Vercel -> Settings -> Environment Variables
 * (ADMIN_PASSWORD_HASH, Production) and redeploy.
 */
import bcrypt from 'bcryptjs';
import { stdin, stdout } from 'node:process';

function askHidden(prompt) {
  return new Promise((resolve, reject) => {
    if (!stdin.isTTY) {
      reject(new Error('Bu betik etkileşimli bir terminalde çalıştırılmalı.'));
      return;
    }
    stdout.write(prompt);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    let value = '';
    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === '\u0003') {
          stdin.setRawMode(false);
          stdout.write('\n');
          process.exit(130);
        }
        if (ch === '\r' || ch === '\n') {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.off('data', onData);
          stdout.write('\n');
          resolve(value);
          return;
        }
        if (ch === '\u007f' || ch === '\b') value = value.slice(0, -1);
        else value += ch;
      }
    };
    stdin.on('data', onData);
  });
}

const first = await askHidden('Yeni admin parolası (en az 12 karakter): ');
if (first.length < 12) {
  console.error('Parola en az 12 karakter olmalı.');
  process.exit(1);
}
const second = await askHidden('Parolayı tekrar yazın: ');
if (first !== second) {
  console.error('Parolalar eşleşmiyor.');
  process.exit(1);
}

console.log('\nADMIN_PASSWORD_HASH değeri (olduğu gibi kopyalayın):\n');
console.log(bcrypt.hashSync(first, 12));
console.log('\nNot: Hash "$" karakterleri içerir. Vercel panelinde olduğu gibi yapıştırın;');
console.log('bir .env dosyasına yazacaksanız tek tırnak içine alın.');
