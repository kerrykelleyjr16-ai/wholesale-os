export { propstreamMap } from './propstream'
import { propstreamMap } from './propstream'

export const PLATFORM_MAPS: Record<string, Record<string, string>> = {
  propstream: propstreamMap,
}

export const SUPPORTED_PLATFORMS = ['PropStream', 'BatchLeads', 'BatchDialer', 'REsimpli', 'County Records', 'Custom'] as const
export type SupportedPlatform = typeof SUPPORTED_PLATFORMS[number]
