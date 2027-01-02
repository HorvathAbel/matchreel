import { muxMp4, pickH264Config, framePlan } from "./mp4mux.mjs";
import { outputSize } from "./engine.mjs";
import { renderFrame } from "./renderer.mjs";
import { hasAudio, generateSoundtrack, pickAudioConfig, encodeAudio, toAudioBuffer, AUDIO_BITRATE } from "./audio.mjs";

const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export class Cancelled extends Error { constructor(){super("cancelled");} }

export async function renderVideo(type,p,images,{resolution=720,fps=30,onProgress=()=>{},signal={}}={}) {
  const {width,height}=outputSize(p.aspect,resolution);
  const c=document.createElement("canvas");c.width=width;c.height=height;
  const g=c.getContext("2d",{alpha:false});
  let encoder=null,stream=null,audioCtx=null,audioSource=null;
  const check=()=>{if(signal.cancelled)throw new Cancelled();};
  try {
    check();
    const withAudio=hasAudio(p);
    let resumed=null;
    if(withAudio&&type==="webm"){
      const AC=globalThis.AudioContext||globalThis.webkitAudioContext;
      if(!AC)throw new Error("unsupported_webm_audio");
      audioCtx=new AC({sampleRate:48000});
      resumed=audioCtx.resume();resumed.catch(()=>{});
    }
    if(type==="mp4") {
      if(typeof VideoEncoder==="undefined"||typeof VideoFrame==="undefined")throw new Error("unsupported_mp4");
      const config=await pickH264Config(width,height,fps);
      if(!config)throw new Error("unsupported_mp4");
      check();
      const samples=[];let description=null,failure=null;
      encoder=new VideoEncoder({
        output(chunk,meta){
          const data=new Uint8Array(chunk.byteLength);chunk.copyTo(data);
          samples.push({data,key:chunk.type==="key",duration:1000});
          const d=meta?.decoderConfig?.description;
          if(d&&!description)description=d instanceof ArrayBuffer?new Uint8Array(d.slice(0)):new Uint8Array(d.buffer.slice(d.byteOffset,d.byteOffset+d.byteLength));
        },
        error(e){failure=e;}
      });
      const plan=framePlan(p.duration,fps);
      let encodedAudio=null;
      if(withAudio){
        const ac=typeof AudioData!=="undefined"?await pickAudioConfig():null;
        check();
        if(!ac)throw new Error("unsupported_mp4_audio");
        const pcm=await generateSoundtrack({...p,duration:plan.count/fps},check);
        encodedAudio=await encodeAudio(pcm,ac,check);
        check();
      }
      encoder.configure(config);
      for(let i=0;i<plan.count;i++){
        check();if(failure)throw failure;
        renderFrame(g,p,i/fps,images);
        const f=new VideoFrame(c,{timestamp:plan.timestamp(i),duration:plan.duration(i)});
        try{encoder.encode(f,{keyFrame:i%(fps*2)===0});}finally{f.close();}
        while(encoder.encodeQueueSize>4&&!failure&&!signal.cancelled)await sleep(10);
        if(i%5===0){onProgress(i/plan.count);await sleep(0);}
      }
      check();await encoder.flush();check();
      if(failure)throw failure;
      if(!description||samples.length!==plan.count)throw new Error("incomplete");
      onProgress(1);
      return new Blob([muxMp4({width,height,fps,description,samples,audio:encodedAudio})],{type:"video/mp4"});
    }
    if(type!=="webm")throw new Error("Unknown export format.");
    if(typeof MediaRecorder==="undefined"||!c.captureStream)throw new Error("unsupported_webm");
    const mime=(withAudio?["video/webm;codecs=vp9,opus","video/webm;codecs=vp8,opus","video/webm"]:["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm"]).find(m=>MediaRecorder.isTypeSupported(m));
    if(!mime)throw new Error("unsupported_webm");
    let pcm=null;
    if(withAudio){
      pcm=await generateSoundtrack(p,check);
      const deadline=performance.now()+5000;
      while(audioCtx.state!=="running"){
        check();
        if(performance.now()>deadline)throw new Error("unsupported_webm_audio");
        await Promise.race([resumed,sleep(30)]);
        if(audioCtx.state!=="running")await sleep(30);
      }
      check();
    }
    renderFrame(g,p,0,images);
    stream=c.captureStream(fps);
    if(withAudio){
      const dest=audioCtx.createMediaStreamDestination();
      dest.channelCount=2;
      audioSource=audioCtx.createBufferSource();
      audioSource.buffer=toAudioBuffer(audioCtx,pcm);
      audioSource.connect(dest);
      stream=new MediaStream([...stream.getTracks(),...dest.stream.getTracks()]);
    }
    const rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:Math.min(16000000,Math.round(width*height*fps*.12)),...(withAudio?{audioBitsPerSecond:AUDIO_BITRATE}:{})});
    const chunks=[];
    rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
    const done=new Promise((resolve,reject)=>{rec.onstop=resolve;rec.onerror=e=>reject(e.error||new Error("recording"));});
    done.catch(()=>{});
    rec.start(200);
    if(audioSource)audioSource.start();
    const started=performance.now();
    const audioStarted=audioCtx?audioCtx.currentTime:0;
    try{
      while(true){
        check();
        const elapsed=audioCtx&&audioCtx.state==="running"?Math.max(0,audioCtx.currentTime-audioStarted):(performance.now()-started)/1000;
        renderFrame(g,p,Math.min(elapsed,p.duration),images);
        onProgress(Math.min(1,elapsed/p.duration));
        if(elapsed>=p.duration)break;
        await sleep(1000/fps/2);
      }
      await sleep(100);
    }finally{
      if(rec.state!=="inactive")rec.stop();
      await done;
    }
    check();
    const blob=new Blob(chunks,{type:"video/webm"});
    if(!blob.size)throw new Error("incomplete");
    return blob;
  } finally {
    try{if(encoder&&encoder.state!=="closed")encoder.close();}catch{}
    try{audioSource?.stop();}catch{}
    if(stream)stream.getTracks().forEach(t=>t.stop());
    if(audioCtx&&audioCtx.state!=="closed"){try{await audioCtx.close();}catch{}}
  }
}

export function canvasBlob(c,type="image/png",quality=.86){
  return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(new Error("image_error")),type,quality));
}
export function loadImage(src){
  return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(new Error("image_error"));im.src=src;});
}
export async function compressImage(file,logo=false){
  if(!file||!["image/jpeg","image/png","image/webp"].includes(file.type))throw new Error("image_type");
  if(file.size>20*1024*1024)throw new Error("image_too_large");
  let im;
  try{im=await createImageBitmap(file);}catch{throw new Error("image_error");}
  try{
    const max=logo?400:1400;
    const s=Math.min(1,max/Math.max(im.width,im.height));
    const c=document.createElement("canvas");
    c.width=Math.max(1,Math.round(im.width*s));c.height=Math.max(1,Math.round(im.height*s));
    const g=c.getContext("2d");
    if(!logo){g.fillStyle="#fff";g.fillRect(0,0,c.width,c.height);}
    g.drawImage(im,0,0,c.width,c.height);
    return c.toDataURL(logo?"image/png":"image/jpeg",.84);
  }finally{im.close();}
}
