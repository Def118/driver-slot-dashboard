import { Injectable, signal, computed, Signal, InjectionToken, Optional, Inject } from '@angular/core';
import { DeliverySlot, SlotAssignment, SlotView } from '../models/delivery-slot.model';
import { isProblematic } from '../models/slot.helpers';
import { Filters, EMPTY_FILTERS } from '../models/filters.model';
import { WithdrawalReason } from '../models/withdrawal-reason.model';
import { buildSeedSlots, ALL_DRIVERS } from '../data/mock-slots';

export type SeedFactory = () => DeliverySlot[];
export const SEED_FACTORY = new InjectionToken<SeedFactory>('SEED_FACTORY');

@Injectable({ providedIn: 'root' })
export class SlotService {
  private readonly _slots = signal<DeliverySlot[]>([]);
  private readonly _selectedDay = signal<Date>(new Date());
  private readonly _filters = signal<Filters>(EMPTY_FILTERS);
  private readonly _isLoading = signal<boolean>(false);
  private readonly _error = signal<string | null>(null);
  private failureRate = 0;
  private readonly seed: SeedFactory;

  constructor(@Optional() @Inject(SEED_FACTORY) seed?: SeedFactory) {
    this.seed = seed ?? buildSeedSlots;
  }

  readonly slots: Signal<DeliverySlot[]> = this._slots.asReadonly();
  readonly selectedDay: Signal<Date> = this._selectedDay.asReadonly();
  readonly filters: Signal<Filters> = this._filters.asReadonly();
  readonly isLoading: Signal<boolean> = this._isLoading.asReadonly();
  readonly error: Signal<string | null> = this._error.asReadonly();

  readonly visibleSlots = computed<SlotView[]>(() => {
    const day = this._selectedDay();
    const filters = this._filters();
    const rowFilterActive = this.hasRowFilter(filters);
    return this._slots()
      .filter(slot => sameDay(new Date(slot.startsAt), day))
      .filter(slot => this.slotPassesGate(slot, filters))
      .map(slot => ({ ...slot, visibleAssignments: this.filterAssignments(slot.assignments, filters) }))
      // Keep slots that have at least one matching row, or that were seeded
      // with no assignments at all (and no row filter is active) so ops can fill them.
      .filter(view => view.visibleAssignments.length > 0
        || (view.assignments.length === 0 && !rowFilterActive))
      .sort((left, right) => left.startsAt.localeCompare(right.startsAt));
  });

  setSelectedDay(day: Date): void {
    this._selectedDay.set(day);
  }

  setFilters(updater: (current: Filters) => Filters): void {
    this._filters.update(updater);
  }

  async loadSlots(day: Date): Promise<void> {
    this._isLoading.set(true);
    this._error.set(null);
    this._selectedDay.set(day);
    try {
      await delay(300 + Math.random() * 300);
      if (Math.random() < this.failureRate) {
        throw new Error('Mock fetch failure');
      }
      if (this._slots().length === 0) {
        this._slots.set(this.seed());
      }
    } catch (err) {
      this._error.set((err as Error).message);
    } finally {
      this._isLoading.set(false);
    }
  }

  setFailureRate(rate: number): void {
    this.failureRate = Math.min(1, Math.max(0, rate));
  }

  async simulateFailedLoad(): Promise<void> {
    const previousRate = this.failureRate;
    this.failureRate = 1;
    try {
      await this.loadSlots(this._selectedDay());
    } finally {
      this.failureRate = previousRate;
    }
  }

  withdraw(slotId: string, driverId: string, reason: WithdrawalReason, note?: string): void {
    this.mutateAssignment(slotId, driverId, (assignment) => ({
      driver: assignment.driver,
      status: 'Withdrawn',
      withdrawalReason: reason,
      withdrawalNote: note,
      latestActivity: {
        message: `Driver withdrew from slot due to ${reasonText(reason)} at ${nowHHMM()}`,
        timestamp: new Date().toISOString(),
      },
    }));
  }

  selfAssign(slotId: string, driverId: string): void {
    this.mutateAssignment(slotId, driverId, (assignment) => ({
      driver: assignment.driver,
      status: 'Available',
      latestActivity: {
        message: 'Self-assigned to slot',
        timestamp: new Date().toISOString(),
      },
    }));
  }

  cancelWithdrawal(slotId: string, driverId: string): void {
    this.selfAssign(slotId, driverId);
  }

