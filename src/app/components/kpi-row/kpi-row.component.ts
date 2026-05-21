import { Component, input, computed, ChangeDetectionStrategy } from '@angular/core';
import { DeliverySlot } from '../../models/delivery-slot.model';
import { isProblematic, coverageOf } from '../../models/slot.helpers';

@Component({
  selector: 'app-kpi-row',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './kpi-row.component.html',
})
export class KpiRowComponent {
  slots = input.required<DeliverySlot[]>();
  problems = computed(() => this.slots().filter(isProblematic).length);
  coverage = computed(() => {
    let positive = 0, total = 0;
    for (const slot of this.slots()) {
      const counts = coverageOf(slot);
      positive += counts.positive;
      total += counts.total;
    }
    return total === 0 ? 0 : Math.round((positive / total) * 100);
  });
}
