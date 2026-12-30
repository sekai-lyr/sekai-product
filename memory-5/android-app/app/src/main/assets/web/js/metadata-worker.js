self.window=self;
importScripts(self.location.origin+'/js/vendor/local-metadata.js');
let queue=Promise.resolve();
self.onmessage=event=>{
    const {id,file,options}=event.data;
    queue=queue.then(async()=>{
        try{const result=await self.sekaiParseLocalMetadata(file,options);self.postMessage({id,result});}
        catch(error){self.postMessage({id,error:error.message || '媒体信息读取失败'});}
    });
};
