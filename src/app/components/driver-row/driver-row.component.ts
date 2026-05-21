import { Component, input, output, computed, ChangeDetectionStrategy } from '@angular/core';
import { SlotAssignment } from '../../models/delivery-slot.model';
import { StatusPillComponent } from '../ui/status-pill.component';
import { ReasonBadgeComponent } from '../ui/reason-badge.component';

@Component({
  selector: 'app-driver-row',
  standalone: true,
  imports: [StatusPillComponent, ReasonBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './driver-row.component.html',
})
export class DriverRowComponent {
  assignment = input.required<SlotAssignment>();
  readonly manageClicked = output<SlotAssignment>();
  readonly withdrawalReason = computed(() => {
    const assignment = this.assignment();
    return assignment.status === 'Withdrawn' ? assignment.withdrawalReason : null;
  });
  shortTime(): string {
    const date = new Date(this.assignment().latestActivity.timestamp);
    return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  }
  onClick(): void {
    this.manageClicked.emit(this.assignment());
  }
}
