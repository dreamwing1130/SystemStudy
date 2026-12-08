// Art-only definitions; no collision, price or save fields.
const artManifest={
  "pixelsPerTile": 128,
  "files": {
    "assets/furniture/floor-checker-001/tile01.png": {
      "revision": "c223160903fc",
      "budgetBytes": 2500000
    },
    "assets/furniture/floor-wood-001/tile.png": {
      "revision": "773c0f10e7d9",
      "budgetBytes": 2500000
    },
    "assets/furniture/floor-wood-001/tile01.png": {
      "revision": "157ee8e668a4",
      "budgetBytes": 2500000
    }
  },
  "floors": {
    "floor-checker-001": {
      "path": "assets/furniture/floor-checker-001/tile01.png",
      "variants": [
        "assets/furniture/floor-checker-001/tile01.png"
      ],
      "tiles": [
        4,
        4
      ]
    },
    "floor-wood-001": {
      "path": "assets/furniture/floor-wood-001/tile.png",
      "variants": [
        "assets/furniture/floor-wood-001/tile01.png"
      ],
      "tiles": [
        4,
        4
      ]
    }
  },
  "sprites": {}
};
if(typeof module!=='undefined')module.exports=artManifest;
