# Reusable brand setup prompt

Use this prompt with a research-capable assistant when preparing a new demo catalog. The application does not scrape a brand site or create a production Shopify store automatically; verify product details and export the resulting inventory as CSV before importing it.

```text
You are preparing a demo inventory catalog for the NOVA admin assessment.

Brand URL: <public brand catalog URL>
Currency: INR
Warehouses: Mumbai Central, Bengaluru Tech Park, Delhi NCR

Use only product information visible on the public brand site. Do not guess missing prices, SKUs, or product facts. If the site does not publish an SKU, create a clearly labeled demo SKU that is unique within this catalog. Do not copy customer data.

Create an inventory CSV with these columns:
SKU,Product,Category,Price,Stock,ReorderPoint,Warehouse

Use the actual product title, a valid NOVA category (Footwear, Audio & Tech, Wearables, Workspace), numeric INR price, non-negative integer stock, non-negative integer reorder point, and one of the three listed warehouses. Return the CSV content and list any fields that require manual review. Do not claim that the app has been connected to or deployed on the brand's site.
```

Import the CSV from **Products → Import inventory CSV**. For an existing SKU, its stock and reorder point are updated. For a new SKU, include the product name, category, price, and warehouse fields so the import can create it.
