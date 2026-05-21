export type WithdrawalReason =
  | 'sick'
  | 'accident'
  | 'vehicle_issue'
  | 'personal_emergency'
  | 'other';

export const ALL_WITHDRAWAL_REASONS: readonly WithdrawalReason[] = [
  'sick',
  'accident',
  'vehicle_issue',
  'personal_emergency',
  'other',
] as const;

export const WITHDRAWAL_REASON_LABEL: Record<WithdrawalReason, string> = {
  sick: 'Sick',
  accident: 'Accident',
  vehicle_issue: 'Vehicle issue',
  personal_emergency: 'Personal emergency',
  other: 'Other',
};
