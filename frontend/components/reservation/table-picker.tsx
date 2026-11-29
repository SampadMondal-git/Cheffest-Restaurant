import { useEffect, useState } from "react";
import { UsersRound } from "lucide-react";
import { getReservationAvailability } from "../../api/manageReservation";

interface TableAvailability {
  tableNumber: number;
  available: boolean;
  bookedUntil: string | null;
}

const TABLE_CAPACITIES: Record<number, number> = {
  3: 4,
  4: 6,
  7: 4,
  8: 6,
  11: 4,
  12: 6,
};

interface TablePickerProps {
  date: string;
  time: string;
  person: string;
  value: number[];
  onChange: (tableNumbers: number[]) => void;
}

function TablePicker({ date, time, person, value, onChange }: TablePickerProps) {
  const [availability, setAvailability] = useState<{
    date: string;
    time: string;
    tables: TableAvailability[];
    error: string | null;
  } | null>(null);
  const currentAvailability =
    availability?.date === date && availability.time === time ? availability : null;
  const tables = currentAvailability?.tables ?? [];
  const isLoading = Boolean(date && time && !currentAvailability);
  const error = currentAvailability?.error ?? null;
  const guestCount = Number(person);
  const requiredCapacities = guestCount <= 2
    ? [2]
    : guestCount <= 4
      ? [4]
      : guestCount <= 6
        ? [6]
        : guestCount <= 8
          ? [6, 2]
          : guestCount <= 10
            ? [6, 4]
            : guestCount <= 12
              ? [6, 6]
              : [];
  const requiredTableCount = guestCount > 6 ? 2 : 1;
  const displayedTables = requiredCapacities.length
    ? tables.filter((table) => requiredCapacities.includes(TABLE_CAPACITIES[table.tableNumber] ?? 2))
    : [];
  const selectedCapacity = value.reduce(
    (total, tableNumber) => total + (TABLE_CAPACITIES[tableNumber] ?? 2),
    0,
  );
  const isCapacitySelectionValid = (capacities: number[]) => {
    const remainingCapacities = [...requiredCapacities];
    return capacities.every((capacity) => {
      const requiredIndex = remainingCapacities.indexOf(capacity);
      if (requiredIndex === -1) return false;
      remainingCapacities.splice(requiredIndex, 1);
      return true;
    });
  };
  const availableTables = displayedTables.filter((table) => table.available);
  const hasSuitablePair = availableTables.some((table, index) =>
    availableTables.slice(index + 1).some((otherTable) =>
      isCapacitySelectionValid([
        TABLE_CAPACITIES[table.tableNumber] ?? 2,
        TABLE_CAPACITIES[otherTable.tableNumber] ?? 2,
      ]) && requiredCapacities.length === 2,
    ),
  );

  const toggleTable = (tableNumber: number) => {
    if (value.includes(tableNumber)) {
      onChange(value.filter((selectedNumber) => selectedNumber !== tableNumber));
      return;
    }

    if (requiredTableCount === 1) {
      onChange([tableNumber]);
      return;
    }

    const tableCapacity = TABLE_CAPACITIES[tableNumber] ?? 2;
    const selectedCapacities = value.map((selectedNumber) => TABLE_CAPACITIES[selectedNumber] ?? 2);
    if (value.length < 2 && isCapacitySelectionValid([...selectedCapacities, tableCapacity])) {
      onChange([...value, tableNumber]);
    }
  };

  useEffect(() => {
    onChange([]);
  }, [person, onChange]);

  useEffect(() => {
    onChange([]);

    if (!date || !time) {
      return;
    }

    let isCurrentRequest = true;
    getReservationAvailability(date, time)
      .then((response) => {
        if (isCurrentRequest) {
          setAvailability({ date, time, tables: response.data, error: null });
        }
      })
      .catch(() => {
        if (isCurrentRequest) {
          setAvailability({
            date,
            time,
            tables: [],
            error: "Table availability could not be loaded. Please try again.",
          });
        }
      });

    return () => {
      isCurrentRequest = false;
    };
  }, [date, time, onChange]);

  return (
    <section className="col-span-full rounded-lg border border-gray-200 bg-white p-4 text-left shadow-sm sm:p-5" aria-labelledby="table-selection-title">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
        <div>
          <h2 id="table-selection-title" className="text-base font-bold text-gray-900">Choose your table</h2>
          <p className="mt-1 text-sm text-gray-500">
            {guestCount > 6
              ? `Select 2 tables · ${value.length}/2 selected (${selectedCapacity} seats)`
              : "One-hour reservation"}
          </p>
        </div>
        {person && guestCount >= 1 && date && time && !isLoading && !error && displayedTables.length > 0 && (
          <p className="text-sm font-semibold tabular-nums text-gray-700" aria-live="polite">
            <span className="text-emerald-700">{displayedTables.filter((table) => table.available).length}</span>
            <span className="text-gray-400"> / </span>
            {displayedTables.length} available
          </p>
        )}
      </div>

      {!person || guestCount < 1 ? (
        <p className="mt-4 text-sm text-gray-500">Enter the number of guests to see suitable tables.</p>
      ) : !date || !time ? (
        <p className="mt-4 text-sm text-gray-500">Select a date and time to see table availability.</p>
      ) : isLoading ? (
        <p className="mt-4 text-sm text-gray-500" role="status">Checking table availability...</p>
      ) : error ? (
        <p className="mt-4 text-sm text-red-600" role="alert">{error}</p>
      ) : guestCount > 6 && !hasSuitablePair ? (
        <p className="mt-4 text-sm text-gray-500">No available table combination fits this party size.</p>
      ) : displayedTables.length === 0 ? (
        <p className="mt-4 text-sm text-gray-500">No suitable tables are available for this party size.</p>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {displayedTables.map((table) => {
            const isSelected = value.includes(table.tableNumber);
            const capacity = TABLE_CAPACITIES[table.tableNumber] ?? 2;
            const selectedCapacities = value.map((selectedNumber) => TABLE_CAPACITIES[selectedNumber] ?? 2);
            const selectionWouldFit = isCapacitySelectionValid([...selectedCapacities, capacity]);
            const selectionFull = requiredTableCount === 2 && value.length >= 2 && !isSelected;
            const isDisabled = !table.available || selectionFull || (requiredTableCount === 2 && !isSelected && !selectionWouldFit);
            return (
              <button
                key={table.tableNumber}
                type="button"
                disabled={isDisabled}
                aria-pressed={isSelected}
                aria-label={`Table ${table.tableNumber}, seats up to ${capacity}, ${table.available ? "available" : `booked until ${table.bookedUntil}`}`}
                onClick={() => toggleTable(table.tableNumber)}
                className={`flex min-h-20 flex-col justify-between rounded-md border p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9900] focus-visible:ring-offset-2 disabled:cursor-not-allowed ${
                  isSelected
                    ? "border-[#ff9900] bg-orange-50 ring-2 ring-[#ff9900]/25 cursor-pointer"
                    : table.available
                      ? "border-gray-200 bg-white hover:border-emerald-400 hover:bg-emerald-50/50 cursor-pointer"
                      : "border-gray-200 bg-gray-50 text-gray-500"
                }`}
              >
                <span className="flex w-full items-start justify-between gap-2">
                  <span className={`text-xl font-bold tabular-nums ${isSelected ? "text-[#ff9900]" : "text-gray-900"}`}>
                    {String(table.tableNumber).padStart(2, "0")}
                  </span>
                  <span className="flex items-center gap-1 text-xs font-medium text-gray-600">
                    <UsersRound className="h-3.5 w-3.5" aria-hidden="true" />
                    Up to {capacity}
                  </span>
                </span>
                <span className={`mt-3 flex items-center gap-2 text-xs font-semibold ${table.available ? "text-emerald-700" : "text-gray-500"}`}>
                  <span className={`h-2 w-2 shrink-0 rounded-full ${table.available ? "bg-emerald-500" : "bg-gray-400"}`} />
                  {table.available ? "Available" : `Booked until ${table.bookedUntil}`}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default TablePicker;