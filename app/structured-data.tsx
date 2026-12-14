import {structuredJson} from "../lib/seo";
export default function StructuredData({data}:{data:unknown}){
  return data?<script type="application/ld+json" dangerouslySetInnerHTML={{__html:structuredJson(data)}}/>:null;
}
