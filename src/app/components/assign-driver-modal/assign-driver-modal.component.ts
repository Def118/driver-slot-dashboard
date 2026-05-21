import { Component, ChangeDetectionStrategy, computed, effect, input, output, signal } from '@angular/core';
import { DeliverySlot, Driver } from '../../models/delivery-slot.model';
import { ModalShellComponent } from '../modal-shell/modal-shell.component';

export interface AssignDriverEvent {
  slotId: string;
  driverId: string;
}

@Component({
  selector: 'app-assign-driver-modal',
  standalone: true,
  imports: [ModalShellComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './assign-driver-modal.component.html',
})
export class AssignDriverModalComponent {
  open = input.required<boolean>();
  slot = input.required<DeliverySlot | null>();
  drivers = input.required<Driver[]>();

  readonly closed = output<void>();
  readonly assigned = output<AssignDriverEvent>();

  readonly selectedDriverId = signal<string>('');

  readonly title = computed(() => {
    const slot = this.slot();
    if (!slot) return 'Assign driver';
    return `Assign driver: ${this.slotLabel(slot)}`;
  });

  readonly eligibleDrivers = computed<Driver[]>(() => {
    const slot = this.slot();
    if (!slot) return [];
    const taken = new Set(slot.assignments.map(assignment => assignment.driver.id));
    return this.drivers().filter(driver => !taken.has(driver.id));
  });

  readonly canSubmit = computed(() => !!this.selectedDriverId());

  constructor() {
    effect(() => {
      if (!this.open()) {
        this.selectedDriverId.set('');
      }
    });
  }

  onDriverChange(value: string): void {
    this.selectedDriverId.set(value);
  }

  submit(): void {
    const slot = this.slot();
    if (!slot || !this.canSubmit()) return;
    this.assigned.emit({ slotId: slot.id, driverId: this.selectedDriverId() });
  }

  private slotLabel(slot: DeliverySlot): string {
    const start = new Date(slot.startsAt);
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    return `${this.hhmm(start)}–${this.hhmm(end)}`;
  }

  private hhmm(date: Date): string {
    return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  }
}
