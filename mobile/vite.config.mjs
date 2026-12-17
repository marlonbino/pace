import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import {resolve} from 'node:path'
const stub=resolve('mobile/local.js')
export default defineConfig({
 root:resolve('mobile'), publicDir:resolve('public'),
 plugins:[react(),tailwind()],
 resolve:{alias:{'@/lib/pace.functions':stub,'@/lib/auth/use-current-user':stub,'@':resolve('src')}},
 build:{outDir:resolve('mobile-dist'),emptyOutDir:true}
})