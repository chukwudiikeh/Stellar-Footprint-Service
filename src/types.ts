export type ResponseEnvelope<T = unknown> =
  | { success: true; data: T }
  | { success: false; error: string };
