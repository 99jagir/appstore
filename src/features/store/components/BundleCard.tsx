import { Icon } from "../../../components/ui/Icon";
import type { BundleOffer, Product } from "../../../types/store";

type BundleCardProps = {
  bundle: BundleOffer & {
    bundleKey: string;
    index: number;
    items: Product[];
    price: number;
    originalPrice: number;
  };
  quantity: number;
  onOpenProduct: (productId: number) => void;
  onUpdate: (bundleKey: string, amount: number) => void;
};

export function BundleCard({
  bundle,
  quantity,
  onOpenProduct,
  onUpdate,
}: BundleCardProps) {
  const savings = bundle.originalPrice - bundle.price;
  return (
    <article className="bundle-card">
      <div className="bundle-card-heading">
        <div>
          <span>Bundle {String(bundle.index + 1).padStart(2, "0")}</span>
          <h3>{bundle.title}</h3>
        </div>
        <span className="bundle-save">Save ₹{savings}</span>
      </div>
      {bundle.description && (
        <p className="mt-2 ml-2 pl-2 pr-2 text-xs leading-relaxed text-[#648486]">{bundle.description}</p>
      )}
      <div className="bundle-items">
        {bundle.items.map((product, productIndex) => (
          <div
            className="bundle-item cursor-pointer rounded-lg transition hover:bg-[#f4fbfb]"
            key={product.id}
            onClick={() => onOpenProduct(product.id)}
          >
            <span className={`bundle-item-icon tone-${product.tone}`}>
              <Icon name={product.icon} size={17} />
            </span>
            <div>
              <strong>{product.name}</strong>
              <small>
                {product.category} · {product.detail}
              </small>
            </div>
            <b>₹{product.price}</b>
            {productIndex < bundle.items.length - 1 && <i>+</i>}
          </div>
        ))}
      </div>
      <div className="bundle-card-footer">
        <div>
          <span>Bundle price</span>
          <strong>
            ₹{bundle.price} <s>₹{bundle.originalPrice}</s>
          </strong>
        </div>
        {quantity === 0 ? (
          <button onClick={() => onUpdate(bundle.bundleKey, 1)}>
            <Icon name="plus" size={15} /> Add bundle
          </button>
        ) : (
          <div className="bundle-quantity" aria-label={`${bundle.title} quantity`}>
            <button
              onClick={() => onUpdate(bundle.bundleKey, -1)}
              aria-label={`Remove one ${bundle.title} bundle`}
            >
              <Icon name="minus" size={13} />
            </button>
            <span>
              <b>{quantity}</b>
              <small>Bundle{quantity > 1 ? "s" : ""}</small>
            </span>
            <button
              onClick={() => onUpdate(bundle.bundleKey, 1)}
              aria-label={`Add one more ${bundle.title} bundle`}
            >
              <Icon name="plus" size={13} />
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
