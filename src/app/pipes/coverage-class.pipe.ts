import { Pipe, PipeTransform } from '@angular/core';
import { DeliverySlot } from '../models/delivery-slot.model';
import { isProblematic, coverageOf } from '../models/slot.helpers';

@Pipe({ name: 'coverageClass', standalone: true })
export class CoverageClassPipe implements PipeTransform {
  transform(slot: DeliverySlot): string {
    if (isProblematic(slot)) return 'border-l-4 border-l-[var(--color-bad)]';
    const { positive, total } = coverageOf(slot);
    if (positive < total) return 'border-l-4 border-l-[var(--color-info)]';
    return 'border-l-4 border-l-[var(--color-good)]';
  }
}
