"use client";
import {useEffect,useRef,useState} from "react";
import {useAuth} from "@clerk/nextjs";
export const POLL_INTERVAL=60000;
const initial={snapshot:null,status:"loading",error:"",accountId:null,refreshing:false};
export default function useFleetTelemetry(){
  const {userId,isLoaded}=useAuth();
  const [state,setState]=useState({...initial,account:null}),[watch,setWatch]=useState(false),[now,setNow]=useState(Date.now);
  const refreshRef=useRef(null),watchRef=useRef(false);
  // Freshness ages locally without network requests.
  useEffect(()=>{const id=setInterval(()=>setNow(Date.now()),15000);return()=>clearInterval(id);},[]);
  useEffect(()=>{
    watchRef.current=false;setWatch(false);setState({...initial,account:userId});
    if(!isLoaded||!userId)return;
    let active=true,timer,controller,inFlight=false,lastRequest=0,allowed=false;
    const schedule=()=>{clearTimeout(timer);if(active&&watchRef.current&&allowed&&document.visibilityState==="visible")timer=setTimeout(load,POLL_INTERVAL);};
    async function load(){
      if(!active||inFlight||document.visibilityState!=="visible"||Date.now()-lastRequest<5000)return;
      clearTimeout(timer);lastRequest=Date.now();inFlight=true;controller=new AbortController();
      setState(old=>({...old,refreshing:true}));
      const timeout=setTimeout(()=>controller.abort(),15000);
      try{
        const response=await fetch("/api/bridge/printers",{cache:"no-store",signal:controller.signal});
        const data=await response.json();
        if(!active)return;
        if(!response.ok){
          allowed=false;watchRef.current=false;setWatch(false);
          const denied=response.status===401||response.status===403;
          setState(old=>({...old,snapshot:denied?null:old.snapshot,status:data.status||"error",error:data.message||"Unable to read Bridge telemetry.",accountId:data.status==="owner_not_configured"?data.accountId:null,refreshing:false}));
        }else if(!Array.isArray(data.printers)){throw new Error("Invalid response");}
        else {allowed=true;setState({snapshot:data,status:data.status==="empty"?"empty":"loaded",error:"",accountId:null,refreshing:false,account:userId});}
      }catch{
        if(active){allowed=false;watchRef.current=false;setWatch(false);setState(old=>({...old,status:"error",error:"Unable to refresh Bridge. Any visible readings are last known.",refreshing:false}));}
      }finally{clearTimeout(timeout);inFlight=false;if(active){setNow(Date.now());schedule();}}
    }
    function visibility(){if(document.visibilityState==="hidden")clearTimeout(timer);else if(!lastRequest)load();else if(watchRef.current&&allowed){if(Date.now()-lastRequest>=POLL_INTERVAL)load();else schedule();}}
    refreshRef.current={load,watch(value){watchRef.current=value;setWatch(value);if(value&&allowed){if(Date.now()-lastRequest>=POLL_INTERVAL)load();else schedule();}else clearTimeout(timer);}};
    load();document.addEventListener("visibilitychange",visibility);
    return()=>{active=false;clearTimeout(timer);controller?.abort();document.removeEventListener("visibilitychange",visibility);refreshRef.current=null;};
  },[userId,isLoaded]);
  // Prevent showing a previous account's snapshot on an account transition.
  const current=state.account===userId?state:initial;
  return {...current,now,watch,refresh:()=>refreshRef.current?.load(),setWatch:value=>refreshRef.current?.watch(value)};
}
