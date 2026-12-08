#!/usr/bin/env python3
"""Generate a runtime derivative; never write over source art. Requires Pillow."""
import argparse, json
from pathlib import Path
from PIL import Image
p=argparse.ArgumentParser()
p.add_argument("source",type=Path)
p.add_argument("output",type=Path)
p.add_argument("--width",type=int,required=True)
p.add_argument("--height",type=int,required=True)
p.add_argument("--anchor",nargs=2,type=float,metavar=("X","Y"))
p.add_argument("--trim",action="store_true")
p.add_argument("--thumbnail",type=Path)
args=p.parse_args()
if args.width<1 or args.height<1: p.error("positive dimensions required")
outputs=[args.output]+([args.thumbnail] if args.thumbnail else [])
if len({f.resolve() for f in [args.source,*outputs]})!=1+len(outputs) or any(f.exists() for f in outputs): p.error("output must be a new path, not an existing file or original")
if args.trim and args.anchor is None: p.error("transparent trimming requires an original pixel anchor")
im=Image.open(args.source).convert("RGBA")
original=im.size
anchor=args.anchor
if anchor and not (0<=anchor[0]<=original[0] and 0<=anchor[1]<=original[1]): p.error("anchor outside original")
if args.trim:
 box=im.getchannel("A").getbbox()
 if not box: p.error("empty transparent image")
 im=im.crop(box)
 anchor=[anchor[0]-box[0],anchor[1]-box[1]]
# Fit uniformly, not stretch. Anchor follows the same scale.
scale=min(args.width/im.width,args.height/im.height)
size=(max(1,round(im.width*scale)),max(1,round(im.height*scale)))
if anchor: anchor=[anchor[0]*size[0]/im.width,anchor[1]*size[1]/im.height]
im=im.resize(size,Image.Resampling.LANCZOS)
if anchor and not (0<=anchor[0]<=size[0] and 0<=anchor[1]<=size[1]): p.error("trim would remove anchor; use untrimmed output")
def write(img,dest):
 dest.parent.mkdir(parents=True,exist_ok=True)
 if dest.suffix.lower()==".webp": img.save(dest,lossless=True,method=6)
 elif dest.suffix.lower()==".png": img.save(dest,optimize=True)
 else: p.error("output must be PNG or WebP")
write(im,args.output)
if args.thumbnail:
 thumb=im.copy();thumb.thumbnail((180,130),Image.Resampling.LANCZOS);write(thumb,args.thumbnail)
print(json.dumps({"source":str(args.source),"output":str(args.output),"dimensions":size,"anchor":anchor,"bytes":args.output.stat().st_size},ensure_ascii=False))
