export interface SkipTraceResult {
  phone: string | null
  email: string | null
  confidence: 'high' | 'medium' | 'low'
  source?: string
}

// Provider-ready: set SKIP_TRACE_PROVIDER + SKIP_TRACE_API_KEY to use a real provider.
// Supported: 'mock' (default), 'batch' (BatchSkipTracing — stub, wire when account is ready)
export async function skipTrace(ownerName: string, address: string): Promise<SkipTraceResult> {
  const provider = process.env.SKIP_TRACE_PROVIDER ?? 'mock'
  const apiKey = process.env.SKIP_TRACE_API_KEY

  if (provider === 'batch' && apiKey) {
    // BatchSkipTracing integration — POST https://api.batchskiptracing.com/v1/skiptrace
    throw new Error('BatchSkipTracing not yet implemented — set SKIP_TRACE_PROVIDER=mock')
  }

  // Mock provider
  void address
  return {
    phone: '(214) 555-' + Math.floor(1000 + Math.random() * 9000),
    email: (ownerName.split(' ')[0]?.toLowerCase() ?? 'owner') + '@example.com',
    confidence: 'medium',
    source: 'mock',
  }
}
