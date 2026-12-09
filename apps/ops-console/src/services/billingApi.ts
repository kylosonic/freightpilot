import { api } from './api';
import type {
  CurrentSubscription,
  SubscriptionPlan,
  SubscriptionTier,
  UsageSummary,
} from '../types/api';

export async function listPlans(): Promise<SubscriptionPlan[]> {
  const { data } = await api.get<SubscriptionPlan[]>('/subscriptions/plans');
  return data;
}

export async function getCurrentSubscription(): Promise<CurrentSubscription> {
  const { data } = await api.get<CurrentSubscription>('/subscriptions/me');
  return data;
}

export async function selectTier(tier: SubscriptionTier): Promise<CurrentSubscription> {
  const { data } = await api.post<CurrentSubscription>('/subscriptions/select-tier', { tier });
  return data;
}

export async function updateContactPhone(contactPhone: string): Promise<CurrentSubscription> {
  const { data } = await api.post<CurrentSubscription>('/subscriptions/me/contact-phone', {
    contact_phone: contactPhone,
  });
  return data;
}

export async function getCurrentUsage(): Promise<UsageSummary> {
  const { data } = await api.get<UsageSummary>('/subscriptions/usage/me');
  return data;
}

