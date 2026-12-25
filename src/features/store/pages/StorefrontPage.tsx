import { StorefrontProvider } from "../context/StorefrontContext";
import { StorefrontLayout } from "../components/StorefrontLayout";
import { useStorefront } from "../hooks/useStorefront";

export default function StorefrontPage() {
  const storefront = useStorefront();

  return (
    <StorefrontProvider value={storefront}>
      <StorefrontLayout />
    </StorefrontProvider>
  );
}
