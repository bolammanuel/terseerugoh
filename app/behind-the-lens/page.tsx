import ProfilePage from "../profile-page";
import {readPublicSettings} from "../../lib/public-portfolio";
import {readSearchConfig} from "../../lib/search-config";
import {pageMetadata} from "../../lib/seo";
export const dynamic="force-dynamic";
export async function generateMetadata(){const settings=await readPublicSettings();return pageMetadata(settings,readSearchConfig(),{title:`Behind the lens | ${settings.name}`,description:"Meet Terseer Ugoh, the photographer and cinematographer behind DIRECTOR TEE MEDIA. Explore his work with local and international organisations.",path:"/behind-the-lens",image:"/images/terseer-ugoh-headshot.jpg",personImage:true});}
export default async function AboutPage(){return <ProfilePage settings={await readPublicSettings()} kind="about"/>;}
