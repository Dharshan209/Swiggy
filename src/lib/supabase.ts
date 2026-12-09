export interface ResponseInput { q1: string; q2: string; q3: string; q3_other: string | null; q4: string }
export type SubmitResult = 'ok' | 'already' | 'error';
export async function submitResponse(_r: ResponseInput): Promise<SubmitResult> { return 'error'; }
