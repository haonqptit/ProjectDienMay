import { APIError, type Access, type CollectionConfig, type CollectionSlug, type Field, type GlobalConfig } from 'payload'

function hasRole(user: unknown, ...roles: string[]) {
  return !!user && typeof user === 'object' && 'role' in user && roles.includes(String(user.role))
}
export const admin: Access = ({ req }) => hasRole(req.user, 'super-admin')
const editor: Access = ({ req }) => hasRole(req.user, 'super-admin', 'editor')
const published: Access = args => editor(args) || { _status: { equals: 'published' } }
const everyone: Access = () => true
const deny: Access = () => false
const privateAccess = { read: admin, create: admin, update: admin, delete: admin }

const text = (name: string, required = false): Field => ({ name, type: 'text', required })
const short = (name: string): Field => ({ name, type: 'textarea' })
const rich = (name = 'description'): Field => ({ name, type: 'richText' })
const rel = (name: string, relationTo: CollectionSlug, hasMany = false): Field => hasMany
  ? { name, relationTo, hasMany: true, type: 'relationship' }
  : { name, relationTo, type: 'relationship', index: true }
const media = (name: string): Field => ({ name, relationTo: 'media', type: 'upload' })
const seo: Field = { name: 'seo', type: 'group', fields: [text('title'), short('description'), media('image')] }
const identity: Field[] = [
  text('name', true),
  { name: 'slug', type: 'text', required: true, unique: true, validate: (value: unknown) =>
    typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) ? true : 'Dùng chữ thường, số và dấu gạch ngang.' },
  { name: 'legacyUrl', type: 'text', admin: { readOnly: true } },
  { name: 'sourceHtml', type: 'text', admin: { readOnly: true },
    access: { read: ({ req }) => hasRole(req.user, 'editor', 'super-admin') } },
]
const publicCollections = ['products', 'categories', 'brands', 'post-categories', 'posts', 'pages', 'services', 'promotions'] as const
const reservedSlugs = new Set(['san-pham', 'tin-tuc', 'tim-kiem', 'admin', 'api', 'index'])
function content(slug: CollectionConfig['slug'], singular: string, plural: string, fields: Field[]): CollectionConfig {
  return { slug, labels: { singular, plural }, admin: { useAsTitle: 'name' },
    access: { read: published, create: editor, update: editor, delete: admin },
    hooks: { beforeValidate: [async ({ data, originalDoc, req }) => {
      if (slug === 'products' && data) {
        const price = { ...originalDoc, ...data }
        data.effectivePrice = price.contactPrice ? null : price.salePrice ?? price.originalPrice ?? null
      }
      const value = data?.slug
      if (!value || value === originalDoc?.slug || slug === 'banners') return data
      if (reservedSlugs.has(value)) throw new APIError('Đường dẫn đã dành cho hệ thống.', 400)
      for (const collection of publicCollections) {
        if (collection === slug) continue
        const match = await req.payload.find({ collection, req, overrideAccess: true, draft: true,
          depth: 0, limit: 1, where: { slug: { equals: value } }, select: {} })
        if (match.docs.length) throw new APIError('Đường dẫn đã được sử dụng.', 400)
      }
      return data
    }] },
    versions: { drafts: true }, fields: [...identity, ...fields, seo] }
}
function dated(): Field[] { return [rich(), media('image'), { name: 'publishedAt', type: 'date' }, text('author')] }

