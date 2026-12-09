export interface BookingPayload {
  name: string;
  email: string;
  phone: string;
  preferredDate: string;
  message?: string;
  unitId?: string;
  company?: string;
}

export interface BookingResponse {
  ok: boolean;
  message?: string;
  errors?: Array<{ field: string; message: string }>;
}

export async function submitBooking(payload: BookingPayload): Promise<{
  status: number;
  data: BookingResponse;
}> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";
  const res = await fetch(`${apiUrl}/api/bookings`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as BookingResponse;
  return { status: res.status, data };
}
