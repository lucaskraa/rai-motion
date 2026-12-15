// No samples leave this worker; network requests only fetch inference dependencies.
let pipelinePromise;
let accuratePromise;
self.onmessage=async({data:{samples,language='portuguese'}})=>{
 try{
 const base='https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2/dist/';
 const {pipeline,env,Tensor}=await import(base+'transformers.min.js');
 env.allowLocalModels=false;
 env.backends.onnx.wasm.numThreads=1;
 env.backends.onnx.wasm.wasmPaths=base;
 pipelinePromise??=pipeline('automatic-speech-recognition','Xenova/whisper-tiny',{
 device:'wasm',dtype:'q8',progress_callback:e=>{
 if(e.status==='progress'&&e.file?.endsWith('onnx'))postMessage({status:'Carregando '+(e.file.includes('decoder')?'decodificador':'modelo')+' · '+Math.floor(e.progress)+'%'})
 }});
 const listen=await pipelinePromise;
 postMessage({status:'Reconhecendo voz e marcando palavras…'});
 const auto=language==='auto';
 if(auto){
 try{
 const {input_features}=await listen.processor(samples.subarray(0,480000));
 const {logits}=await listen.model({input_features,decoder_input_ids:new Tensor('int64',BigInt64Array.of(50258n),[1,1])});
 const ids={"af": 50327, "am": 50334, "ar": 50272, "as": 50350, "az": 50304, "ba": 50355, "be": 50330, "bg": 50292, "bn": 50302, "bo": 50347, "br": 50309, "bs": 50315, "ca": 50270, "cs": 50283, "cy": 50297, "da": 50285, "de": 50261, "el": 50281, "en": 50259, "es": 50262, "et": 50307, "eu": 50310, "fa": 50300, "fi": 50277, "fo": 50338, "fr": 50265, "gl": 50319, "gu": 50333, "haw": 50352, "ha": 50354, "he": 50279, "hi": 50276, "hr": 50291, "ht": 50339, "hu": 50286, "hy": 50312, "id": 50275, "is": 50311, "it": 50274, "ja": 50266, "jw": 50356, "ka": 50329, "kk": 50316, "km": 50323, "kn": 50306, "ko": 50264, "la": 50294, "lb": 50345, "ln": 50353, "lo": 50336, "lt": 50293, "lv": 50301, "mg": 50349, "mi": 50295, "mk": 50308, "ml": 50296, "mn": 50314, "mr": 50320, "ms": 50282, "mt": 50343, "my": 50346, "ne": 50313, "nl": 50271, "nn": 50342, "no": 50288, "oc": 50328, "pa": 50321, "pl": 50269, "ps": 50340, "pt": 50267, "ro": 50284, "ru": 50263, "sa": 50344, "sd": 50332, "si": 50322, "sk": 50298, "sl": 50305, "sn": 50324, "so": 50326, "sq": 50317, "sr": 50303, "su": 50357, "sv": 50273, "sw": 50318, "ta": 50287, "te": 50299, "tg": 50331, "th": 50289, "tk": 50341, "tl": 50348, "tr": 50268, "tt": 50351, "uk": 50280, "ur": 50290, "uz": 50337, "vi": 50278, "yi": 50335, "yo": 50325, "zh": 50260};
 const score=k=>logits.data[ids[k]];
 language=Object.keys(ids).sort((a,b)=>score(b)-score(a))[0];
 postMessage({status:'Idioma estimado: '+language});
 }catch(e){console.warn(e.message);language=null}
 }
 const options={...(language?{language}:{}),chunk_length_s:28,stride_length_s:4,task:'transcribe',do_sample:false};
 let result;try{result=await listen(samples,{...options,return_timestamps:'word'})}catch{result=await listen(samples,{...options,return_timestamps:true})}
 if(!result.chunks?.some(c=>c.timestamp?.[0]<samples.length/16000&&c.timestamp[1]>c.timestamp[0]&&/\p{L}/u.test(c.text)&&!/^\s*[[(]/.test(c.text))){
 result=await listen(samples,{...options,chunk_length_s:12,stride_length_s:2,return_timestamps:true});
 }
 const count=r=>r.chunks?.filter(c=>c.timestamp?.[0]>=0&&c.timestamp[1]>c.timestamp[0]&&/\p{L}/u.test(c.text)).length||0;
 if(auto&&samples.length>=96000&&count(result)<samples.length/40000){
 postMessage({status:'Pouca voz reconhecida. Conferindo o idioma…'});
 const other=language==='pt'?'en':'pt';
 try{
 const second=await listen(samples,{...options,language:other,return_timestamps:'word'});
 if(count(second)>count(result)*2+1&&count(second)<samples.length/2600){result=second;language=other}
 }catch{}
 }
 if(count(result)<Math.max(2,samples.length/64000)){
 postMessage({status:'Tentando modelo multilíngue mais preciso…'});
 try{
 accuratePromise??=pipeline('automatic-speech-recognition','Xenova/whisper-base',{device:'wasm',dtype:'q8',progress_callback:e=>{if(e.status==='progress'&&e.file?.endsWith('onnx'))postMessage({status:'Modelo alternativo · '+Math.floor(e.progress)+'%'})}});
 const accurate=await accuratePromise;
 const retry=await accurate(samples,{...options,chunk_length_s:20,stride_length_s:4,return_timestamps:true});
 if(count(retry)>count(result))result=retry;
 }catch(e){accuratePromise=null;console.warn(e.message)}
 }
 postMessage({chunks:result.chunks||[],language});
 }catch(e){pipelinePromise=null;postMessage({error:String(e.message||e)})}
};
