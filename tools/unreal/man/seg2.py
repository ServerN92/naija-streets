import numpy as np, cv2, scipy.sparse as sp
tex=cv2.imread('man_tex.jpg'); hsv=cv2.cvtColor(tex,cv2.COLOR_BGR2HSV); H,S,V=[hsv[...,i].astype(int) for i in range(3)]
blue=((H>=85)&(H<=115)&(S>=12)&(S<=90)&(V>=125)).astype(np.uint8)
white=((S<55)&(V>115)).astype(np.uint8)&(1-blue)
red=((S>120)&((H<9)|(H>168))&(V>90)).astype(np.uint8)
K=lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(r,r))
shoe=cv2.dilate(cv2.morphologyEx(red,cv2.MORPH_CLOSE,K(25)),K(55))
shoe=shoe&((red|white|((S<70)&(V>90)).astype(np.uint8))|cv2.morphologyEx(red,cv2.MORPH_CLOSE,K(41)))
shoe=cv2.morphologyEx(shoe,cv2.MORPH_CLOSE,K(31)); shoe=cv2.morphologyEx(shoe,cv2.MORPH_OPEN,K(15))
shorts=cv2.morphologyEx(blue,cv2.MORPH_CLOSE,K(35)); shorts=cv2.morphologyEx(shorts,cv2.MORPH_OPEN,K(21))
shorts=cv2.dilate(shorts,K(9))&((blue|white))|shorts
shorts=shorts&(1-shoe)
tw=white&(1-shorts)&(1-shoe)
tank=cv2.morphologyEx(tw,cv2.MORPH_CLOSE,K(39)); tank=cv2.morphologyEx(tank,cv2.MORPH_OPEN,K(31))&(1-shorts)&(1-shoe)
lab=np.zeros(H.shape,np.uint8)  # 0 skin 1 tank 2 shorts 3 shoes
lab[tank>0]=1; lab[shorts>0]=2; lab[shoe>0]=3
np.save('texlab.npy',lab)
col=np.array([[60,90,140],[200,60,200],[255,200,80],[40,40,255]],np.uint8)
vis=cv2.addWeighted(tex,0.5,col[lab],0.5,0)
cv2.imwrite('texlab.jpg',cv2.resize(vis,(900,900)))
