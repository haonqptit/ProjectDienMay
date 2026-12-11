import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'

const config = [
  { ignores: ['.next/**', '.tools/**', 'src/payload-types.ts', 'src/app/(payload)/admin/importMap.js', 'src/migrations/**'] },
  ...nextVitals,
  ...nextTs,
]
export default config
