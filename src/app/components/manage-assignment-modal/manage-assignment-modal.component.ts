import { Component, ChangeDetectionStrategy, computed, effect, input, output, signal } from '@angular/core';
import { DeliverySlot, Driver, SlotAssignment } from '../../models/delivery-slot.model';
import {
  ALL_WITHDRAWAL_REASONS,
  WithdrawalReason,
  WITHDRAWAL_REASON_LABEL,
} from '../../models/withdrawal-reason.model';
import { ModalShellComponent } from '../modal-shell/modal-shell.component';

export type ManageAssignmentAction =
  | { kind: 'withdraw'; reason: WithdrawalReason; note?: string }
  | { kind: 'cancel-withdrawal' }
  | { kind: 'mark-unavailable' }
  | { kind: 'mark-available' }
  | { kind: 'replace'; toDriverId: string }
  | { kind: 'add'; toDriverId: string };

type Mode =
  | 'withdraw'
  | 'cancel'
  | 'mark-unavailable'
  | 'mark-available'
  | 'replace'
  | 'add'
  | null;

@Component({
  selector: 'app-manage-assignment-modal',
  standalone: true,
  imports: [ModalShellComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './manage-assignment-modal.component.html',
})
export class ManageAssignmentModalComponent {
  open = input.required<boolean>();
  slot = input.required<DeliverySlot | null>();
  assignment = input.required<SlotAssignment | null>();
  drivers = input.required<Driver[]>();

  readonly closed = output<void>();
  readonly applied = output<ManageAssignmentAction>();

  readonly mode = signal<Mode>(null);
  readonly reason = signal<WithdrawalReason>('sick');
  readonly note = signal<string>('');
  readonly toDriverId = signal<string>('');

  readonly reasons = ALL_WITHDRAWAL_REASONS;
  labelFor(reason: WithdrawalReason): string {
    return WITHDRAWAL_REASON_LABEL[reason];
  }

  readonly title = computed(() => {
    const assignment = this.assignment();
    return assignment ? `Manage ${assignment.driver.name}` : 'Manage assignment';
  });

  readonly canWithdraw = computed(() => {
    const assignment = this.assignment();
    return !!assignment && assignment.status !== 'Withdrawn' && assignment.status !== 'Unavailable';
  });

  readonly canCancelWithdrawal = computed(() => this.assignment()?.status === 'Withdrawn');

  readonly canMarkUnavailable = computed(() => {
    const status = this.assignment()?.status;
    return status === 'Available' || status === 'Assigned';
  });

  readonly canMarkAvailable = computed(() => this.assignment()?.status === 'Unavailable');

  readonly eligibleDrivers = computed<Driver[]>(() => {
    const slot = this.slot();
    if (!slot) return [];
    const taken = new Set(slot.assignments.map(assignment => assignment.driver.id));
    return this.drivers().filter(driver => !taken.has(driver.id));
  });

  readonly canSubmit = computed(() => {
    switch (this.mode()) {
      case 'withdraw': return !!this.reason() && (this.reason() !== 'other' || this.note().trim().length > 0);
      case 'cancel':
      case 'mark-unavailable':
      case 'mark-available': return true;
      case 'replace':
      case 'add': return !!this.toDriverId();
      default: return false;
    }
  });

  constructor() {
    effect(() => {
      if (!this.open()) {
        this.mode.set(null);
        this.reason.set('sick');
        this.note.set('');
        this.toDriverId.set('');
      }
    });
  }

  selectMode(nextMode: Exclude<Mode, null>): void {
    this.mode.set(nextMode);
    this.toDriverId.set('');
    this.reason.set('sick');
    this.note.set('');
  }

  back(): void {
    this.mode.set(null);
  }

  onReasonChange(value: string): void {
    this.reason.set(value as WithdrawalReason);
  }

  onNoteChange(value: string): void {
    this.note.set(value);
  }

  onDriverChange(value: string): void {
    this.toDriverId.set(value);
  }

  submit(): void {
    if (!this.canSubmit()) return;
    switch (this.mode()) {
      case 'withdraw': {
        const action: ManageAssignmentAction = { kind: 'withdraw', reason: this.reason() };
        if (this.reason() === 'other') action.note = this.note().trim();
        this.applied.emit(action);
        return;
      }
      case 'cancel':
        this.applied.emit({ kind: 'cancel-withdrawal' });
        return;
      case 'mark-unavailable':
        this.applied.emit({ kind: 'mark-unavailable' });
        return;
      case 'mark-available':
        this.applied.emit({ kind: 'mark-available' });
        return;
      case 'replace':
        this.applied.emit({ kind: 'replace', toDriverId: this.toDriverId() });
        return;
      case 'add':
        this.applied.emit({ kind: 'add', toDriverId: this.toDriverId() });
        return;
    }
  }
}
