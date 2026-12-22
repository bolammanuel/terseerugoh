import reviews from "../data/testimonials.json";

export default function Testimonials(){
  return <section className="home-testimonials" aria-labelledby="testimonials-title">
    <div className="testimonials-heading"><h2 id="testimonials-title">Reviews</h2></div>
    <div className="testimonial-grid">
      {reviews.map(review=><figure className="testimonial-card" key={review.id}>
        <blockquote><p>“{review.quote}”</p></blockquote>
        <figcaption><span className="testimonial-name">{review.name}</span>{review.placeholder?<span className="testimonial-email">{review.email}</span>:<a className="testimonial-email" href={`mailto:${review.email}`}>{review.email}</a>}</figcaption>
      </figure>)}
    </div>
  </section>;
}
