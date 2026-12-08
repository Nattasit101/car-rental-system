import apiClient from './index';

const BASE = '/api/pricing-policies';

export interface PricingPolicyCarModel {
  ID: number;
  car_model_id: string;
  model_name: string;
  brand: string;
  category: string;
  capacity: number;
}

export interface PricingPolicy {
  ID: number;
  CreatedAt?: string;
  UpdatedAt?: string;
  policy_id: string;
  policy_name: string;
  category: string;
  rental_rate: number;
  deposit_rate: number;
  start_date: string;
  end_date: string;
  status: string;
  note: string;
  manager_id: string;
  last_updated: string;
}

export interface CreatePricingPolicyPayload {
  policy_name: string;
  category: string;
  rental_rate: number;
  deposit_rate: number;
  start_date: string; // YYYY-MM-DD
  end_date: string;   // YYYY-MM-DD
  status: string;
  note: string;
  manager_id: string;
}

export type UpdatePricingPolicyPayload = CreatePricingPolicyPayload;

// GET /api/pricing-policies
export async function fetchPricingPolicies(): Promise<PricingPolicy[]> {
  const res = await apiClient.get<{
    success: boolean;
    policies: PricingPolicy[];
  }>(BASE);

  return res.data.policies ?? [];
}

// GET /api/pricing-policies/:id
export async function fetchPricingPolicyById(
  id: string
): Promise<PricingPolicy> {
  const res = await apiClient.get<{
    success: boolean;
    policy: PricingPolicy;
  }>(`${BASE}/${id}`);

  return res.data.policy;
}

// POST /api/pricing-policies
export async function createPricingPolicy(
  payload: CreatePricingPolicyPayload
): Promise<PricingPolicy> {
  const res = await apiClient.post<{
    success: boolean;
    policy: PricingPolicy;
  }>(BASE, payload);

  return res.data.policy;
}

// PUT /api/pricing-policies/:id
export async function updatePricingPolicy(
  id: string,
  payload: UpdatePricingPolicyPayload
): Promise<PricingPolicy> {
  const res = await apiClient.put<{
    success: boolean;
    policy: PricingPolicy;
  }>(`${BASE}/${id}`, payload);

  return res.data.policy;
}

// DELETE /api/pricing-policies/:id
export async function deletePricingPolicy(
  id: string
): Promise<void> {
  await apiClient.delete(`${BASE}/${id}`);
}