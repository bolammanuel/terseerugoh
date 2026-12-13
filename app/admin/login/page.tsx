import AdminLogin from "../sign-in";
import {readPublicSettings} from "../../../lib/public-portfolio";
export const metadata={title:"Studio sign in",robots:{index:false,follow:false}};
export const dynamic="force-dynamic";
export default async function ClientLogin(){return <AdminLogin name={(await readPublicSettings()).name}/>;}
