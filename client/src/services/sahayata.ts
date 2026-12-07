import api from './api';

export interface SahayataRepayment {
  _id: string;
  amount: number;
  date: string; // ISO date string
  note?: string;
  recordedBy: string;
  createdAt?: string;
}

export interface Sahayata {
  _id: string;
  memberId: string;
  memberName: string;
  amount: number;
  givenDate: string; // ISO date string
  description?: string;
  repaymentDate?: string; // ISO date string
  repaidAmount?: number;
  repayments?: SahayataRepayment[];
  status: 'pending' | 'partial' | 'repaid';
  proofUrl?: string;
  proofPublicId?: string;
  proofType?: 'pdf' | 'image';
  updatedBy: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AddSahayataRepaymentPayload {
  amount: number;
  date: string;
  note?: string;
}

export interface CreateSahayataPayload {
  memberId: string;
  memberName: string;
  amount: number;
  givenDate: string;
  description?: string;
  repaymentDate?: string;
}

export interface UpdateSahayataPayload {
  memberId?: string;
  memberName?: string;
  amount?: number;
  givenDate?: string;
  description?: string;
  repaymentDate?: string;
  repaidAmount?: number;
  status?: 'pending' | 'partial' | 'repaid';
}

export async function getSahayataRecords(): Promise<Sahayata[]> {
  const response = await api.get<Sahayata[]>('/sahayata');
  return response.data;
}

export async function createSahayata(
  data: CreateSahayataPayload
): Promise<Sahayata> {
  const response = await api.post<Sahayata>('/sahayata', data);
  return response.data;
}

export async function updateSahayata(
  id: string,
  data: UpdateSahayataPayload
): Promise<Sahayata> {
  const response = await api.put<Sahayata>(`/sahayata/${id}`, data);
  return response.data;
}

export async function deleteSahayata(id: string): Promise<void> {
  await api.delete(`/sahayata/${id}`);
}

export async function uploadSahayataProof(
  id: string,
  file: File
): Promise<Sahayata> {
  const formData = new FormData();
  formData.append('proof', file);
  const response = await api.post<Sahayata>(`/sahayata/${id}/proof`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
}

export async function deleteSahayataProof(id: string): Promise<Sahayata> {
  const response = await api.delete<Sahayata>(`/sahayata/${id}/proof`);
  return response.data;
}

export async function addSahayataRepayment(
  id: string,
  data: AddSahayataRepaymentPayload
): Promise<Sahayata> {
  const response = await api.post<Sahayata>(`/sahayata/${id}/repayments`, data);
  return response.data;
}

export async function deleteSahayataRepayment(
  id: string,
  repaymentId: string
): Promise<Sahayata> {
  const response = await api.delete<Sahayata>(
    `/sahayata/${id}/repayments/${repaymentId}`
  );
  return response.data;
}

export const sahayataStatusConfig = {
  pending: {
    label: 'लंबित (Pending)',
    shortLabel: 'लंबित',
    className:
      'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/60 dark:text-yellow-200 border-yellow-300 dark:border-yellow-700',
  },
  partial: {
    label: 'आंशिक (Partial)',
    shortLabel: 'आंशिक',
    className:
      'bg-orange-100 text-orange-800 dark:bg-orange-900/60 dark:text-orange-200 border-orange-300 dark:border-orange-700',
  },
  repaid: {
    label: 'चुकता (Repaid)',
    shortLabel: 'चुकता',
    className:
      'bg-green-100 text-green-800 dark:bg-green-900/60 dark:text-green-200 border-green-300 dark:border-green-700',
  },
};

export function formatSahayataDate(dateStr?: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('hi-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
