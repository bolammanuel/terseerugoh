import Portfolio from "./portfolio";
import {photoReviewCards,requirePhotoReviewOwner} from "../lib/photo-review";
import { readHomepage } from "../lib/public-portfolio";
import {requireChatGPTUser} from "./chatgpt-auth";
import {redirect} from "next/navigation";
import {HttpError,requireStudioUser} from "../lib/portfolio-store";
import {isPlaybackPreview,playbackExamples,type PlaybackPreviewKey} from "../lib/playback-preview";
import {readPublicSettings} from "../lib/public-portfolio";
import {readSearchConfig} from "../lib/search-config";
import {homeMetadata} from "../lib/seo";
export const dynamic = "force-dynamic";
export async function generateMetadata({searchParams}:{searchParams?:Promise<{preview?:string|string[]}>}){
  return homeMetadata(await readPublicSettings(),readSearchConfig(),!!(await searchParams)?.preview);
}
export default async function Home({searchParams}:{searchParams?:Promise<{preview?:string|string[];player?:string}>}={}) {
  const params=await searchParams,selected=params?.preview;
  if(selected==="photos"){
    await requirePhotoReviewOwner();
    return <Portfolio {...await readHomepage()} projects={photoReviewCards} photoReview/>;
  }
  if(isPlaybackPreview(selected))return <ProtectedPlaybackPreview source={selected} basic={params?.player==="basic"} returnTo={`/?preview=${selected}${params?.player==="basic"?"&player=basic":""}`}/>;
  const data = await readHomepage();
  return <Portfolio {...data} />;
}

async function ProtectedPlaybackPreview({source,returnTo,basic}:{source:PlaybackPreviewKey;returnTo:string;basic:boolean}){
  await requireChatGPTUser(returnTo);
  try{await requireStudioUser();}
  catch(error){if(error instanceof HttpError&&(error.status===401||error.status===403))redirect("/");throw error;}
  const data=await readHomepage(),example=playbackExamples[source];
  return <Portfolio {...data} playbackPreview={source} showreel={{url:example.url,cover:"",demo:source==="sample",previewClip:example.previewClip,instagramFallback:source==="instagram"&&basic}}/>;
}
