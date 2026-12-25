import { doc, writeBatch } from "firebase/firestore";
import {
  bannerImages,
  bundleOffers,
  categories,
  defaultStorefrontContent,
  homeMixedIds,
  products,
  serviceAreas,
} from "../../../src/data/store";
import { firebaseDb } from "./firebase";

function documentId(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function seedDemoStore() {
  const db = firebaseDb;
  if (!db) throw new Error("Firebase is not configured.");
  const batch = writeBatch(db);

  products.forEach((product) => {
    batch.set(doc(db, "products", String(product.id)), {
      ...product,
      stock: 20,
      isActive: true,
      featured: homeMixedIds.includes(product.id),
    });
  });
  categories.forEach((category, index) => {
    batch.set(doc(db, "categories", documentId(category.name)), {
      ...category,
      sortOrder: index,
      isActive: true,
    });
  });
  bundleOffers.forEach((bundle, index) => {
    batch.set(doc(db, "bundles", `launch-${index + 1}`), {
      ...bundle,
      isActive: true,
    });
  });
  bannerImages.forEach((banner, index) => {
    batch.set(doc(db, "banners", `hero-${index + 1}`), {
      ...banner,
      sortOrder: index,
      isActive: true,
    });
  });
  serviceAreas.forEach((area) => {
    batch.set(doc(db, "serviceAreas", documentId(area.name)), {
      ...area,
      isActive: true,
    });
  });
  batch.set(doc(db, "settings", "storefront"), defaultStorefrontContent);
  await batch.commit();
}
