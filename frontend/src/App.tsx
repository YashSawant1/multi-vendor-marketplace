import {BrowserRouter,Routes,Route,Navigate} from "react-router-dom";
import {AuthProvider,useAuth} from "./context/AuthContext";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import Auth from "./pages/Auth";
import ProductDetail from "./pages/ProductDetail";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Orders from "./pages/Orders";
import {SellerApply,SellerDashboard} from "./pages/Seller";
import {Wishlist,PaymentResult,AdminDashboard} from "./pages/Extras";
function Protected({children,roles}:{children:JSX.Element;roles?:string[]}){const {user,loading}=useAuth();if(loading)return <div className="p-20 text-center text-slate-400">Loading account…</div>;if(!user)return <Navigate to="/login" replace/>;if(roles&&!roles.includes(user.role))return <Navigate to="/" replace/>;return children;}
function RoutesView(){return <Layout><Routes><Route path="/" element={<Home/>}/><Route path="/login" element={<Auth mode="login"/>}/><Route path="/register" element={<Auth mode="register"/>}/><Route path="/product/:slug" element={<ProductDetail/>}/><Route path="/cart" element={<Protected roles={["USER"]}><Cart/></Protected>}/><Route path="/checkout" element={<Protected roles={["USER"]}><Checkout/></Protected>}/><Route path="/orders" element={<Protected><Orders/></Protected>}/><Route path="/wishlist" element={<Protected roles={["USER"]}><Wishlist/></Protected>}/><Route path="/seller/apply" element={<Protected roles={["USER"]}><SellerApply/></Protected>}/><Route path="/seller" element={<Protected roles={["SELLER"]}><SellerDashboard/></Protected>}/><Route path="/admin" element={<Protected roles={["ADMIN"]}><AdminDashboard/></Protected>}/><Route path="/payment/success" element={<PaymentResult success/>}/><Route path="/payment/cancel" element={<PaymentResult success={false}/>}/><Route path="*" element={<Navigate to="/" replace/>}/></Routes></Layout>}
export default function App(){return <BrowserRouter><AuthProvider><RoutesView/></AuthProvider></BrowserRouter>}
