import { DriverStatus } from './driver-status.model';
import { WithdrawalReason } from './withdrawal-reason.model';

export interface Filters {
  statuses: Set<DriverStatus>;
  nameQuery: string;
  timeRange: { fromHour: number; toHour: number } | null;
  reason: WithdrawalReason | null;
  problematicOnly: boolean;
}

export const EMPTY_FILTERS: Filters = {
  statuses: new Set(),
  nameQuery: '',
  timeRange: null,
  reason: null,
  problematicOnly: false,
};
