# Driver Delivery Slot Dashboard

Take-home build. Angular 20 + Tailwind v4 + Jest

## Quickstart

```bash
npm install
npm start           # http://localhost:4200
npm test            # Jest, 10 tests
```

Stack: Angular 20 standalone components and signals (no NgModules, no RxJS for state), Tailwind CSS v4, Jest with @testing-library/angular.

## What's here

- Dashboard at `/` lists delivery slots for the selected day.
- Calendar strip swaps between 8 days centred on today (3 back, 4 forward). Red dot on a day means at least one problem slot.
- KPI tiles: total slots, coverage %, problem count.
- Filter bar: status (multi-select), driver name search, hour range, withdrawal reason, problematic-only, Clear.
- Slot cards group drivers in a 1-hour band. Problem slots auto-expand; healthy slots stay collapsed (click the header to expand). The coverage badge and problem flag always reflect the real slot, even when filters are on.
- Click a driver row to manage them: withdraw with a reason, cancel a withdrawal, mark unavailable, mark available, replace, or add another driver.
- `+ Add driver` at the bottom of an expanded slot fills empty seats. Already-assigned drivers are hidden from the picker.
- Loading skeleton, empty state, error state with retry. A "Simulate error" button in the header forces the next fetch to fail so the error banner is demoable; the failure rate resets immediately, so Retry recovers cleanly.

## Layout

```
src/app/
  pages/dashboard/                  page, wires SlotService to the UI
  components/                       presentational, OnPush, input/output only
    slot-list, slot-card, driver-row
    filter-bar, calendar-strip, kpi-row
    states/                         loading, empty, error
    assign-driver-modal, manage-assignment-modal, modal-shell
    ui/                             status pill, reason badge
  services/slot.service.ts          signal store + simulated async load + mutations
  models/                           DeliverySlot, SlotAssignment, SlotView, Filters, etc.
  data/mock-slots.ts                buildSeedSlots() for 8 days
  pipes/coverage-class.pipe.ts      left-border colour per slot health
```

## Design decisions

**State.** `SlotService` is the single source of truth. It exposes `slots`, `visibleSlots`, `isLoading`, `error`, `filters`, and `selectedDay` as signals. `visibleSlots` is a computed signal derived from `slots + selectedDay + filters`. Only `DashboardPage` injects the service; every other component takes inputs and emits outputs, which keeps them easy to mock in tests.

**Types.** `SlotAssignment` is a discriminated union, so `withdrawalReason` and `withdrawalNote` are only reachable when status is `'Withdrawn'`. The compiler refuses access without narrowing first. `Filters` uses `Set<DriverStatus>` for multi-select, a nullable `timeRange`, and an optional `reason`; `EMPTY_FILTERS` is the canonical no-filter constant.

**Slot has many drivers.** The brief's "row" is one driver inside a 1-hour slot. A real slot can have multiple drivers, so the model is `slot.assignments[]`. The UI groups by slot and reveals drivers when the card is expanded.

**Two filter layers.** Slot-level gates (`problematicOnly`, hour range) drop slots entirely; row-level filters (status, name, reason) narrow which drivers render inside a slot. To support that, `visibleSlots` returns `SlotView`, which is `DeliverySlot` plus a `visibleAssignments` subset. The original `assignments` array stays intact, so the coverage badge and problem flag keep reflecting the real slot. Filter by Withdrawn on a 1-withdrawn-of-4 slot and you see one row with the badge still reading "3/4 covered".

**Unassigned slots.** Slots seeded with zero assignments stay in the list when no row-filter is active, with an "Unassigned" badge and a placeholder. The same `+ Add driver` modal fills them; there's no separate empty-slot workflow.

**Default expansion.** Healthy slots collapse to time and coverage badge; slots with a withdrawal, an unavailability, or zero positive coverage auto-expand. A user click overrides that and the choice sticks across status changes (see `_userChoice` in `slot-card.component.ts`), so a card you've opened doesn't suddenly collapse if the slot becomes healthy.

**Async load.** `loadSlots(day)` flips `isLoading`, waits 300–600 ms, optionally throws based on `failureRate`, and seeds on first success. `simulateFailedLoad()` raises the rate to 1, awaits one load, then restores the previous rate, so the UI-driven error demo doesn't leave the service stuck in failure mode.

## Tests

10 tests, 5 per suite.

`slot.service.spec.ts`:
1. `loadSlots` resolves with seeded data and `isLoading` flips back to false.
2. `loadSlots` records the error when `failureRate=1`.
3. Status filter narrows `visibleAssignments` to matching rows.
4. Withdrawal-reason filter narrows `visibleAssignments`.
5. `withdraw` produces the brief's example activity message format.

`dashboard.page.spec.ts`:
1. Loading skeleton appears when `isLoading`.
2. Error banner renders; Retry calls `loadSlots`.
3. Empty state appears when no slots match.
4. One slot-card per visible slot.
5. Manage flow: click a driver row, pick withdraw + reason, the service receives `withdraw(slotId, driverId, reason)`.

Service tests use `new SlotService()` directly. Component tests use `@testing-library/angular` with a mocked service so the real service isn't exercised twice.

## Assumptions

- The brief's "row/card" is a driver line inside a slot, not the slot itself.
- Slots would be predefined by a backend service with driver associations.
- `Assigned` is dispatched, `Available` is opted in, `Unavailable` is off-shift (set by ops or seeded by rostering), `Withdrawn` is opted out with a reason.
- Ops can move drivers between Available and Unavailable, and from Available or Assigned to Withdrawn and back.
- A slot is problematic if it has ≥1 withdrawn, ≥1 unavailable, or zero positive coverage.
- 8 days of mock data centred on today is enough to demo trends.
- A few slots are seeded with no assignments (today's 17:00 and 18:00, plus one on the quiet-day template) to show the unassigned state.

