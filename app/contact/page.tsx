import ProfilePage from "../profile-page";
import {readPublicSettings} from "../../lib/public-portfolio";
import {readSearchConfig} from "../../lib/search-config";
import {pageMetadata} from "../../lib/seo";
export const dynamic="force-dynamic";
export async function generateMetadata(){const settings=await readPublicSettings();return pageMetadata(settings,readSearchConfig(),{title:`Contact | ${settings.name}`,description:"Contact Terseer Ugoh at DIRECTOR TEE MEDIA for photography, cinematography and documentary projects. Find email, WhatsApp and social profiles.",path:"/contact",image:"/images/terseer-ugoh-headshot.jpg",personImage:true});}
export default async function ContactPage(){return <ProfilePage settings={await readPublicSettings()} kind="contact"/>;}
