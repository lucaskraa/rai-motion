// No samples leave this worker; network requests only fetch inference dependencies.
let pipelinePromise;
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
 if(language==='auto'){
 try{
 const {input_features}=await listen.processor(samples.subarray(0,480000));
 const {logits}=await listen.model({input_features,decoder_input_ids:new Tensor('int64',BigInt64Array.of(50258n),[1,1])});
 const ids={english:50259,portuguese:50267,spanish:50262,french:50265};
 language=Object.keys(ids).sort((a,b)=>logits.data[ids[b]]-logits.data[ids[a]])[0];
 postMessage({status:'Idioma estimado: '+language});
 }catch(e){console.warn(e.message);language='english'}
 }
 const options={language,chunk_length_s:28,stride_length_s:4,task:'transcribe',do_sample:false};
 let result;try{result=await listen(samples,{...options,return_timestamps:'word'})}catch{result=await listen(samples,{...options,return_timestamps:true})}
 if(!result.chunks?.some(c=>c.timestamp?.[0]<samples.length/16000&&c.timestamp[1]>c.timestamp[0]&&/[a-zÀ-ÿ]/i.test(c.text)&&!/^\s*[[(]/.test(c.text))){
 result=await listen(samples,{...options,chunk_length_s:12,stride_length_s:2,return_timestamps:true});
 }
 postMessage({chunks:result.chunks||[],language});
 }catch(e){pipelinePromise=null;postMessage({error:String(e.message||e)})}
};
