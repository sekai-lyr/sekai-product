// Limit decoded atlas memory before TilesRenderer measures the model cache size.
export class TextureBudgetPlugin{
 constructor(maxSize){this.name='SEKAI_texture_budget';this.maxSize=maxSize;}
 async afterRoot(result){
  const sources=new Map();result.scene.traverse(object=>{for(const material of object.material?(Array.isArray(object.material)?object.material:[object.material]):[]){for(const value of Object.values(material)){if(value?.isTexture){if(!sources.has(value.source))sources.set(value.source,[]);sources.get(value.source).push(value);}}}});
  for(const [source,textures] of sources){const image=source.data;if(!image||Math.max(image.width,image.height)<=this.maxSize||typeof createImageBitmap!=='function')continue;const ratio=this.maxSize/Math.max(image.width,image.height),resized=await createImageBitmap(image,{resizeWidth:Math.max(1,Math.round(image.width*ratio)),resizeHeight:Math.max(1,Math.round(image.height*ratio)),resizeQuality:'high',premultiplyAlpha:'none',colorSpaceConversion:'none'});source.data=resized;for(const texture of textures)texture.needsUpdate=true;image.close?.();}
 }
}
