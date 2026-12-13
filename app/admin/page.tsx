import {HttpError,requireStudioUser} from "../../lib/portfolio-store";
import Studio from "./studio";
import AdminLogin from "./sign-in";
import {readPublicSettings} from "../../lib/public-portfolio";
export const metadata={title:"Portfolio admin",robots:{index:false,follow:false}};
export const dynamic="force-dynamic";
export default async function Admin(){
  try{await requireStudioUser();}
  catch(error){
    if(error instanceof HttpError&&(error.status===401||error.status===403))return <AdminLogin name={(await readPublicSettings()).name}/>;
    throw error;
  }
  return <Studio/>;
}
