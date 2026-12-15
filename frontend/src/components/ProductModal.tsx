import { useEffect, useState, type FormEvent } from 'react';
import type { Product, ProductCategory, WarehouseName } from '../../../backend/shared/types';
import { api } from '../api';

const PRODUCT_IMAGES = [
  { label: 'Nike Air Max 270', url: '/images/prod_nike_air_max.jpg' },
  { label: 'Sony WH-1000XM5', url: '/images/prod_sony_wh1000.jpg' },
  { label: 'Apple Watch Series 9', url: '/images/prod_apple_watch.jpg' },
  { label: 'Wool & Leather Sleeve', url: '/images/prod_macbook_sleeve.jpg' },
  { label: 'Keychron Q1 Pro', url: '/images/prod_mech_keyboard.jpg' },
  { label: 'BenQ ScreenBar Halo', url: '/images/prod_desk_lamp.jpg' },
];

interface ProductModalProps {
  open: boolean;
  product: Product | null;
  onClose: () => void;
  onSaved: () => void;
}

export function ProductModal({ open, product, onClose, onSaved }: ProductModalProps) {
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Footwear');
  const [warehouse, setWarehouse] = useState<WarehouseName>('Mumbai Central');
  const [price, setPrice] = useState('12995');
  const [stock, setStock] = useState('50');
  const [reorderPoint, setReorderPoint] = useState('12');
  const [image, setImage] = useState('/images/prod_nike_air_max.jpg');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (product) {
      setName(product.name);
      setSku(product.sku);
      setCategory(product.category);
      setWarehouse(product.warehouse);
      setPrice(String(product.price));
      setStock(String(product.stock));
      setReorderPoint(String(product.reorderPoint));
      setImage(product.image);
    } else {
      setName('');
      setSku('');
      setCategory('Footwear');
      setWarehouse('Mumbai Central');
      setPrice('');
      setStock('');
      setReorderPoint('12');
      setImage('/images/prod_nike_air_max.jpg');
    }
  }, [open, product]);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        name: name.trim(),
        sku: sku.trim(),
        category,
        warehouse,
        price: Number(price) || 1,
        stock: Number(stock) || 0,
        reorderPoint: Number(reorderPoint) || 10,
        image,
      };
      if (product) {
        await api.updateProduct(product.id, payload);
      } else {
        await api.createProduct(payload);
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save product');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-light-scrim/40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
    >
      <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-md shadow-lg w-full max-w-md p-6 flex flex-col gap-5">
        <div className="flex items-center justify-between">
          <h3 id="product-modal-title" className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            {product ? 'Edit Product' : 'Add New Product'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {error && (
          <div className="px-3 py-2 rounded bg-light-error-container text-light-on-error-container text-body-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-body text-label-md text-light-on-surface dark:text-dark-on-surface">Product Name</span>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Nike Air Max 270"
              className="w-full px-3 py-2 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="font-body text-label-md text-light-on-surface dark:text-dark-on-surface">SKU</span>
              <input
                type="text"
                required
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="NK-AM270-BLK"
                className="w-full px-3 py-2 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-body text-label-md text-light-on-surface dark:text-dark-on-surface">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="w-full px-3 py-2 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              >
                <option value="Footwear">Footwear</option>
                <option value="Audio & Tech">Audio & Tech</option>
                <option value="Wearables">Wearables</option>
                <option value="Workspace">Workspace</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="font-body text-label-md text-light-on-surface dark:text-dark-on-surface">Price (₹)</span>
              <input
                type="number"
                required
                min={1}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="12995"
                className="w-full px-3 py-2 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-body text-label-md text-light-on-surface dark:text-dark-on-surface">Stock Quantity</span>
              <input
                type="number"
                required
                min={0}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                placeholder="50"
                className="w-full px-3 py-2 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="font-body text-label-md text-light-on-surface dark:text-dark-on-surface">Warehouse</span>
              <select
                value={warehouse}
                onChange={(e) => setWarehouse(e.target.value as WarehouseName)}
                className="w-full px-3 py-2 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              >
                <option value="Mumbai Central">Mumbai Central</option>
                <option value="Bengaluru Tech Park">Bengaluru Tech Park</option>
                <option value="Delhi NCR">Delhi NCR</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-body text-label-md text-light-on-surface dark:text-dark-on-surface">Reorder Point</span>
              <input
                type="number"
                required
                min={1}
                value={reorderPoint}
                onChange={(e) => setReorderPoint(e.target.value)}
                className="w-full px-3 py-2 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="font-body text-label-md text-light-on-surface dark:text-dark-on-surface">Product Image</span>
            <select
              value={image}
              onChange={(e) => setImage(e.target.value)}
              className="w-full px-3 py-2 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            >
              {PRODUCT_IMAGES.map((img) => (
                <option key={img.url} value={img.url}>
                  {img.label}
                </option>
              ))}
            </select>
          </label>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-label-lg text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded bg-light-primary-container text-light-on-primary-container font-body text-label-lg hover:bg-light-primary shadow-sm disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
