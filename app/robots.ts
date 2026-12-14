import {readSearchConfig} from "../lib/search-config";
import {searchRobots} from "../lib/seo";
export const dynamic="force-dynamic";
export default function robots(){return searchRobots(readSearchConfig());}
