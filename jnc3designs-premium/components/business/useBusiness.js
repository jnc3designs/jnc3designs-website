"use client";
import {useAuth} from "@clerk/nextjs";
import { createContext, createElement, useContext, useCallback, useEffect, useRef, useState } from "react";
function useBusinessState(writesEnabled) {
  const [data,setData]=useState(null),[error,setError]=useState(""),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true);
  const working=useRef(false), generation=useRef(0);
  const refresh=useCallback(async()=>{
    if(working.current)return;
    const ticket=++generation.current;setLoading(true);
    try{
      const response=await fetch("/api/admin/business",{cache:"no-store"});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||"Unable to load records.");
      if(ticket===generation.current){setData(result);setError("");}
    }catch(e){if(ticket===generation.current){setData(null);setError(e.message||"Unable to load records.");}}
    finally{if(ticket===generation.current)setLoading(false);}
  },[]);
  useEffect(()=>{refresh();return()=>{generation.current++;};},[refresh]);
  async function mutate(action,value) {
    if(!writesEnabled){setError("Production business edits are locked until activation is approved and production Clerk keys are configured.");return false;}
    if(working.current||!data)return false;
    working.current=true;generation.current++;setBusy(true);setLoading(false);setError("");
    try{
      const response=await fetch("/api/admin/business",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,value,revision:data.revision})});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||"Unable to save changes.");
      setData(result);return true;
    }catch(e){setError(e.message||"Save not confirmed.");return false;}
    finally{working.current=false;setBusy(false);}
  }
  return {data,error,busy,loading,refresh,mutate};
}

const BusinessContext=createContext(null);
function AccountBusinessProvider({children,writesEnabled}) {
  const state=useBusinessState(writesEnabled);
  return createElement(BusinessContext.Provider,{value:state},children);
}
export function BusinessProvider({children,writesEnabled=true}) {
  const {userId,isLoaded}=useAuth();
  if(!isLoaded||!userId)return createElement("p",null,"Loading signed-in workspace…");
  return createElement(AccountBusinessProvider,{key:userId,writesEnabled},children);
}
export default function useBusiness() {
  const state=useContext(BusinessContext);
  if(!state)throw new Error("BusinessProvider is required");
  return state;
}
