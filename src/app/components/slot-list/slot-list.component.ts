import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';
import { DeliverySlot, SlotAssignment, SlotView } from '../../models/delivery-slot.model';
import { SlotCardComponent } from '../slot-card/slot-card.component';

@Component({
  selector: 'app-slot-list',
  standalone: true,
  imports: [SlotCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './slot-list.component.html',
})
export class SlotListComponent {
  slots = input.required<SlotView[]>();
  readonly addDriverClicked = output<DeliverySlot>();
  readonly manageAssignmentClicked = output<{ slot: DeliverySlot; assignment: SlotAssignment }>();
}
