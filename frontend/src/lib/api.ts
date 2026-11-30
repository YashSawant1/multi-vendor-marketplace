import axios from "axios";
export const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/$/,"");
export const api = axios.create({ baseURL:API_URL, withCredentials:true, headers:{"Content-Type":"application/json"} });
api.interceptors.request.use((config)=>{ const token=localStorage.getItem("marketplace_access_token"); if(token) config.headers.Authorization=`Bearer ${token}`; return config; });
let refreshPromise:Promise<string>|null=null;
api.interceptors.response.use(r=>r,async(error)=>{
 const original=error.config;
 if(error.response?.status===401 && original && !original._retry && !String(original.url).includes("/auth/refresh")){
   original._retry=true;
   try{
     if(!refreshPromise) refreshPromise=axios.post(`${API_URL}/auth/refresh`,{}, {withCredentials:true}).then(r=>{const t=r.data.accessToken; if(t)localStorage.setItem("marketplace_access_token",t); return t;}).finally(()=>{refreshPromise=null;});
     const token=await refreshPromise; original.headers.Authorization=`Bearer ${token}`; return api(original);
   }catch{localStorage.removeItem("marketplace_access_token"); window.dispatchEvent(new Event("auth:expired"));}
 }
 return Promise.reject(error);
});
export function imageUrl(image:any):string{
 if(!image) return "";
 if(typeof image==="string" && /^https?:\/\//.test(image)) return image;
 const key=typeof image==="object" ? image.key : image;
 if(!key) return "";
 const base=import.meta.env.VITE_S3_PUBLIC_BASE_URL || "";
 return base ? `${base.replace(/\/$/,"")}/${String(key).replace(/^\//,"")}` : "";
}
export function messageOf(error:unknown){return (error as any)?.response?.data?.message || (error as any)?.message || "Something went wrong. Please try again.";}
