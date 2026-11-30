import {createContext,useContext,useEffect,useState,ReactNode} from "react";
import {api} from "../lib/api";
export type User={userId:string;role:"USER"|"SELLER"|"ADMIN";name?:string;email?:string};
type AuthContextType={user:User|null;loading:boolean;login:(email:string,password:string)=>Promise<void>;register:(name:string,email:string,password:string)=>Promise<void>;logout:()=>Promise<void>;refresh:()=>Promise<void>};
const AuthContext=createContext<AuthContextType|null>(null);
export function AuthProvider({children}:{children:ReactNode}){
 const [user,setUser]=useState<User|null>(null); const [loading,setLoading]=useState(true);
 const refresh=async()=>{try{const r=await api.post("/auth/refresh"); if(r.data.accessToken)localStorage.setItem("marketplace_access_token",r.data.accessToken); setUser(r.data.user||null);}catch{setUser(null);localStorage.removeItem("marketplace_access_token");}finally{setLoading(false);}};
 useEffect(()=>{void refresh(); const h=()=>setUser(null); window.addEventListener("auth:expired",h); return()=>window.removeEventListener("auth:expired",h);},[]);
 const login=async(email:string,password:string)=>{const r=await api.post("/auth/login",{email,password});localStorage.setItem("marketplace_access_token",r.data.accessToken);setUser(r.data.user);};
 const register=async(name:string,email:string,password:string)=>{const r=await api.post("/auth/register",{name,email,password});localStorage.setItem("marketplace_access_token",r.data.accessToken);setUser(r.data.user);};
 const logout=async()=>{try{await api.post("/auth/logout");}finally{localStorage.removeItem("marketplace_access_token");setUser(null);}};
 return <AuthContext.Provider value={{user,loading,login,register,logout,refresh}}>{children}</AuthContext.Provider>;
}
export function useAuth(){const c=useContext(AuthContext);if(!c)throw new Error("useAuth must be used within AuthProvider");return c;}