  markUnavailable(slotId: string, driverId: string): void {
    this.mutateAssignment(slotId, driverId, (assignment) => ({
      driver: assignment.driver,
      status: 'Unavailable',
      latestActivity: {
        message: `Marked unavailable by ops at ${nowHHMM()}`,
        timestamp: new Date().toISOString(),
      },
    }));
  }

  markAvailable(slotId: string, driverId: string): void {
    this.mutateAssignment(slotId, driverId, (assignment) => ({
      driver: assignment.driver,
      status: 'Available',
      latestActivity: {
        message: `Marked available by ops at ${nowHHMM()}`,
        timestamp: new Date().toISOString(),
      },
    }));
  }

  assignDriver(slotId: string, driverId: string): void {
    const driver = ALL_DRIVERS.find(candidate => candidate.id === driverId);
    if (!driver) return;

    this._slots.update(all => all.map(slot => {
      if (slot.id !== slotId) return slot;
      if (slot.assignments.some(assignment => assignment.driver.id === driverId)) return slot;

      const newAssignment: SlotAssignment = {
        driver,
        status: 'Available',
        latestActivity: {
          message: `Added to slot by ops at ${nowHHMM()}`,
          timestamp: new Date().toISOString(),
        },
      };
      return { ...slot, assignments: [...slot.assignments, newAssignment] };
    }));
  }

  swapDriver(slotId: string, fromDriverId: string, toDriverId: string): void {
    const toDriver = ALL_DRIVERS.find(candidate => candidate.id === toDriverId);
    if (!toDriver) return;

    this._slots.update(all => all.map(slot => {
      if (slot.id !== slotId) return slot;
      const hasFrom = slot.assignments.some(assignment => assignment.driver.id === fromDriverId);
      const hasTo = slot.assignments.some(assignment => assignment.driver.id === toDriverId);
      if (!hasFrom || hasTo) return slot;

      const replacement: SlotAssignment = {
        driver: toDriver,
        status: 'Available',
        latestActivity: {
          message: `Reassigned to slot at ${nowHHMM()}`,
          timestamp: new Date().toISOString(),
        },
      };
      return {
        ...slot,
        assignments: slot.assignments.map(assignment =>
          assignment.driver.id === fromDriverId ? replacement : assignment,
        ),
      };
    }));
  }

  private mutateAssignment(
    slotId: string,
    driverId: string,
    transform: (assignment: SlotAssignment) => SlotAssignment,
  ): void {
    this._slots.update((all) => all.map((slot) => {
      if (slot.id !== slotId) {
        return slot;
      }
      return {
        ...slot,
        assignments: slot.assignments.map((assignment) =>
          assignment.driver.id === driverId ? transform(assignment) : assignment,
        ),
      };
    }));
  }

  private slotPassesGate(slot: DeliverySlot, filters: Filters): boolean {
    if (filters.problematicOnly && !isProblematic(slot)) return false;
    if (!filters.timeRange) return true;
    const hour = new Date(slot.startsAt).getHours();
    return hour >= filters.timeRange.fromHour && hour <= filters.timeRange.toHour;
  }

  private hasRowFilter(filters: Filters): boolean {
    return filters.statuses.size > 0 || !!filters.nameQuery || !!filters.reason;
  }

  private filterAssignments(assignments: SlotAssignment[], filters: Filters): SlotAssignment[] {
    return assignments.filter(assignment => {
      if (filters.statuses.size > 0 && !filters.statuses.has(assignment.status)) return false;
      if (filters.nameQuery
          && !assignment.driver.name.toLowerCase().includes(filters.nameQuery.toLowerCase())) {
        return false;
      }
      if (filters.reason) {
        if (assignment.status !== 'Withdrawn') return false;
        if (assignment.withdrawalReason !== filters.reason) return false;
      }
      return true;
    });
  }
}

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function sameDay(left: Date, right: Date): boolean {
  return left.getFullYear() === right.getFullYear()
    && left.getMonth() === right.getMonth()
    && left.getDate() === right.getDate();
}

function reasonText(reason: WithdrawalReason): string {
  switch (reason) {
    case 'vehicle_issue': return 'vehicle issue';
    case 'personal_emergency': return 'personal emergency';
    default: return reason;
  }
}

function nowHHMM(): string {
  const now = new Date();
  return `${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

function pad(value: number): string {
  return value.toString().padStart(2, '0');
}