export const collections: CollectionConfig[] = [
  { slug: 'users', labels: { singular: 'Người dùng', plural: 'Người dùng' }, auth: {
    maxLoginAttempts: 5, lockTime: 10 * 60_000, cookies: { sameSite: 'Lax', secure: process.env.SECURE_COOKIES === 'true' },
  }, access: { ...privateAccess, read: args => admin(args) || (args.req.user ? { id: { equals: args.req.user.id } } : false),
    admin: ({ req }) => hasRole(req.user, 'editor', 'super-admin') },
  fields: [text('name'), { name: 'role', type: 'select', options: ['super-admin', 'editor'], required: true, defaultValue: 'super-admin',
    access: { update: ({ req }) => hasRole(req.user, 'super-admin') } }] },
  { slug: 'media', labels: { singular: 'Hình ảnh', plural: 'Thư viện hình ảnh' }, access: {
    read: everyone, create: editor, update: editor, delete: admin,
  }, upload: { staticDir: process.env.MEDIA_DIR || 'media', mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'],
    imageSizes: [{ name: 'card', width: 420, height: 420, fit: 'inside', withoutEnlargement: true, formatOptions: { format: 'webp' } }],
  }, fields: [text('alt', true), text('caption'), text('originalSource'),
    { name: 'sourceHash', type: 'text', unique: true, access: { read: ({ req }) => hasRole(req.user, 'editor', 'super-admin') } }] },
  content('categories', 'Danh mục', 'Danh mục', [rel('parent', 'categories'), media('image'), rich(),
    { name: 'order', type: 'number', defaultValue: 0 }]),
  content('brands', 'Thương hiệu', 'Thương hiệu', [media('logo'), rich()]),
  content('products', 'Sản phẩm', 'Sản phẩm', [
    { ...text('sku'), index: true } as Field, rel('category', 'categories'), rel('brand', 'brands'),
    { name: 'originalPrice', type: 'number', min: 0, index: true },
    { name: 'salePrice', type: 'number', min: 0, index: true },
    { name: 'contactPrice', type: 'checkbox' },
    { name: 'effectivePrice', type: 'number', min: 0, index: true, admin: { hidden: true } },
    short('shortDescription'), rich(), media('mainImage'),
    { name: 'gallery', type: 'array', fields: [media('image')] },
    { name: 'specifications', type: 'array', fields: [text('label', true), text('value', true)] },
    rel('related', 'products', true), short('warranty'),
    { name: 'stockStatus', type: 'select', options: ['in-stock', 'out-of-stock', 'preorder'] },
    { name: 'featured', type: 'checkbox', index: true },
  ]),
  content('post-categories', 'Chuyên mục', 'Chuyên mục bài viết', [rich()]),
  content('posts', 'Bài viết', 'Bài viết', [...dated(), rel('category', 'post-categories')]),
  content('pages', 'Trang nội dung', 'Trang nội dung', [...dated(), { name: 'kind', type: 'select', options: ['page', 'policy', 'contact'] }]),
  content('services', 'Dịch vụ', 'Dịch vụ', dated()),
  content('banners', 'Banner', 'Banner', [media('image'), text('target'), { name: 'order', type: 'number' }]),
  content('promotions', 'Khuyến mãi', 'Khuyến mãi', [rich(), rel('products', 'products', true)]),
  { slug: 'contacts', labels: { singular: 'Yêu cầu tư vấn', plural: 'Yêu cầu tư vấn' },
    access: { ...privateAccess, create: deny },
    admin: { useAsTitle: 'name' }, fields: [text('name', true), text('phone', true), { name: 'email', type: 'email' },
      short('message'), { name: 'status', type: 'select', options: ['new', 'resolved'], defaultValue: 'new' },
      { name: 'clientKey', type: 'text', index: true, admin: { hidden: true } }] },
  { slug: 'redirects', labels: { singular: 'Chuyển hướng', plural: 'Chuyển hướng' },
    access: { ...privateAccess, read: everyone }, admin: { useAsTitle: 'from' },
    fields: [{ name: 'from', type: 'text', required: true, unique: true }, text('to', true)] },
]
const menu: Field = { name: 'menu', type: 'array', fields: [text('name', true), text('path', true)] }
function global(slug: GlobalConfig['slug'], label: string, fields: Field[], editableBy: Access = admin): GlobalConfig {
  return { slug, label, fields, access: { read: everyone, update: editableBy } }
}
export const globals: GlobalConfig[] = [
  global('site-settings', 'Thông tin doanh nghiệp', [text('name'), media('logo'), media('favicon')]),
  global('header', 'Menu chính', [menu], editor),
  global('footer', 'Chân trang', [menu], editor),
  global('homepage', 'Trang chủ', [rel('banners', 'banners', true), rel('featured', 'products', true),
    rel('categories', 'categories', true), { name: 'commitments', type: 'array', fields: [text('name', true)] }], editor),
  global('contact-settings', 'Liên hệ', [text('hotline'), text('email'), text('address'), text('zalo'), text('facebook')]),
  global('seo-settings', 'SEO toàn trang', [seo]),
  global('theme-settings', 'Màu sắc', [text('primary'), text('accent')]),
]
