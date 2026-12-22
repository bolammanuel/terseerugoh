"use client";
import {useEffect,useMemo,useState,type MouseEvent} from "react";
import {Camera,ChevronDown,ChevronLeft,ChevronRight} from "lucide-react";
import type {ProjectCardData,StudioSettings} from "../../lib/portfolio-data";
import {matchesWorkFilter,publicWorkFilters} from "../../lib/work-filters";
import PhotoReviewNotice from "../photo-review-notice";
import PortfolioShell from "../portfolio-shell";
import ProjectCards from "../project-cards";

export function workUrl(category:string,page=1,photoReview=false){const params=new URLSearchParams();if(photoReview)params.set("preview","photos");if(category)params.set("category",category);if(page>1)params.set("page",String(page));return `/work${params.size?`?${params}`:""}`;}

function isPlainClick(event:MouseEvent<HTMLAnchorElement>){return !event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey&&event.button===0;}

export default function WorkIndex({projects,allProjects=projects,settings,categories,category,page,pageSize,photoReview=false}:{projects:ProjectCardData[];allProjects?:ProjectCardData[];settings:StudioSettings;categories:string[];category:string;total?:number;page:number;totalPages?:number;pageSize:number;photoReview?:boolean}){
  const filters=useMemo(()=>Array.from(new Set(["",...publicWorkFilters(categories)])),[categories]);
  const [activeCategory,setActiveCategory]=useState(category);
  const [activePage,setActivePage]=useState(page);
  useEffect(()=>{setActiveCategory(category);setActivePage(page);},[category,page]);
  useEffect(()=>{
    function syncFromLocation(){
      const params=new URLSearchParams(window.location.search),next=params.get("category")||"";
      setActiveCategory(next==="Films"?"":next);
      setActivePage(Math.max(1,Number(params.get("page"))||1));
    }
    window.addEventListener("popstate",syncFromLocation);
    return()=>window.removeEventListener("popstate",syncFromLocation);
  },[]);
  const filtered=useMemo(()=>allProjects.filter(project=>matchesWorkFilter(project,activeCategory)),[allProjects,activeCategory]);
  const totalCount=filtered.length,pageCount=Math.max(1,Math.ceil(totalCount/pageSize));
  const currentPage=Math.min(Math.max(1,activePage),pageCount);
  const visibleProjects=useMemo(()=>filtered.slice((currentPage-1)*pageSize,currentPage*pageSize),[filtered,currentPage,pageSize]);
  function navigate(nextCategory:string,nextPage=1){
    const url=workUrl(nextCategory,nextPage,photoReview);
    if(url!==`${window.location.pathname}${window.location.search}`)window.history.pushState(null,"",url);
    setActiveCategory(nextCategory);setActivePage(nextPage);
  }
  function openLink(event:MouseEvent<HTMLAnchorElement>,nextCategory:string,nextPage=1){
    if(!isPlainClick(event))return;
    event.preventDefault();navigate(nextCategory,nextPage);
  }
  const selectedCategory=filters.includes(activeCategory)?activeCategory:"";
  return <PortfolioShell settings={settings} page="work">
    {photoReview&&<PhotoReviewNotice/>}
    <section className="work-section work-index">
      <div className="work-intro"><h1>Work<span className="gold">.</span></h1></div>
      <div className="filter-bar">
        <nav className="filters" aria-label="Project categories">{filters.map(c=><a key={c} className={activeCategory===c?"active":""} href={workUrl(c,1,photoReview)} aria-current={activeCategory===c?"page":undefined} onClick={event=>openLink(event,c)}>{c||"All"}</a>)}</nav>
        <div className="mobile-category-filter" role="group" aria-label="Filter work by category">
          <label htmlFor="work-category">Category</label>
          <div className="category-select"><select id="work-category" value={selectedCategory} onChange={event=>navigate(event.currentTarget.value)}>{filters.map(c=><option key={c} value={c}>{c||"All"}</option>)}</select><ChevronDown size={18} aria-hidden="true"/></div>
        </div>
      </div>
      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">{totalCount} projects in {activeCategory||"all work"}.</p>
      <ProjectCards projects={visibleProjects} headingLevel={2} animate={false} preferPhotos={photoReview||activeCategory==="Pictures"} photoReview={photoReview}/>
      {!visibleProjects.length&&<div className="empty-gallery"><Camera/><h2>No work here yet.</h2><a className="contact-button" href="/work" onClick={event=>openLink(event,"")}>View all work</a></div>}
      {pageCount>1&&<nav className="work-pagination" aria-label="Project pages"><div className="pagination-controls">{currentPage>1?<a className="pagination-icon" href={workUrl(activeCategory,currentPage-1,photoReview)} aria-label="Previous page" title="Previous page" onClick={event=>openLink(event,activeCategory,currentPage-1)}><ChevronLeft size={24} aria-hidden="true"/></a>:<span className="pagination-icon is-disabled" aria-hidden="true"><ChevronLeft size={24}/></span>}<span aria-current="page"><span className="sr-only">Page </span>{currentPage}<span aria-hidden="true"> / </span><span className="sr-only"> of </span>{pageCount}</span>{currentPage<pageCount?<a className="pagination-icon" href={workUrl(activeCategory,currentPage+1,photoReview)} aria-label="Next page" title="Next page" onClick={event=>openLink(event,activeCategory,currentPage+1)}><ChevronRight size={24} aria-hidden="true"/></a>:<span className="pagination-icon is-disabled" aria-hidden="true"><ChevronRight size={24}/></span>}</div></nav>}
    </section>
  </PortfolioShell>;
}
