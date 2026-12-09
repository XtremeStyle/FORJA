export function iconMarkup(name: string): string;
export function confirmAction(title: string, text: string, confirmButtonText?: string): Promise<boolean>;
export function notify(title: string, icon?: 'info' | 'success' | 'error' | 'warning'): Promise<unknown>;
export function inviteToLogin(): Promise<void>;
