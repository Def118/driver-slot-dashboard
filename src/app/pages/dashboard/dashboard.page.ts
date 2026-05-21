import { Component, inject, signal, computed, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { SlotService } from '../../services/slot.service';
import { CalendarStripComponent } from '../../components/calendar-strip/calendar-strip.component';
import { KpiRowComponent } from '../../components/kpi-row/kpi-row.component';
import { FilterBarComponent } from '../../components/filter-bar/filter-bar.component';
import { SlotListComponent } from '../../components/slot-list/slot-list.component';
import { LoadingComponent } from '../../components/states/loading.component';
import { EmptyComponent } from '../../components/states/empty.component';
import { ErrorComponent } from '../../components/states/error.component';
import {
  AssignDriverModalComponent,
  AssignDriverEvent,
} from '../../components/assign-driver-modal/assign-driver-modal.component';
import {
  ManageAssignmentModalComponent,
  ManageAssignmentAction,
} from '../../components/manage-assignment-modal/manage-assignment-modal.component';
import { Filters } from '../../models/filters.model';
import { DeliverySlot, SlotAssignment } from '../../models/delivery-slot.model';
import { ALL_DRIVERS } from '../../data/mock-slots';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [
    CalendarStripComponent, KpiRowComponent, FilterBarComponent,
    SlotListComponent, LoadingComponent, EmptyComponent, ErrorComponent,
    AssignDriverModalComponent, ManageAssignmentModalComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard.page.html',
})
export class DashboardPage implements OnInit {
  private readonly service = inject(SlotService);

  readonly slots = this.service.visibleSlots;
  readonly allSlots = this.service.slots;
  readonly selectedDay = this.service.selectedDay;
  readonly filters = this.service.filters;
  readonly isLoading = this.service.isLoading;
  readonly error = this.service.error;
  readonly drivers = ALL_DRIVERS;

  readonly assignSlot = signal<DeliverySlot | null>(null);
  readonly manageContext = signal<{ slot: DeliverySlot; assignment: SlotAssignment } | null>(null);

  readonly assignSlotForModal = computed(() => this.assignSlot());
  readonly manageSlotForModal = computed(() => this.manageContext()?.slot ?? null);
  readonly manageAssignmentForModal = computed(() => this.manageContext()?.assignment ?? null);

  ngOnInit(): void {
    this.service.loadSlots(this.service.selectedDay());
  }

  onSelectDay(date: Date): void {
    this.service.loadSlots(date);
  }

  onFiltersChanged(filters: Filters): void {
    this.service.setFilters(() => filters);
  }

  reload(): void {
    this.service.loadSlots(this.service.selectedDay());
  }

  simulateError(): void {
    this.service.simulateFailedLoad();
  }

  readonly emptyMessage = computed(() => {
    const filters = this.filters();
    const hasActiveFilter = filters.statuses.size > 0
      || filters.nameQuery
      || filters.reason
      || filters.problematicOnly
      || filters.timeRange;
    return hasActiveFilter ? 'No slots match the current filters.' : 'No slots scheduled for this day.';
  });

  openAssign(slot: DeliverySlot): void {
    this.assignSlot.set(slot);
  }

  closeAssign(): void {
    this.assignSlot.set(null);
  }

  confirmAssign(event: AssignDriverEvent): void {
    this.service.assignDriver(event.slotId, event.driverId);
    this.closeAssign();
  }

  openManage(ctx: { slot: DeliverySlot; assignment: SlotAssignment }): void {
    this.manageContext.set(ctx);
  }

  closeManage(): void {
    this.manageContext.set(null);
  }

  applyManage(action: ManageAssignmentAction): void {
    const ctx = this.manageContext();
    if (!ctx) return;
    const slotId = ctx.slot.id;
    const driverId = ctx.assignment.driver.id;
    switch (action.kind) {
      case 'withdraw':
        this.service.withdraw(slotId, driverId, action.reason, action.note);
        break;
      case 'cancel-withdrawal':
        this.service.cancelWithdrawal(slotId, driverId);
        break;
      case 'mark-unavailable':
        this.service.markUnavailable(slotId, driverId);
        break;
      case 'mark-available':
        this.service.markAvailable(slotId, driverId);
        break;
      case 'replace':
        this.service.swapDriver(slotId, driverId, action.toDriverId);
        break;
      case 'add':
        this.service.assignDriver(slotId, action.toDriverId);
        break;
    }
    this.closeManage();
  }
}
