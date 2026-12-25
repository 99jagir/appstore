import { Icon } from "../../../components/ui/Icon";
import type { Product } from "../../../types/store";

type ProductCardProps = {
  product: Product;
  quantity: number;
  splitLayout?: boolean;
  onOpen: () => void;
  onUpdate: (productId: number, amount: number) => void;
};

export function ProductCard({
  product,
  quantity,
  splitLayout = false,
  onOpen,
  onUpdate,
}: ProductCardProps) {
  return (
    <article
      onClick={onOpen}
      className={`${splitLayout ? "product-card inner-product-card" : "product-card"} cursor-pointer`}
    >
      <div className={`product-art tone-${product.tone}`}>
        <span className="product-badge">{product.badge}</span>
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <span className="product-shape">
            <Icon name={product.icon} size={splitLayout ? 34 : 42} strokeWidth={1.35} />
          </span>
        )}
      </div>
      <div className="product-body flex min-h-[134px] flex-col p-3.5 sm:p-4">
        <p className="text-[10px] font-semibold uppercase tracking-[0.09em] text-[#5d8183]">
          {product.category}
        </p>
        <h3 className="mt-1 text-sm font-bold leading-snug sm:text-[15px]">{product.name}</h3>
        <p className="mt-1 text-xs text-[#69888a]">{product.detail}</p>
        <div
          className="mt-auto flex items-end justify-between gap-2 pt-3"
          onClick={(event) => event.stopPropagation()}
        >
          <div>
            <span className="text-base font-extrabold text-[#e66a14]">₹{product.price}</span>{" "}
            <span className="text-[10px] text-[#88a2a3] line-through">₹{product.oldPrice}</span>
          </div>
          {quantity === 0 ? (
            <button
              onClick={() => onUpdate(product.id, 1)}
              className="add-button"
              aria-label={`Add ${product.name} to cart`}
            >
              <Icon name="plus" size={18} />
            </button>
          ) : (
            <div className="quantity-control">
              <button onClick={() => onUpdate(product.id, -1)} aria-label="Remove one">
                <Icon name="minus" size={13} />
              </button>
              <span>{quantity}</span>
              <button onClick={() => onUpdate(product.id, 1)} aria-label="Add one">
                <Icon name="plus" size={13} />
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
