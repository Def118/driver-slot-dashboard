export type DriverStatus = 'Available' | 'Assigned' | 'Withdrawn' | 'Unavailable';

export const ALL_DRIVER_STATUSES: readonly DriverStatus[] = [
  'Available',
  'Assigned',
  'Withdrawn',
  'Unavailable',
] as const;
