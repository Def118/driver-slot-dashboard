import { Component, input, output, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { DeliverySlot, SlotAssignment, SlotView } from '../../models/delivery-slot.model';
import { isProblematic, coverageOf } from '../../models/slot.helpers';
import { DriverRowComponent } from '../driver-row/driver-row.component';
import { CoverageClassPipe } from '../../pipes/coverage-class.pipe';

@Component({
  selector: 'app-slot-card',
  standalone: true,
  imports: [DriverRowComponent, CoverageClassPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './slot-card.component.html',
})
export class SlotCardComponent {
  slot = input.required<SlotView>();
  problematic = computed(() => isProblematic(this.slot()));

  readonly addDriverClicked = output<DeliverySlot>();
  readonly manageAssignmentClicked = output<{ slot: DeliverySlot; assignment: SlotAssignment }>();

  private readonly _userChoice = signal<boolean | null>(null);
  expanded = computed(() => this._userChoice() ?? this.problematic());

  toggle(): void {
    this._userChoice.update(current => !(current ?? this.problematic()));
  }

  onAddDriver(event: Event): void {
    event.stopPropagation();
    this.addDriverClicked.emit(this.slot());
  }

  onManageAssignment(assignment: SlotAssignment): void {
    this.manageAssignmentClicked.emit({ slot: this.slot(), assignment });
  }

  timeLabel(): string {
    const start = new Date(this.slot().startsAt);
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    return `${this.formatHHMM(start)} – ${this.formatHHMM(end)}`;
  }

  coverageLabel(): string {
    const { positive, total } = coverageOf(this.slot());
    if (total === 0) return 'Unassigned';
    return `${positive}/${total} covered`;
  }

  private formatHHMM(date: Date): string {
    return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  }
}
