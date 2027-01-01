import InventoryWorkspace from "../../../components/business/InventoryWorkspace";
import {products} from "../../../data/catalog";
export default function InventoryPage(){
  return <InventoryWorkspace catalog={products.map(({id,name,brand,material,color,stock})=>({id,name,brand,material,color,stock}))}/>;
}
