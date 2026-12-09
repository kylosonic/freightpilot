import { api } from './api';
import type {
  CashCollection,
  CashCollectionStatus,
  CashLedgerSummary,
  Driver,
  DriverShipment,
  DriverStatus,
} from '../types/api';

export async function listDrivers(status?: DriverStatus): Promise<Driver[]> {
  const { data } = await api.get<Driver[]>('/drivers', {
    params: status ? { status } : undefined,
  });
  return data;
}

export async function createDriver(payload: {
  full_name: string;
  phone: string;
  license_no?: string;
  vehicle_plate?: string;
  status?: DriverStatus;
  notes?: string;
}): Promise<Driver> {
  const { data } = await api.post<Driver>('/drivers', payload);
  return data;
}

export async function updateDriver(
  driverId: string,
  payload: {
    full_name?: string;
    phone?: string;
    license_no?: string | null;
    vehicle_plate?: string | null;
    status?: DriverStatus;
    notes?: string | null;
  },
): Promise<Driver> {
  const { data } = await api.patch<Driver>(`/drivers/${driverId}`, payload);
  return data;
}

/** Deactivates rather than deletes — delivery history must survive a roster cleanup. */
export async function deactivateDriver(driverId: string): Promise<void> {
  await api.delete(`/drivers/${driverId}`);
}

export async function listDriverShipments(driverId: string): Promise<DriverShipment[]> {
  const { data } = await api.get<DriverShipment[]>(`/drivers/${driverId}/shipments`);
  return data;
}

export async function listCashCollections(params?: {
  status?: CashCollectionStatus;
  driver_id?: string;
}): Promise<CashCollection[]> {
  const { data } = await api.get<CashCollection[]>('/cash-collections', { params });
  return data;
}

export async function getCashLedger(): Promise<CashLedgerSummary> {
  const { data } = await api.get<CashLedgerSummary>('/cash-collections/ledger');
  return data;
}

export async function declareCash(
  recordId: string,
  payload: { collected_etb: number; note?: string },
): Promise<CashCollection> {
  const { data } = await api.post<CashCollection>(`/cash-collections/${recordId}/declare`, payload);
  return data;
}

/** Office-side close. Admin-only on the server: accepting a shortfall writes money off. */
export async function settleCash(recordId: string, payload: { note?: string } = {}): Promise<CashCollection> {
  const { data } = await api.post<CashCollection>(`/cash-collections/${recordId}/settle`, payload);
  return data;
}
