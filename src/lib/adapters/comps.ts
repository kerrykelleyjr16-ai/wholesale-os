import type { CompRecord } from '../types'

export interface CompsResult {
  arv: number
  comps: CompRecord[]
}

export async function getComps(address: string, zip: string): Promise<CompsResult> {
  // Mock: returns fake comps based on zip
  void address
  void zip
  const base = 150000 + Math.floor(Math.random() * 100000)
  return {
    arv: base,
    comps: [
      { address: '100 Mock St', sale_price: base - 10000, sqft: 1200, sold_date: '2024-11-01' },
      { address: '200 Mock Ave', sale_price: base - 5000, sqft: 1150, sold_date: '2024-10-15' },
      { address: '300 Mock Blvd', sale_price: base + 5000, sqft: 1300, sold_date: '2024-09-20' },
    ],
  }
}
