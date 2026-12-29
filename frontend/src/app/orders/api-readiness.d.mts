export interface ApiReadinessOptions {
  fetchImpl?: typeof fetch;
  sleep?: (milliseconds: number) => Promise<void>;
  attempts?: number;
  timeoutMs?: number;
  delayMs?: number;
}

export function waitForApiReady(api: string, options?: ApiReadinessOptions): Promise<boolean>;
