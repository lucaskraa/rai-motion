// No samples leave this worker; network requests only fetch inference dependencies.
let pipelinePromise;
self.onmessage=async({data:{samples,language='portuguese'}})=>{
 try{
 const base='https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2/dist/';
 const {pipeline,env}=await import(base+'transformers.min.js');
 env.allowLocalModels=false;
 env.backends.onnx.wasm.numThreads=1;
 env.backends.onnx.wasm.wasmPaths=base;
 pipelinePromise??=pipeline('automatic-speech-recognition','Xenova/whisper-tiny',{
 device:'wasm',dtype:'q8',progress_callback:e=>{
 if(e.status==='progress'&&e.file?.endsWith('onnx'))postMessage({status:'Carregando '+(e.file.includes('decoder')?'decodificador':'modelo')+' · '+Math.floor(e.progress)+'%'})
 }});
 const listen=await pipelinePromise;
 postMessage({status:'Reconhecendo voz e marcando palavras…'});
 const options={language,chunk_length_s:28,stride_length_s:4,task:'transcribe',do_sample:false};
 let result;try{result=await listen(samples,{...options,return_timestamps:'word'})}catch{result=await listen(samples,{...options,return_timestamps:true})}
 postMessage({chunks:result.chunks||[]});
 }catch(e){pipelinePromise=null;postMessage({error:String(e.message||e)})}
};
