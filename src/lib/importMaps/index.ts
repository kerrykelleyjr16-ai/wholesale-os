export { propstreamMap } from './propstream'
export { batchleadsMap } from './batchleads'
export { batchdialerMap } from './batchdialer'
export { resimpliMap } from './resimpli'
export { countyMap } from './county'

import { propstreamMap } from './propstream'
import { batchleadsMap } from './batchleads'
import { batchdialerMap } from './batchdialer'
import { resimpliMap } from './resimpli'
import { countyMap } from './county'

export const PLATFORM_MAPS: Record<string, Record<string, string>> = {
  propstream: propstreamMap,
  batchleads: batchleadsMap,
  batchdialer: batchdialerMap,
  resimpli: resimpliMap,
  county_records: countyMap,
}

export const SUPPORTED_PLATFORMS = ['PropStream', 'BatchLeads', 'BatchDialer', 'REsimpli', 'County Records', 'Custom'] as const
export type SupportedPlatform = typeof SUPPORTED_PLATFORMS[number]
