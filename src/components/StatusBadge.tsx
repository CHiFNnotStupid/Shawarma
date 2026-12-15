import { getStatusLabel, type DeliveryType, type OrderStatus } from '../types';

export function StatusBadge({
  status,
  deliveryType,
}: {
  status: OrderStatus;
  deliveryType?: DeliveryType;
}) {
  return (
    <span className={`status-badge status-${status}`}>
      {getStatusLabel(status, deliveryType)}
    </span>
  );
}
