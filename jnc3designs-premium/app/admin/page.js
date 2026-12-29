import CommandCenterOverview from "../../components/command-center/CommandCenterOverview";
import { getInventoryStats } from "../../lib/inventoryStats";

export default function OperationsPage() {
  const inventory = getInventoryStats();
  return (
    <CommandCenterOverview
      catalog={{
        products: inventory.totalProducts,
        rolls: inventory.totalUnits,
        low: inventory.lowInventoryProducts,
        out: inventory.outOfStockProducts,
        attention: [...inventory.outOfStockProductsList, ...inventory.lowInventoryProductsList]
          .sort((a, b) => Number(a.stock) - Number(b.stock))
          .slice(0, 5)
          .map(({ id, name, stock }) => ({ id, name, stock })),
      }}
    />
  );
}
