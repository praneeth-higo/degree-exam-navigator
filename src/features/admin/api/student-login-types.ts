export type LoginStatus = 'created' | 'linked' | 'skipped';
export interface LoginResult { roll_no: string; status: LoginStatus; message: string }
export interface LoginRunOutcome { results: LoginResult[]; remaining: number }
