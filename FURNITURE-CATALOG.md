# 家具總目錄

本文件為儲存庫根目錄的家具索引。唯一機器可讀資料來源為 [家具資料目錄](src/features/furniture/catalog.js)，避免維護兩份家具資料。

## 現有家具

| ID | 名稱 |
|---|---|
| desk-writing-001 | 書寫檯 |
| bookshelf-001 | 書櫃 |
| lamp-floor-001 | 立燈 |
| shelf-shop-001 | 商店貨架（共用五種商品陳列） |
| counter-shop-001 | 自助結帳櫃台 |

規劃中的靠牆貨架、中央雙面貨架及玩具展示架請見資料目錄。上表為初始索引，完整最新清單以資料目錄為準。

## 開發入口

- [家具資料、尺寸、狀態及美術基準](src/features/furniture/catalog.js)
- [現有家具繪製程式](src/world/render/furniture-drawing.js)
- [開發協作紀錄](docs/development-collaboration.md)

新增素材前先查唯一 ID、現有造型與變體；優先重用。新增或修改後更新資料目錄、素材路徑、預覽、實際提交時間與驗收狀態。尚未建立實際素材預覽圖鑑，不將規劃項目視為已完成。
