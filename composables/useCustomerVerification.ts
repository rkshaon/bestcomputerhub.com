// File: /composables/useCustomerVerification.ts
import { reactive } from 'vue';
import { useCustomerService } from './useCustomerService';
import type { CustomerVerification } from '@/types';

export type VerificationState = CustomerVerification | 'loading' | 'error';

const MAX_PARALLEL = 4;

/**
 * Verified flags for the customers shown in a list, kept out of the list
 * response. `load(ids)` fetches only the ids not known yet, a few at a time;
 * a result is kept for the visit, so paging back does not refetch. A failed
 * check is not kept as an answer: it shows as `'error'` and is retried the
 * next time the row is loaded.
 */
export const useCustomerVerification = () => {
  const { getCustomerVerification } = useCustomerService();
  const states = reactive<Record<number, VerificationState>>({});

  const load = async (ids: number[]): Promise<void> => {
    const queue = ids.filter((id) => {
      const state = states[id];
      return state === undefined || state === 'error';
    });
    queue.forEach((id) => {
      states[id] = 'loading';
    });

    const worker = async () => {
      for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
        try {
          states[id] = await getCustomerVerification(id);
        } catch {
          states[id] = 'error';
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(MAX_PARALLEL, queue.length) }, worker));
  };

  const clear = () => {
    Object.keys(states).forEach((key) => delete states[Number(key)]);
  };

  return { states, load, clear };
};
