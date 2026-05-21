import { Component, input, output, computed, ChangeDetectionStrategy } from '@angular/core';
import { DeliverySlot } from '../../models/delivery-slot.model';
import { isProblematic } from '../../models/slot.helpers';

interface DayCell {
  date: Date;
  iso: string;
  isToday: boolean;
  isSelected: boolean;
  problemCount: number;
}

@Component({
  selector: 'app-calendar-strip',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './calendar-strip.component.html',
})
export class CalendarStripComponent {
  allSlots = input.required<DeliverySlot[]>();
  selectedDay = input.required<Date>();
  readonly select = output<Date>();

  cells = computed<DayCell[]>(() => {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const selected = this.selectedDay();
    const start = new Date(today);
    start.setDate(today.getDate() - 3);
    const cells: DayCell[] = [];
    for (let dayIndex = 0; dayIndex < 8; dayIndex++) {
      const date = new Date(start);
      date.setDate(start.getDate() + dayIndex);
      const iso = date.toISOString().slice(0, 10);
      const problemCount = this.allSlots()
        .filter(slot => slot.startsAt.slice(0, 10) === iso && isProblematic(slot))
        .length;
      cells.push({
        date,
        iso,
        isToday: date.getTime() === today.getTime(),
        isSelected: date.toDateString() === selected.toDateString(),
        problemCount,
      });
    }
    return cells;
  });

  short(date: Date): string {
    return date.toLocaleDateString(undefined, { weekday: 'short' }).toUpperCase();
  }
}
