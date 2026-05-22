export function logError(context: string, detail: unknown) {
  console.error(`[Algorithmic Architect] ${context}`, detail);
}

export function friendlyFromResponse(
  status: number,
  serverMessage?: string,
): string {
  if (status === 400) {
    return 'Please type a question before sending.';
  }
  if (status >= 500) {
    if (serverMessage?.toLowerCase().includes('busy')) {
      return 'The AI is busy right now. Wait about a minute, then try again.';
    }
    if (
      serverMessage?.toLowerCase().includes('quota') ||
      serverMessage?.toLowerCase().includes('limit')
    ) {
      return 'Usage limit reached. Please wait a bit and try again later.';
    }
    return 'We could not get an answer right now. Please try again in a moment.';
  }
  return 'Something went wrong. Please try again.';
}

export function friendlyFromNetworkError(): string {
  return 'Cannot reach the server. Make sure the backend is running, then try again.';
}
