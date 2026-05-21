import { DeliverySlot, Driver, SlotAssignment } from '../models/delivery-slot.model';
import { DriverStatus } from '../models/driver-status.model';
import { WithdrawalReason } from '../models/withdrawal-reason.model';

const DRIVERS: Driver[] = [
  { id: 'd-1', name: 'Sipho Mthembu' },
  { id: 'd-2', name: 'Naledi Khumalo' },
  { id: 'd-3', name: 'Tariq Botha' },
  { id: 'd-4', name: 'Aisha Patel' },
  { id: 'd-5', name: 'Bongani Dlamini' },
  { id: 'd-6', name: 'Mary Lategan' },
  { id: 'd-7', name: 'Johan van der Merwe' },
  { id: 'd-8', name: 'Thandiwe Nkosi' },
];

export const ALL_DRIVERS = DRIVERS;

function dayOffset(days: number): Date {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(0, 0, 0, 0);
  return date;
}

function isoAt(day: Date, hour: number, minute = 0): string {
  const date = new Date(day);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

function hhmm(hour: number, minute: number): string {
  return `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
}

// Picked deterministically by (driverId, hour) so output is stable across reloads.
const ASSIGN_PHRASES = [
  'Allocated by dispatch',
  'Auto-assigned by routing engine',
  'Dispatch assigned route #4471',
  'Assigned (override by ops)',
];
const AVAILABLE_PHRASES = [
  'Logged on at start of shift',
  'Self-assigned via mobile app',
  'Opted in from break',
  'Returned to availability',
];
const UNAVAILABLE_PHRASES = [
  'Marked off-shift',
  'On scheduled break',
  'Pre-shift, not yet on duty',
];

const SICK_PHRASES = [
  'Phoned in sick, flu symptoms',
  'Out sick, doctor visit booked',
  'Reported sick this morning',
];
const ACCIDENT_PHRASES = [
  'Minor collision en route, safe but vehicle damaged',
  'Rear-ended at traffic light, awaiting traffic officer',
];
const VEHICLE_PHRASES = [
  'Flat tyre at depot, awaiting roadside',
  'Battery dead, mechanic dispatched',
  'Coolant warning, vehicle returned to depot',
];
const PERSONAL_PHRASES = [
  'Family emergency, leaving shift',
  'School called, child needs collection',
];

// Seed uses driverId.charCodeAt(2), which is the digit in IDs of the form `d-N`.
// Adding double-digit drivers would need a wider index.
function pick<T>(bank: readonly T[], seed: number): T {
  const idx = ((seed % bank.length) + bank.length) % bank.length;
  return bank[idx];
}

function withdrawalPhrase(reason: WithdrawalReason, seed: number): string {
  switch (reason) {
    case 'sick': return pick(SICK_PHRASES, seed);
    case 'accident': return pick(ACCIDENT_PHRASES, seed);
    case 'vehicle_issue': return pick(VEHICLE_PHRASES, seed);
    case 'personal_emergency': return pick(PERSONAL_PHRASES, seed);
    case 'other': return 'Withdrew, see note';
  }
}

function withdrawalMessage(reason: WithdrawalReason, hour: number, minute: number, seed: number): string {
  return `${withdrawalPhrase(reason, seed)} at ${hhmm(hour, minute)}`;
}

type SeedRow =
  | {
      driverId: string;
      status: Exclude<DriverStatus, 'Withdrawn'>;
      activityMinute: number;
      messageOverride?: string;
    }
  | {
      driverId: string;
      status: 'Withdrawn';
      activityMinute: number;
      reason: WithdrawalReason;
      note?: string;
      messageOverride?: string;
    };

interface SeedSlot {
  hour: number;
  assignments: SeedRow[];
}

const STORY_TODAY: SeedSlot[] = [
  { hour: 6, assignments: [
    { driverId: 'd-3', status: 'Available', activityMinute: 2 },
    { driverId: 'd-7', status: 'Unavailable', activityMinute: 0 },
  ]},
  { hour: 7, assignments: [
    { driverId: 'd-3', status: 'Assigned', activityMinute: 5 },
    { driverId: 'd-1', status: 'Available', activityMinute: 12 },
    { driverId: 'd-6', status: 'Available', activityMinute: 25 },
  ]},
  { hour: 8, assignments: [
    { driverId: 'd-1', status: 'Assigned', activityMinute: 5 },
    { driverId: 'd-3', status: 'Assigned', activityMinute: 30 },
    { driverId: 'd-6', status: 'Available', activityMinute: 12 },
    { driverId: 'd-8', status: 'Available', activityMinute: 50 },
  ]},
  { hour: 9, assignments: [
    { driverId: 'd-4', status: 'Withdrawn', activityMinute: 5, reason: 'sick',
      messageOverride: 'Out sick a third day, asked for the week off at 09:05' },
    { driverId: 'd-5', status: 'Withdrawn', activityMinute: 32, reason: 'vehicle_issue' },
    { driverId: 'd-2', status: 'Assigned', activityMinute: 10 },
    { driverId: 'd-3', status: 'Assigned', activityMinute: 0 },
  ]},
  { hour: 10, assignments: [
    { driverId: 'd-6', status: 'Withdrawn', activityMinute: 8, reason: 'personal_emergency' },
    { driverId: 'd-1', status: 'Assigned', activityMinute: 2 },
    { driverId: 'd-2', status: 'Assigned', activityMinute: 5 },
    { driverId: 'd-3', status: 'Assigned', activityMinute: 1 },
    { driverId: 'd-8', status: 'Available', activityMinute: 12 },
  ]},
  { hour: 11, assignments: [
    { driverId: 'd-1', status: 'Assigned', activityMinute: 0 },
    { driverId: 'd-2', status: 'Assigned', activityMinute: 3 },
    { driverId: 'd-7', status: 'Available', activityMinute: 15 },
    { driverId: 'd-8', status: 'Assigned', activityMinute: 5 },
  ]},
  { hour: 12, assignments: [
    { driverId: 'd-2', status: 'Unavailable', activityMinute: 0 },
    { driverId: 'd-3', status: 'Unavailable', activityMinute: 0 },
    { driverId: 'd-7', status: 'Available', activityMinute: 5 },
    { driverId: 'd-8', status: 'Assigned', activityMinute: 8 },
  ]},
  { hour: 13, assignments: [
    { driverId: 'd-1', status: 'Available', activityMinute: 0 },
    { driverId: 'd-2', status: 'Available', activityMinute: 2 },
    { driverId: 'd-3', status: 'Assigned', activityMinute: 5 },
    { driverId: 'd-7', status: 'Assigned', activityMinute: 8 },
  ]},
  { hour: 14, assignments: [
    { driverId: 'd-1', status: 'Withdrawn', activityMinute: 22, reason: 'other',
      note: 'Caught in protest road closure on N1, no detour possible',
      messageOverride: "Stuck in protest, can't reach next pickup at 14:22" },
    { driverId: 'd-3', status: 'Assigned', activityMinute: 5 },
    { driverId: 'd-8', status: 'Assigned', activityMinute: 0 },
  ]},
  { hour: 15, assignments: [
    { driverId: 'd-3', status: 'Assigned', activityMinute: 2 },
    { driverId: 'd-8', status: 'Available', activityMinute: 5 },
  ]},
  { hour: 16, assignments: [
    { driverId: 'd-3', status: 'Available', activityMinute: 0 },
    { driverId: 'd-7', status: 'Unavailable', activityMinute: 0 },
  ]},
  { hour: 17, assignments: [] },
  { hour: 18, assignments: [] },
];

const STORY_YESTERDAY: SeedSlot[] = [
  { hour: 7, assignments: [
    { driverId: 'd-3', status: 'Assigned', activityMinute: 5 },
    { driverId: 'd-1', status: 'Available', activityMinute: 12 },
  ]},
  { hour: 8, assignments: [
    { driverId: 'd-1', status: 'Assigned', activityMinute: 0 },
    { driverId: 'd-2', status: 'Assigned', activityMinute: 5 },
    { driverId: 'd-3', status: 'Assigned', activityMinute: 30 },
    { driverId: 'd-6', status: 'Available', activityMinute: 12 },
  ]},
  { hour: 9, assignments: [
    { driverId: 'd-4', status: 'Withdrawn', activityMinute: 2, reason: 'sick' },
    { driverId: 'd-2', status: 'Assigned', activityMinute: 10 },
    { driverId: 'd-5', status: 'Available', activityMinute: 5 },
  ]},
  { hour: 10, assignments: [
    { driverId: 'd-1', status: 'Assigned', activityMinute: 0 },
    { driverId: 'd-2', status: 'Assigned', activityMinute: 2 },
    { driverId: 'd-5', status: 'Assigned', activityMinute: 5 },
    { driverId: 'd-8', status: 'Available', activityMinute: 12 },
  ]},
  { hour: 13, assignments: [
    { driverId: 'd-1', status: 'Available', activityMinute: 0 },
    { driverId: 'd-3', status: 'Assigned', activityMinute: 5 },
  ]},
];

const STORY_TWO_DAYS_AGO: SeedSlot[] = [
  { hour: 8, assignments: [
    { driverId: 'd-1', status: 'Assigned', activityMinute: 0 },
    { driverId: 'd-4', status: 'Withdrawn', activityMinute: 18, reason: 'vehicle_issue' },
    { driverId: 'd-3', status: 'Assigned', activityMinute: 5 },
  ]},
  { hour: 10, assignments: [
    { driverId: 'd-2', status: 'Assigned', activityMinute: 0 },
    { driverId: 'd-3', status: 'Assigned', activityMinute: 5 },
    { driverId: 'd-6', status: 'Available', activityMinute: 12 },
  ]},
];

const QUIET_DAY: SeedSlot[] = [
  { hour: 8, assignments: [
    { driverId: 'd-1', status: 'Available', activityMinute: 5 },
    { driverId: 'd-3', status: 'Assigned', activityMinute: 10 },
  ]},
  { hour: 10, assignments: [
    { driverId: 'd-2', status: 'Available', activityMinute: 0 },
    { driverId: 'd-3', status: 'Assigned', activityMinute: 2 },
    { driverId: 'd-6', status: 'Available', activityMinute: 8 },
  ]},
  { hour: 13, assignments: [
    { driverId: 'd-1', status: 'Available', activityMinute: 0 },
    { driverId: 'd-3', status: 'Assigned', activityMinute: 4 },
  ]},
  { hour: 17, assignments: [] },
];

function storyFor(offset: number): SeedSlot[] {
  if (offset === 0) return STORY_TODAY;
  if (offset === -1) return STORY_YESTERDAY;
  if (offset === -2) return STORY_TWO_DAYS_AGO;
  return QUIET_DAY;
}

function messageFor(row: SeedRow, hour: number): string {
  if (row.messageOverride) return row.messageOverride;
  const seed = row.driverId.charCodeAt(2) + hour;
  if (row.status === 'Withdrawn') {
    return withdrawalMessage(row.reason, hour, row.activityMinute, seed);
  }
  if (row.status === 'Assigned') return pick(ASSIGN_PHRASES, seed);
  if (row.status === 'Available') return pick(AVAILABLE_PHRASES, seed);
  return pick(UNAVAILABLE_PHRASES, seed);
}

export function buildSeedSlots(): DeliverySlot[] {
  const offsets = [-3, -2, -1, 0, 1, 2, 3, 4];
  const result: DeliverySlot[] = [];

  for (const offset of offsets) {
    const day = dayOffset(offset);
    const seedSlots = storyFor(offset);
    for (const seedSlot of seedSlots) {
      const slotId = `slot-${day.toISOString().slice(0, 10)}-${seedSlot.hour}`;
      const assignments: SlotAssignment[] = seedSlot.assignments.map((row) => {
        const driver = DRIVERS.find((candidate) => candidate.id === row.driverId)!;
        const activity = {
          message: messageFor(row, seedSlot.hour),
          timestamp: isoAt(day, seedSlot.hour, row.activityMinute),
        };
        if (row.status === 'Withdrawn') {
          return {
            driver,
            status: 'Withdrawn' as const,
            withdrawalReason: row.reason,
            withdrawalNote: row.note,
            latestActivity: activity,
          };
        }
        return { driver, status: row.status, latestActivity: activity };
      });
      result.push({ id: slotId, startsAt: isoAt(day, seedSlot.hour), assignments });
    }
  }
  return result;
}
