"use client";
import {Camera,ChevronDown,ChevronLeft,ChevronRight} from "lucide-react";
import type {ProjectCardData,StudioSettings} from "../../lib/portfolio-data";
import PortfolioShell,{useReveal} from "../portfolio-shell";
import ProjectCards from "../project-cards";

export function workUrl(category:string,page=1){const params=new URLSearchParams();if(category)params.set("category",category);if(page>1)params.set("page",String(page));return `/work${params.size?`?${params}`:""}`;}

export default function WorkIndex({projects,settings,categories,category,total,page,totalPages,pageSize}:{projects:ProjectCardData[];settings:StudioSettings;categories:string[];category:string;total:number;page:number;totalPages:number;pageSize:number}){
  useReveal(`${category}-${page}`);
  const filters=Array.from(new Set(["",...categories]));
  return <PortfolioShell settings={settings} page="work">
    <section className="work-section work-index">
      <div className="work-intro"><h1>Work<span className="gold">.</span></h1></div>
      <div className="filter-bar">
        <nav className="filters" aria-label="Project categories">{filters.map(c=><a key={c} className={category===c?"active":""} href={workUrl(c)} aria-current={category===c?"page":undefined}>{c||"All work"}</a>)}</nav>
        <form className="mobile-category-filter" action="/work" method="get" aria-label="Filter work by category">
          <label htmlFor="work-category">Category</label>
          <div className="category-select"><select id="work-category" name="category" defaultValue={category} key={category}>{filters.map(c=><option key={c} value={c}>{c||"All work"}</option>)}</select><ChevronDown size={18} aria-hidden="true"/></div>
          <button type="submit">View</button>
        </form>
      </div>
      <ProjectCards projects={projects} headingLevel={2}/>
      {!projects.length&&<div className="empty-gallery"><Camera/><h2>No work here yet.</h2><a className="contact-button" href="/work">View all work</a></div>}
      {totalPages>1&&<nav className="work-pagination" aria-label="Project pages"><span>{`${(page-1)*pageSize+1}–${Math.min(page*pageSize,total)} of ${total} projects`}</span><div className="pagination-controls">{page>1?<a className="pagination-icon" href={workUrl(category,page-1)} aria-label="Previous page" title="Previous page"><ChevronLeft size={24} aria-hidden="true"/></a>:<span className="pagination-icon is-disabled" aria-hidden="true"><ChevronLeft size={24}/></span>}<span aria-current="page"><span className="sr-only">Page </span>{page}<span aria-hidden="true"> / </span><span className="sr-only"> of </span>{totalPages}</span>{page<totalPages?<a className="pagination-icon" href={workUrl(category,page+1)} aria-label="Next page" title="Next page"><ChevronRight size={24} aria-hidden="true"/></a>:<span className="pagination-icon is-disabled" aria-hidden="true"><ChevronRight size={24}/></span>}</div></nav>}
    </section>
  </PortfolioShell>;
}
