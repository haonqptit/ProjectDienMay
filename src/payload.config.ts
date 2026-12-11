import 'dotenv/config'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { vi } from '@payloadcms/translations/languages/vi'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { collections, globals } from './collections'

const src = path.dirname(fileURLToPath(import.meta.url))

export default buildConfig({
  secret: process.env.PAYLOAD_SECRET || '',
  db: postgresAdapter({ pool: { connectionString: process.env.DATABASE_URL }, push: false,
    migrationDir: path.join(src, 'migrations') }),
  admin: { user: 'users', importMap: { baseDir: src } },
  i18n: { fallbackLanguage: 'vi', supportedLanguages: { vi } },
  email: () => ({
    name: 'disabled',
    defaultFromAddress: 'no-reply@example.invalid',
    defaultFromName: 'CMS',
    async sendEmail() { throw new Error('Email delivery is unavailable.') },
  }),
  collections,
  globals,
  editor: lexicalEditor(),
  sharp,
  upload: { limits: { fileSize: 12 * 1024 * 1024 } },
  typescript: { outputFile: path.join(src, 'payload-types.ts') },
})
