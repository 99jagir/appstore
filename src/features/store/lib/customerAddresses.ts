import type { CustomerSavedAddress } from "../../../types/store";

export const MAX_SAVED_CUSTOMER_ADDRESSES = 3;

export function mergeCustomerAddressOptions(
  currentAddress: CustomerSavedAddress | null,
  savedAddresses: CustomerSavedAddress[],
): CustomerSavedAddress[] {
  const keys = new Set<string>();
  return [...(currentAddress ? [currentAddress] : []), ...savedAddresses].filter((address) => {
    const key = [address.locality, address.pin, address.houseNo, address.street, address.landmark]
      .map((value) => value.trim().toLowerCase())
      .join("|");
    if (keys.has(key)) return false;
    keys.add(key);
    return true;
  });
}
