import { firebaseAuth } from "./firebase";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function deleteCustomerAccount(uid: string): Promise<void> {
  const user = firebaseAuth?.currentUser;
  if (!user) {
    throw new Error("You must be signed in as an admin to delete a customer.");
  }

  const apiUrl = import.meta.env.VITE_OTP_API_URL?.trim().replace(/\/+$/, "");
  if (!apiUrl) {
    throw new Error("Customer deletion API is not configured in admin/.env.");
  }

  const idToken = await user.getIdToken();
  const response = await fetch(`${apiUrl}/api/admin/customers/delete`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${idToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ uid }),
  });

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new Error("The customer deletion API returned an invalid response.");
  }

  if (!response.ok) {
    throw new Error(
      isRecord(result) && typeof result.error === "string"
        ? result.error
        : "The customer could not be deleted.",
    );
  }
  if (!isRecord(result) || result.deleted !== true) {
    throw new Error("The customer deletion API did not confirm deletion.");
  }
}
