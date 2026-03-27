/**
 * Simple API key validation for external services
 */

export function validateApiKey(apiKey: string): boolean {
  const expectedKey = process.env.EXTERNAL_API_KEY;
  if (!expectedKey) {
    console.warn('EXTERNAL_API_KEY environment variable not set');
    return false;
  }
  return apiKey === expectedKey;
}

export function getApiKeyFromHeaders(headers: Headers): string | null {
  return headers.get('X-API-Key') || headers.get('Authorization')?.replace('Bearer ', '') || null;
} 