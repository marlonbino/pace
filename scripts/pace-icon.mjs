import {readFileSync,writeFileSync} from 'node:fs'
const data=readFileSync('src/components/pace/launcher.ts','utf8').split('base64,')[1].split('"')[0]
writeFileSync('public/pace-192.png',Buffer.from(data,'base64'))
