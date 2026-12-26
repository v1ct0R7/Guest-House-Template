export type BookingRequest = {
  roomId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  name: string;
  phone: string;
  arrivalTime?: string;
  notes?: string;
};

export const MAX_GUESTS = 6;

export function validDateRange(checkIn: string, checkOut: string): boolean {
  const isoDate = /^\d{4}-\d{2}-\d{2}$/;
  const valid = (value: string) => {
    if (!isoDate.test(value)) return false;
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
  };
  return valid(checkIn) && valid(checkOut) && checkOut > checkIn;
}
