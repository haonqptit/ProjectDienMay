import config from '@payload-config'
import { generatePageMetadata, RootPage } from '@payloadcms/next/views'
import { importMap } from '../importMap'

type RouteProps = Pick<Parameters<typeof RootPage>[0], 'params' | 'searchParams'>

export function generateMetadata(props: RouteProps) {
  return generatePageMetadata({ ...props, config })
}

export default function Page(props: RouteProps) {
  return RootPage({ ...props, config, importMap })
}
