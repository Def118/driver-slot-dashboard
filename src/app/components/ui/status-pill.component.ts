import { Component, input, computed } from '@angular/core';
import { DriverStatus } from '../../models/driver-status.model';

@Component({
  selector: 'app-status-pill',
  standalone: true,
  template: `<span [class]="classes()">{{ status() }}</span>`,
})
export class StatusPillComponent {
  status = input.required<DriverStatus>();

  classes = computed(() => {
    const base = 'px-2 py-0.5 rounded-full text-xs font-medium';
    switch (this.status()) {
      case 'Available': return `${base} bg-[color-mix(in_srgb,var(--color-good)_20%,transparent)] text-green-300`;
      case 'Assigned': return `${base} bg-[color-mix(in_srgb,var(--color-info)_20%,transparent)] text-blue-300`;
      case 'Withdrawn': return `${base} bg-[color-mix(in_srgb,var(--color-bad)_20%,transparent)] text-red-300`;
      case 'Unavailable': return `${base} bg-[color-mix(in_srgb,var(--color-neutral)_20%,transparent)] text-gray-300`;
    }
  });
}
