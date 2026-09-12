import { NotificationToast } from '../../components/molecules/NotificationToast';
import type { ProducerLocationState } from '../../services/types';

export interface SuccessFlashProps {
  message: string;
}

export function SuccessFlash({ message }: SuccessFlashProps) {
  return (
    <NotificationToast
      variant="success"
      message={message}
      autoDismissMs={4500}
    />
  );
}

export function readProducerFlash(
  state: ProducerLocationState | null | undefined
): string | null {
  return state?.flash?.message ?? null;
}
