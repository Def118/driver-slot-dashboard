import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';
import { Filters, EMPTY_FILTERS } from '../../models/filters.model';
import { ALL_DRIVER_STATUSES, DriverStatus } from '../../models/driver-status.model';
import { ALL_WITHDRAWAL_REASONS, WithdrawalReason, WITHDRAWAL_REASON_LABEL } from '../../models/withdrawal-reason.model';

@Component({
  selector: 'app-filter-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './filter-bar.component.html',
})
export class FilterBarComponent {
  filters = input.required<Filters>();
  readonly changed = output<Filters>();

  readonly allStatuses = ALL_DRIVER_STATUSES;
  readonly allReasons = ALL_WITHDRAWAL_REASONS;
  labelFor(reason: WithdrawalReason): string { return WITHDRAWAL_REASON_LABEL[reason]; }

  toggleStatus(status: DriverStatus): void {
    const next = new Set(this.filters().statuses);
    next.has(status) ? next.delete(status) : next.add(status);
    this.changed.emit({ ...this.filters(), statuses: next });
  }

  setName(name: string): void {
    this.changed.emit({ ...this.filters(), nameQuery: name });
  }

  setReason(value: string): void {
    const reason = value === '' ? null : (value as WithdrawalReason);
    this.changed.emit({ ...this.filters(), reason });
  }

  setFromHour(raw: string): void {
    const hour = raw === '' ? null : Number(raw);
    const range = this.filters().timeRange ?? { fromHour: 0, toHour: 23 };
    this.changed.emit({
      ...this.filters(),
      timeRange: hour === null ? null : { ...range, fromHour: hour },
    });
  }

  setToHour(raw: string): void {
    const hour = raw === '' ? null : Number(raw);
    const range = this.filters().timeRange ?? { fromHour: 0, toHour: 23 };
    this.changed.emit({
      ...this.filters(),
      timeRange: hour === null ? null : { ...range, toHour: hour },
    });
  }

  toggleProblematic(): void {
    this.changed.emit({ ...this.filters(), problematicOnly: !this.filters().problematicOnly });
  }

  clear(): void {
    this.changed.emit(EMPTY_FILTERS);
  }
}
