// usage: node mkstate.mjs <user> <stateOut.json> <shotPrefix>
import { execFileSync } from 'child_process';
import fs from 'fs';
const [, , user, stateOut, shotPrefix] = process.argv;
const pws = JSON.parse(fs.readFileSync('/tmp/pr11_user_passwords.json','utf8'));
const pw = pws[user];
if(!pw){ console.error('no pw for',user); process.exit(1); }
execFileSync('node',['login.mjs',user,pw,stateOut,shotPrefix],{stdio:'inherit'});
