import sys
from PIL import Image
def blobs(path, minarea=60, gap=1):
    im=Image.open(path).convert("RGBA"); W,H=im.size; px=im.load()
    seen=[[False]*W for _ in range(H)]; out=[]
    for y in range(H):
        for x in range(W):
            if seen[y][x] or px[x,y][3]==0: continue
            st=[(x,y)]; seen[y][x]=True; x0=x1=x; y0=y1=y
            while st:
                cx,cy=st.pop(); x0=min(x0,cx);x1=max(x1,cx);y0=min(y0,cy);y1=max(y1,cy)
                for dx in range(-gap,gap+1):
                    for dy in range(-gap,gap+1):
                        nx,ny=cx+dx,cy+dy
                        if 0<=nx<W and 0<=ny<H and not seen[ny][nx] and px[nx,ny][3]>0:
                            seen[ny][nx]=True; st.append((nx,ny))
            if (x1-x0+1)*(y1-y0+1)>=minarea: out.append((x0,y0,x1+1,y1+1))
    return out
if __name__=="__main__":
    for b in blobs(sys.argv[1], int(sys.argv[2]) if len(sys.argv)>2 else 60): print(b, b[2]-b[0], b[3]-b[1])
