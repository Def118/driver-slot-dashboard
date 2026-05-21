import { DeliverySlot } from './delivery-slot.model';

export function isProblematic(slot: DeliverySlot): boolean {
  const hasNegative = slot.assignments.some(
    a => a.status === 'Withdrawn' || a.status === 'Unavailable',
  );
  const hasPositive = slot.assignments.some(
    a => a.status === 'Available' || a.status === 'Assigned',
  );
  return hasNegative || !hasPositive;
}

export function coverageOf(slot: DeliverySlot): { positive: number; total: number } {
  const total = slot.assignments.length;
  const positive = slot.assignments.filter(
    a => a.status === 'Available' || a.status === 'Assigned',
  ).length;
  return { positive, total };
}
