import { DriverStatus } from './driver-status.model';
import { WithdrawalReason } from './withdrawal-reason.model';

export interface Driver {
  id: string;
  name: string;
}

export interface SlotActivity {
  message: string;
  timestamp: string;
}

interface SlotAssignmentBase {
  driver: Driver;
  latestActivity: SlotActivity;
}

export type SlotAssignment =
  | (SlotAssignmentBase & { status: Exclude<DriverStatus, 'Withdrawn'> })
  | (SlotAssignmentBase & {
      status: 'Withdrawn';
      withdrawalReason: WithdrawalReason;
      withdrawalNote?: string;
    });

export interface DeliverySlot {
  id: string;
  startsAt: string;
  assignments: SlotAssignment[];
}

export type SlotView = DeliverySlot & { visibleAssignments: SlotAssignment[] };
