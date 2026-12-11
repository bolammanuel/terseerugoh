import {requireChatGPTUser} from "../chatgpt-auth";
import {redirect} from "next/navigation";
import {HttpError,requireStudioUser} from "../../lib/portfolio-store";
import Studio from "./studio";
export const dynamic="force-dynamic";
export default async function Admin(){
  await requireChatGPTUser("/admin");
  try{await requireStudioUser();}
  catch(error){
    if(error instanceof HttpError&&(error.status===401||error.status===403))redirect("/");
    throw error;
  }
  return <Studio/>;
}
