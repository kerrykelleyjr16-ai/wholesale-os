export interface SkipTraceResult {
  phone: string | null
  email: string | null
  confidence: 'high' | 'medium' | 'low'
}

export async function skipTrace(ownerName: string, address: string): Promise<SkipTraceResult> {
  // Mock: returns fake contact info
  void address
  return {
    phone: '(214) 555-' + Math.floor(1000 + Math.random() * 9000),
    email: ownerName.split(' ')[0]?.toLowerCase() + '@example.com',
    confidence: 'medium',
  }
}
