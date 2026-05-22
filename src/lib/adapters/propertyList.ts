import type { Lead } from '../types'

export async function importProperties(rows: Record<string, string>[], platformMap: Record<string, string>): Promise<Partial<Lead>[]> {
  return rows.map(row => {
    const mapped: Record<string, unknown> = {}
    for (const [ourField, theirHeader] of Object.entries(platformMap)) {
      if (row[theirHeader] !== undefined) {
        mapped[ourField] = row[theirHeader]
      }
    }
    return mapped as Partial<Lead>
  })
}
