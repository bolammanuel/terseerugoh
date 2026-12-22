"use client";
import {useState,type KeyboardEvent} from "react";
import {ChevronLeft,ChevronRight} from "lucide-react";
import reviews from "../data/testimonials.json";

export default function Testimonials(){
  const [index,setIndex]=useState(0);
  if(!reviews.length)return null;
  function move(direction:number){setIndex(current=>(current+direction+reviews.length)%reviews.length);}
  function navigate(event:KeyboardEvent<HTMLDivElement>){
    if(event.key==="ArrowLeft"){event.preventDefault();move(-1);}
    if(event.key==="ArrowRight"){event.preventDefault();move(1);}
  }
  return <section className="home-testimonials" id="reviews" aria-labelledby="testimonials-title" aria-roledescription="carousel">
    <div className="testimonials-layout">
      <div className="testimonials-heading">
        <h2 id="testimonials-title">Reviews</h2>
        {reviews.length>1&&<div className="testimonials-nav" role="group" aria-label="Review navigation" onKeyDown={navigate}>
          <button type="button" onClick={()=>move(-1)} aria-label="Previous review" aria-controls="review-stage"><ChevronLeft size={20} aria-hidden="true"/></button>
          <button type="button" onClick={()=>move(1)} aria-label="Next review" aria-controls="review-stage"><ChevronRight size={20} aria-hidden="true"/></button>
        </div>}
      </div>
      <div className="review-stage" id="review-stage" aria-live="polite" aria-atomic="true">
        {reviews.map((review,i)=><figure className={`testimonial-card ${i===index?"is-active":""}`} key={review.id} role="group" aria-roledescription="slide" aria-label={`Review ${i+1} of ${reviews.length}`} aria-hidden={i!==index} inert={i!==index}>
          <blockquote><p>{review.quote}</p></blockquote>
          <figcaption><span className="testimonial-name">{review.name}</span>{review.placeholder?<span className="testimonial-email">{review.email}</span>:<a className="testimonial-email" href={`mailto:${review.email}`}>{review.email}</a>}</figcaption>
        </figure>)}
      </div>
    </div>
  </section>;
}
