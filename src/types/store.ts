export type IconName =
  | "home"
  | "grid"
  | "cart"
  | "user"
  | "search"
  | "pin"
  | "chevron"
  | "arrow"
  | "plus"
  | "minus"
  | "close"
  | "bag"
  | "sparkle"
  | "leaf"
  | "utensils"
  | "gift"
  | "flame"
  | "book"
  | "heart"
  | "party"
  | "electronics"
  | "toys"
  | "whatsapp"
  | "sprout"
  | "back"
  | "check"
  | "shield"
  | "edit";

export type Product = {
  id: number;
  name: string;
  detail: string;
  description: string;
  price: 199 | 99 | 79 | 49;
  oldPrice: number;
  category: string;
  icon: IconName;
  tone: string;
  badge: string;
  stock?: number;
  isActive?: boolean;
  imageUrl?: string;
  sku?: string;
  featured?: boolean;
};

export type CategorySideFilter = "All" | 199 | 99 | 79 | 49 | "Bundles";

export type StoreCategory = {
  id?: string;
  name: string;
  icon: IconName;
  tone: string;
  sortOrder?: number;
  isActive?: boolean;
};

export type BundleOffer = {
  id?: string;
  title: string;
  description?: string;
  productIds: number[];
  price?: number;
  originalPrice?: number;
  isActive?: boolean;
};

export type StoreBanner = {
  id?: string;
  src: string;
  alt: string;
  overlay: string;
  sortOrder?: number;
  isActive?: boolean;
};

export type ServiceArea = {
  id?: string;
  name: string;
  pin: string;
  isActive?: boolean;
};

export type StorefrontContent = {
  announcement: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  bundleTitle: string;
  bundleDescription: string;
  deliveryPromoTitle: string;
  deliveryPromoDescription: string;
  whatsappTitle: string;
  whatsappDescription: string;
  whatsappOrderNumber: string;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  codMinimum: number;
  bundlePrice: number;
  bundleOriginalPrice: number;
};

export type StoreOrder = {
  id: string;
  orderId: string;
  customerId?: string;
  name: string;
  email: string;
  phone: string;
  locality: string;
  pin: string;
  addressLine: string;
  paymentMethod: "upi_now" | "upi_qr" | "cod";
  paymentStatus: "pending" | "paid";
  status: "new" | "processing" | "shipped" | "delivered" | "cancelled" | "complete";
  deliveryStatus: "pending" | "packed" | "out_for_delivery" | "delivered";
  items: Array<{ productId: number; name: string; quantity: number; unitPrice: number }>;
  itemCount: number;
  total: number;
  savings: number;
  createdAt: unknown;
};

export type CustomerNotification = {
  id: string;
  customerId: string;
  type: "order_cancelled";
  orderId: string;
  message: string;
  createdAt: unknown;
  read: boolean;
};

export type StoreCustomer = {
  id: string;
  name: string;
  email: string;
  phone: string;
  locality: string;
  pin: string;
  houseNo: string;
  street: string;
  landmark: string;
  addressLine: string;
  createdAt: unknown;
  updatedAt?: unknown;
};

export type CustomerSavedAddress = {
  id: string;
  customerId: string;
  locality: string;
  pin: string;
  houseNo: string;
  street: string;
  landmark: string;
  addressLine: string;
  createdAt: unknown;
};

export type BrowsePage =
  | { type: "home" }
  | { type: "price"; price: 199 | 99 | 79 | 49; category: string }
  | { type: "category"; category: string; filter: CategorySideFilter }
  | { type: "bundles"; category: string };

export type ActivePage =
  | BrowsePage
  | { type: "product"; productId: number; returnTo: BrowsePage }
  | { type: "checkout"; returnTo: BrowsePage };

export type PlacedOrderSummary = {
  orderId: string;
  name: string;
  phone: string;
  locality: string;
  pin: string;
  addressLine: string;
  paymentMethod: "upi_now" | "upi_qr" | "cod";
  itemCount: number;
  total: number;
  savings: number;
};
